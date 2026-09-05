// Vercel API handler for Node.js runtime
import './observability.js';
import { IncomingMessage, ServerResponse } from 'http';
import { getAuth, getDb } from './_firebaseAdmin.js';
import { trace } from '@opentelemetry/api';
import { scrub, restore, placeholderInstruction, scrubStats } from './_pii.js';
import { chooseModel, generate } from './_models.js';

const tracer = trace.getTracer('reply-like-a-boss');

type Body = { input: string; mode: 'polite-firm' | 'confident' | 'no-nonsense' };

// Helper function for JSON responses
function json(data: any, status = 200, res: ServerResponse) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.end(JSON.stringify(data));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await tracer.startActiveSpan('handler', async (span) => {
    try {
      // Handle CORS preflight
      if (req.method === 'OPTIONS') {
        json({}, 204, res);
        span.end();
        return;
      }

      if (req.method !== 'POST') {
        json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405, res);
        span.end();
        return;
      }

      // Check environment variables
      if (!process.env.OPENAI_API_KEY) {
        json({ error: 'Missing OPENAI_API_KEY', code: 'CONFIG_ERROR' }, 500, res);
        span.end();
        return;
      }

      // 🔒 AUTHENTICATE USER - Verify Firebase token
      const authHeader = req.headers.authorization as string | undefined;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        json({
          error: 'Missing or invalid authorization header',
          code: 'UNAUTHENTICATED',
          detail: 'Please sign in to use this service'
        }, 401, res);
        span.end();
        return;
      }

      const idToken = authHeader.substring(7); // Remove 'Bearer ' prefix

      let userId: string;
      let userEmail: string | undefined;

      try {
        const auth = getAuth();
        const decodedToken = await auth.verifyIdToken(idToken);
        userId = decodedToken.uid;
        userEmail = decodedToken.email;

        // The uid is enough to attribute a trace or debug a quota. The email is
        // not, and sending it would put a real address into a third-party
        // observability backend on every request, which is exactly what the
        // scrubbing below exists to prevent. Domain only, for cohort questions.
        span.setAttributes({
          'user.id': userId,
          'user.email_domain': userEmail?.split('@')[1] || 'unknown',
        });

        console.log(`[Auth] Verified user: ${userId}`);
      } catch (error: any) {
        console.error('[Auth] Token verification failed:', error.message);
        json({
          error: 'Invalid or expired authentication token',
          code: 'UNAUTHENTICATED',
          detail: 'Please sign in again'
        }, 401, res);
        span.recordException(error);
        span.end();
        return;
      }

      // Parse request body
      let body: Body | null = null;
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(chunk);
        }
        const bodyStr = Buffer.concat(chunks).toString();
        body = JSON.parse(bodyStr) as Body;
      } catch { }

      const input = (body?.input || '').toString();
      const mode = (body?.mode || 'confident') as Body['mode'];
      
      span.setAttributes({
        'request.mode': mode,
        'request.input_length': input.length,
      });

      if (!input) {
        json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400, res);
        span.end();
        return;
      }

      // 📊 CHECK + RESERVE USAGE IN ONE TRANSACTION
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const usageDocId = `${userId}_${today}`;
      const db = getDb();
      const usageRef = db.collection('usageDaily').doc(usageDocId);
      const dailyLimit = 50;

      let reservedCount = 0;

      try {
        reservedCount = await tracer.startActiveSpan('firestore.transaction', async (dbSpan) => {
          const result = await db.runTransaction(async (transaction) => {
            const doc = await transaction.get(usageRef);
            const current = doc.exists ? (doc.data()?.count || 0) : 0;

            if (current >= dailyLimit) {
              throw new Error('QUOTA_EXCEEDED');
            }

            const newCount = current + 1;
            if (doc.exists) {
              transaction.update(usageRef, {
                count: newCount,
                updatedAt: new Date().toISOString()
              });
            } else {
              transaction.set(usageRef, {
                userId: userId,
                date: today,
                count: newCount,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
            }

            return newCount;
          });
          dbSpan.end();
          return result;
        });
      } catch (error: any) {
        if (error instanceof Error && error.message === 'QUOTA_EXCEEDED') {
          const current = await usageRef.get().then((d) => (d.exists ? d.data()?.count || 0 : 0)).catch(() => dailyLimit);
          json({
            error: 'Daily usage limit reached',
            code: 'QUOTA_EXCEEDED',
            detail: `You've used ${current}/${dailyLimit} rewrites today. Limit resets at midnight.`,
            usage: {
              dailyUsed: current,
              dailyLimit: dailyLimit,
              remaining: 0
            }
          }, 429, res);
          span.end();
          return;
        }

        console.error('[Usage] Error reserving usage slot:', error.message);
        json({
          error: 'Unable to process request',
          code: 'USAGE_ERROR',
          detail: 'Please try again in a moment'
        }, 500, res);
        span.recordException(error);
        span.end();
        return;
      }

      // Generate response
      let options: [string, string];
      try {
        options = await generateRewrites(input, mode);
      } catch (error: any) {
        // Best-effort rollback
        try {
          await tracer.startActiveSpan('firestore.rollback', async (rbSpan) => {
            await db.runTransaction(async (transaction) => {
              const doc = await transaction.get(usageRef);
              if (!doc.exists) return;
              const current = doc.data()?.count || 0;
              const newCount = Math.max(0, current - 1);
              transaction.update(usageRef, {
                count: newCount,
                updatedAt: new Date().toISOString()
              });
            });
            rbSpan.end();
          });
        } catch (rollbackErr: any) {
          console.error('[Usage] Rollback failed:', rollbackErr?.message);
        }

        console.error('[OpenAI] Error generating options:', error?.message || error);
        json({
          error: 'Generation failed',
          code: 'GENERATION_ERROR',
          detail: 'Please try again'
        }, 500, res);
        span.recordException(error);
        span.end();
        return;
      }

      // Return response with usage stats
      json({
        options,
        usage: {
          dailyUsed: reservedCount,
          dailyLimit: dailyLimit,
          remaining: Math.max(0, dailyLimit - reservedCount)
        }
      }, 200, res);
      span.end();

    } catch (err) {
      span.recordException(err as Error);
      json({
        error: 'Server error',
        code: 'INTERNAL_ERROR',
        detail: err instanceof Error ? err.message : 'Unknown error'
      }, 500, res);
      span.end();
    }
  });
}

