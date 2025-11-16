// Vercel API handler for Node.js runtime
import { IncomingMessage, ServerResponse } from 'http';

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
  try {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
      json({}, 204, res);
      return;
    }

    if (req.method !== 'POST') {
      json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405, res);
      return;
    }

    // Check environment variables
    if (!process.env.OPENAI_API_KEY) {
      json({ error: 'Missing OPENAI_API_KEY', code: 'CONFIG_ERROR' }, 500, res);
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
    } catch {}
    
    const input = (body?.input || '').toString();
    const mode = (body?.mode || 'confident') as Body['mode'];
    if (!input) {
      json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400, res);
      return;
    }

    // Generate response
    const options = await generateWithOpenAI(input, mode);
    json({ options }, 200, res);
    
  } catch (err) {
    json({ 
      error: 'Server error', 
      code: 'INTERNAL_ERROR',
      detail: err instanceof Error ? err.message : 'Unknown error'
    }, 500, res);
  }
}

async function generateWithOpenAI(input: string, mode: Body['mode']): Promise<[string, string]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY');

  const system = buildSystemPrompt(mode);
  const user = buildUserPrompt(input, mode);

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.8, // Increased for more diversity
      n: 2,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OpenAI ${res.status}: ${body}`);
  }
  const data = await res.json();
  const choices = (data?.choices || []) as Array<{ message?: { content?: string } }>;
  const a = (choices[0]?.message?.content || '').trim();
  const b = (choices[1]?.message?.content || a).trim();
  return [a, b];
}

function buildSystemPrompt(mode: Body['mode']): string {
  const base = `You are an expert communication coach specializing in professional messaging. Your goal is to transform tentative, unclear, or weak messages into powerful, confident communication.

CRITICAL INSTRUCTIONS:
1. Generate TWO DISTINCTLY DIFFERENT rewrites - vary sentence structure, word choice, and approach
2. Each version should feel unique while maintaining the same core message
3. Use diverse vocabulary - avoid repeating the same adjectives or phrases between versions
4. Experiment with different sentence structures (active vs passive, short vs compound, etc.)
5. Return ONLY the rewritten text - no quotes, no explanations, no meta-commentary
6. Keep the same level of formality as the original context`;

  const modeGuidelines: Record<Body['mode'], string> = {
    'polite-firm': `POLITE-FIRM MODE:
- Balance warmth with authority
- Use phrases like "I'd appreciate," "Let's," "I recommend," "It would be helpful"
- Maintain respect while being assertive
- Include collaborative language but show clear boundaries
- Vary between diplomatic requests and gentle directives
- Examples of tone: "I need this by Friday" → "I'd appreciate having this by Friday to keep us on track" OR "Let's plan to have this completed by Friday"`,
    
    'confident': `CONFIDENT MODE:
- Project natural authority and expertise
- Use declarative statements and active voice
- Choose strong, decisive verbs (ensure, implement, establish, confirm)
- Remove hedging language (maybe, perhaps, I think, possibly)
- Vary between direct statements and strategic questions
- Examples of tone: "Can you maybe look into this?" → "Please investigate this and report back by EOD" OR "I need your analysis on this by end of day"`,
    
    'no-nonsense': `NO-NONSENSE MODE:
- Cut all fluff - maximum impact, minimum words
- Use imperative voice and action-oriented language
- Remove pleasantries, qualifiers, and softeners entirely
- Get straight to the point with zero ambiguity
- Vary between ultra-brief commands and terse explanations
- Examples of tone: "I was wondering if you could possibly..." → "Send me the report by 3pm" OR "Need the report. 3pm deadline"`
  };

  return `${base}\n\n${modeGuidelines[mode]}\n\nREMEMBER: Create two DIFFERENT versions with varied vocabulary and structure.`;
}

function buildUserPrompt(input: string, mode: Body['mode']): string {
  const examples = {
    'polite-firm': [
      'Original: "maybe we could try to do this differently?"\nRewrite option A: "I recommend we take a different approach here"\nRewrite option B: "Let\'s explore an alternative strategy for this"',
      'Original: "I think there might be an issue"\nRewrite option A: "I\'ve identified a concern that needs attention"\nRewrite option B: "There\'s an issue we should address"'
    ],
    'confident': [
      'Original: "I was thinking we should probably consider..."\nRewrite option A: "We need to implement this change immediately"\nRewrite option B: "This requires our immediate action"',
      'Original: "maybe you could look into this?"\nRewrite option A: "Please investigate and report back by EOD"\nRewrite option B: "I need your analysis on this today"'
    ],
    'no-nonsense': [
      'Original: "I was wondering if you might be able to..."\nRewrite option A: "Send the files by noon"\nRewrite option B: "Need files. Noon deadline"',
      'Original: "it would be great if we could possibly..."\nRewrite option A: "Complete this today"\nRewrite option B: "Finish by EOD"'
    ]
  };

  return `Transform this message using ${mode} style.

IMPORTANT: Since n=2, you will be called twice. Each time, return ONLY the raw rewritten text with NO labels, NO prefixes like "Version 1:" or "Version 2:", NO quotes around it, and NO explanations.

Examples showing diversity (note: in actual output, omit the "Rewrite option A/B" labels):
${examples[mode].join('\n\n')}

Now rewrite this message:
"""${input}"""

Return ONLY the rewritten message text - nothing else.`;
}

function label(mode: Body['mode']): string {
  return mode === 'polite-firm' ? 'polite but firm' : mode;
}