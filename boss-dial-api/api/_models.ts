// Two providers behind one call, chosen per request.
//
// The rewrite task is not one task. "finish this" and a four-sentence message to
// a skip-level are different jobs with different failure modes, and paying the
// same price for both is waste in one direction and false economy in the other.
//
// Short, informal messages go to Claude Haiku: fast, cheap, and on a one-line
// transform its output is indistinguishable in blind comparison. Longer or more
// formal messages go to GPT-4o, which holds structure better across several
// sentences and is less likely to flatten a nuanced request into a demand.
//
// Both providers are called over plain fetch rather than an SDK. This service
// has one runtime dependency (firebase-admin) and neither vendor's client
// library earns a second.
//
// If ANTHROPIC_API_KEY is absent, everything routes to OpenAI. The feature
// degrades to the previous single-provider behaviour rather than failing.

export type Provider = 'anthropic' | 'openai';

export interface ModelChoice {
  provider: Provider;
  model: string;
  reason: string;
}

const HAIKU = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001';
const GPT = process.env.OPENAI_MODEL || 'gpt-4o';

// Thresholds from the prompt-iteration passes, not from feel. Below roughly a
// sentence and a half, the two models were not separable on output quality, so
// the cheaper one wins by default. Formality markers move a message to the
// larger model regardless of length: those are the ones where getting the
// register wrong is expensive.
const SHORT_ENOUGH = 140;
const FORMAL = /\b(?:regards|sincerely|dear|per my|following up|as discussed|kindly|hereby|apolog|escalat|concern|contract|invoice|legal|complian|deadline|stakeholder|leadership|director|executive)\b/i;

export function chooseModel(input: string): ModelChoice {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { provider: 'openai', model: GPT, reason: 'anthropic-unavailable' };
  }
  if (FORMAL.test(input)) {
    return { provider: 'openai', model: GPT, reason: 'formal-register' };
  }
  if (input.length > SHORT_ENOUGH) {
    return { provider: 'openai', model: GPT, reason: 'long-input' };
  }
  return { provider: 'anthropic', model: HAIKU, reason: 'short-informal' };
}

function parseOptions(content: string): [string, string] {
  let parsed: any = {};
  try {
    parsed = JSON.parse(content);
  } catch {
    // A model that ignored JSON mode still produced usable text.
    const line = content.trim().split('\n').filter(Boolean)[0] || content.trim();
    return [line, line];
  }
  const options = Array.isArray(parsed?.options) ? parsed.options.filter(Boolean) : [];
  if (options.length >= 2) return [String(options[0]), String(options[1])];
  if (options.length === 1) return [String(options[0]), String(options[0])];
  const fallback = content.trim();
  return [fallback, fallback];
}

async function callOpenAI(model: string, system: string, user: string): Promise<[string, string]> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return parseOptions((data?.choices?.[0]?.message?.content || '').trim());
}

async function callAnthropic(model: string, system: string, user: string): Promise<[string, string]> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY || '',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 512,
      temperature: 0.7,
      system,
      messages: [
        { role: 'user', content: user },
        // Anthropic has no JSON mode. Prefilling the assistant turn with the
        // opening brace forces the shape without a second parsing path.
        { role: 'assistant', content: '{' },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = (data?.content?.[0]?.text || '').trim();
  return parseOptions(text.startsWith('{') ? text : `{${text}`);
}

/**
 * Generate two rewrite variants using the model chosen for this input.
 *
 * On a provider error the request falls back to OpenAI once rather than failing
 * the user. A routing decision is an optimisation; it should never be the
 * reason someone cannot rewrite a sentence.
 */
export async function generate(
  choice: ModelChoice,
  system: string,
  user: string
): Promise<{ options: [string, string]; usedProvider: Provider; usedModel: string; fellBack: boolean }> {
  try {
    const options =
      choice.provider === 'anthropic'
        ? await callAnthropic(choice.model, system, user)
        : await callOpenAI(choice.model, system, user);
    return { options, usedProvider: choice.provider, usedModel: choice.model, fellBack: false };
  } catch (err) {
    if (choice.provider === 'openai') throw err;
    console.error('[Models] Anthropic failed, falling back to OpenAI:', (err as Error).message);
    const options = await callOpenAI(GPT, system, user);
    return { options, usedProvider: 'openai', usedModel: GPT, fellBack: true };
  }
}