/**
 * Scrub, route, generate, restore.
 *
 * The order is the point. PII is removed before a routing decision is made and
 * before either provider is contacted, so no vendor ever receives a colleague's
 * name, email address or phone number. Placeholders survive the round trip and
 * the real values are substituted back into the text returned to the user.
 */
async function generateRewrites(input: string, mode: Body['mode']): Promise<[string, string]> {
  return await tracer.startActiveSpan('generate', async (span) => {
    if (!process.env.OPENAI_API_KEY) throw new Error('Missing OPENAI_API_KEY');

    // 1. Strip PII. Nothing below this line sees the original text.
    const { text: safeInput, map } = await tracer.startActiveSpan('pii.scrub', async (piiSpan) => {
      const result = scrub(input);
      piiSpan.setAttributes(scrubStats(result.map));
      piiSpan.end();
      return result;
    });

    // 2. Route on the scrubbed text.
    const choice = chooseModel(safeInput);
    span.setAttributes({
      'model.provider': choice.provider,
      'model.name': choice.model,
      'model.route_reason': choice.reason,
      ...scrubStats(map),
    });

    const system = buildSystemPrompt(mode) + placeholderInstruction(map);
    const user = buildUserPrompt(safeInput, mode);

    const { options, usedProvider, usedModel, fellBack } = await generate(choice, system, user);
    span.setAttributes({
      'model.used_provider': usedProvider,
      'model.used_name': usedModel,
      'model.fell_back': fellBack,
    });

    // 3. Put the real names, emails and numbers back.
    const restored = options.map((o) => restore(String(o).trim(), map)).filter(Boolean);
    if (!restored.length) throw new Error('No options returned');

    span.end();
    return [restored[0], restored[1] || restored[0]] as [string, string];
  });
}

function buildSystemPrompt(mode: Body['mode']): string {
  const base = `You are an expert communication coach specializing in professional messaging. Your goal is to transform tentative, unclear, or weak messages into powerful, confident communication.

CRITICAL INSTRUCTIONS:
1. Generate ONE effective rewrite
2. The rewrite should feel unique and maintain the core message
3. Use diverse vocabulary
4. Experiment with different sentence structures (active vs passive, short vs compound, etc.)
5. Return ONLY the rewritten text - no quotes, no explanations, no meta-commentary
6. Keep the same level of formality as the original context
7. PRESERVE ALL SPECIFIC DETAILS from the original (deadlines, names, numbers, technical terms, etc.)
8. Sound NATURAL and HUMAN - avoid corporate jargon and robotic phrasing
9. **MATCH THE SCOPE** - If the original is one sentence, output one sentence. DO NOT add extra sentences or expand beyond the original message
10. **REWRITE ONLY** - Transform the existing text, don't add new ideas, suggestions, or context that wasn't in the original

SCOPE BOUNDARIES - ABSOLUTELY FORBIDDEN:
❌ Adding sentences that weren't in the original message
❌ Adding extra context, suggestions, or follow-up questions
❌ Expanding "finish this" into "I'd appreciate it if you could complete this"
❌ Turning simple requests into multi-sentence explanations
❌ Adding pleasantries or sign-offs not in the original
❌ Creating longer messages from shorter ones

QUALITY STANDARDS - NEVER USE:
❌ "at your earliest convenience" (too formal/vague)
❌ "please advise" (corporate jargon)
❌ "circle back" (buzzword)
❌ "synergy," "leverage," "moving forward" (corporate fluff)
❌ Generic phrases that lose the original's specificity
❌ Overly flowery or unnecessarily complex language

INSTEAD:
✓ Use specific, actionable language
✓ Maintain any deadlines or concrete details from the original
✓ Sound like a real person, not a template
✓ Be direct and clear while matching the tone mode
✓ Keep the same sentence count and message scope as the original`;

  const modeGuidelines: Record<Body['mode'], string> = {
    'polite-firm': `POLITE-FIRM MODE:
- Balance warmth with authority
- Use phrases like "I'd appreciate," "Let's," "I recommend," "Could you"
- Maintain respect while being assertive
- Include collaborative language but show clear boundaries
- Vary between diplomatic requests and gentle directives
- Keep any specific deadlines or details from the original
- **CRITICAL**: Don't add extra sentences - if input is "finish this", output should be ONE sentence like "Could you please finish this?" NOT "I'd appreciate it if you could complete this. It would be helpful."
- Examples of tone: "finish this" → "I'd appreciate you finishing this" OR "Could you please finish this?"`,

    'confident': `CONFIDENT MODE:
- Project natural authority and expertise
- Use declarative statements and active voice
- Choose strong, decisive verbs (ensure, implement, establish, confirm, deliver)
- Remove hedging language (maybe, perhaps, I think, possibly)
- Vary between direct statements and strategic questions
- Preserve all specific details and deadlines
- Examples of tone: "Can you maybe look into this?" → "Please investigate this and report back by EOD" OR "I need your analysis on this today"`,

    'no-nonsense': `NO-NONSENSE MODE:
- Cut all fluff - maximum impact, minimum words
- Use imperative voice and action-oriented language
- Remove pleasantries, qualifiers, and softeners entirely
- Get straight to the point with zero ambiguity
- Keep all specific deadlines and details
- Vary between ultra-brief commands and terse explanations
- Examples of tone: "I was wondering if you could possibly..." → "Send the report by 3pm" OR "Need report by 3pm""`
  };

  return `${base}\n\n${modeGuidelines[mode]}\n\nREMEMBER: Create ONE single rewrite. Stay natural, specific, and human.`;
}

function buildUserPrompt(input: string, mode: Body['mode']): string {
  const examples = {
    'polite-firm': [
      'Original: "maybe we could try to do this differently?"\nRewrite option A: "I recommend we take a different approach here"\nRewrite option B: "Let\'s explore an alternative strategy for this"',
      'Original: "I think there might be an issue with the code"\nRewrite option A: "I\'ve identified an issue with the code that needs attention"\nRewrite option B: "There\'s a code issue we should address"',
      'Original: "can you possibly finish this soon?"\nRewrite option A: "I\'d appreciate having this completed by tomorrow"\nRewrite option B: "Let\'s aim to get this done by tomorrow"'
    ],
    'confident': [
      'Original: "I was thinking we should probably consider updating the API"\nRewrite option A: "We need to update the API immediately"\nRewrite option B: "This API requires an update now"',
      'Original: "maybe you could look into the database issue?"\nRewrite option A: "Please investigate the database issue and report back by EOD"\nRewrite option B: "I need your analysis on the database issue today"',
      'Original: "I think we might want to deploy this"\nRewrite option A: "Let\'s deploy this today"\nRewrite option B: "Deploy this by end of day"'
    ],
    'no-nonsense': [
      'Original: "I was wondering if you might be able to send me those files"\nRewrite option A: "Send the files by noon"\nRewrite option B: "Need files by noon"',
      'Original: "it would be great if we could possibly finish the report"\nRewrite option A: "Complete the report today"\nRewrite option B: "Finish report by EOD"',
      'Original: "can you maybe review the PR when you get a chance?"\nRewrite option A: "Review the PR by 3pm"\nRewrite option B: "Need PR review by 3pm"'
    ]
  };

  return `Transform this message using ${mode} style.

CRITICAL REMINDERS:
- Return ONLY the raw rewritten text (no labels, no "Version 1/2:", no quotes, no explanations)
- KEEP all specific details from the original (deadlines, names, technical terms, numbers)
- **MATCH THE LENGTH** - If the original is 1 sentence, return 1 sentence. If 2 sentences, return 2 sentences.
- **DO NOT ADD** extra sentences, follow-ups, or context that wasn't in the original
- **REWRITE, DON'T EXPAND** - Transform what's there, don't add new content
- Sound NATURAL and HUMAN - avoid corporate jargon like "at your earliest convenience"
- Make it SPECIFIC and ACTIONABLE, not generic
- Create meaningful variations in structure and vocabulary

Examples showing diversity (in actual output, omit the "Rewrite option A/B" labels):
${examples[mode].join('\n\n')}

Now rewrite this message:
"""${input}"""

Return the result ONLY as a JSON object exactly in this shape:
{"options":["rewrite_option_1","rewrite_option_2"]}
- Provide two concise, distinct rewrites in the array
- Do not include any other keys or text outside this JSON object
- Do NOT add sentences or expand beyond the original scope.`;
}

function label(mode: Body['mode']): string {
  return mode === 'polite-firm' ? 'polite but firm' : mode;
}