// PII scrubbing: strip identifying details out of user text before it reaches
// any model provider, then put them back in the rewrite.
//
// Users paste real workplace messages into this thing. Those messages carry
// colleagues' names, work email addresses and phone numbers, and none of that
// needs to leave the browser to answer "make this sound more confident".
//
// Redaction alone would be wrong: deleting "Sarah" from "Can you ask Sarah?"
// changes the message. So each match is replaced with a stable placeholder the
// model is instructed to carry through untouched, and the original value is
// substituted back into the returned text. The provider sees [NAME_1]; the user
// sees Sarah.
//
// Name detection is a heuristic and is deliberately conservative. A missed name
// is a privacy miss; a false positive corrupts the user's message. When in
// doubt this leaves the token alone. Emails and phone numbers are structured
// and are matched exactly.

export type PiiMap = Record<string, string>;

const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// International, US-style with separators, and parenthesised area codes.
// Requires at least 7 digits so it does not eat years, prices or ticket numbers.
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,4}[\s.-]\d{3,4}(?:[\s.-]\d{2,4})?\b/g;

// A name in this position is a name, whatever else it looks like.
const SALUTATION = /\b(?:hi|hey|hello|dear|thanks|thank you|cc|ccing|regards|morning|afternoon)\b[,\s]+([A-Z][a-z]{1,20})\b/gi;
const MENTION = /@([A-Za-z][A-Za-z0-9._-]{1,30})\b/g;

// Capitalised words that are not people. Kept tight on purpose: this list only
// has to cover words likely to start a sentence or appear mid-message in the
// kind of text this tool sees.
const NOT_A_NAME = new Set([
  'i', 'a', 'an', 'the', 'this', 'that', 'these', 'those', 'it', 'we', 'you', 'they', 'he', 'she',
  'can', 'could', 'would', 'should', 'will', 'shall', 'may', 'might', 'must', 'do', 'does', 'did',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'let', 'lets',
  'please', 'thanks', 'thank', 'sorry', 'yes', 'no', 'ok', 'okay', 'sure', 'just', 'also',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december',
  'today', 'tomorrow', 'yesterday', 'tonight', 'morning', 'afternoon', 'evening',
  'if', 'when', 'while', 'because', 'but', 'and', 'or', 'so', 'then', 'now', 'here', 'there',
  'what', 'why', 'how', 'who', 'where', 'which', 'any', 'all', 'some', 'every', 'each',
  'my', 'our', 'your', 'their', 'his', 'her', 'its',
  'need', 'want', 'get', 'got', 'make', 'made', 'send', 'sent', 'take', 'give', 'go', 'going',
  'api', 'pr', 'prs', 'qa', 'ui', 'ux', 'eod', 'eow', 'asap', 'fyi', 'wfh', 'ooo', 'kpi', 'sla',
  'slack', 'teams', 'zoom', 'jira', 'github', 'gitlab', 'notion', 'figma', 'gmail', 'outlook',
  'sprint', 'standup', 'retro', 'demo', 'ticket', 'release', 'deploy', 'staging', 'prod',
]);

function nextToken(kind: string, seen: Map<string, string>, map: PiiMap): (value: string) => string {
  return (value: string) => {
    const existing = seen.get(value.toLowerCase());
    if (existing) return existing;
    const token = `[${kind}_${seen.size + 1}]`;
    seen.set(value.toLowerCase(), token);
    map[token] = value;
    return token;
  };
}

/**
 * Replace emails, phone numbers and probable personal names with placeholders.
 *
 * Returns the scrubbed text and the map needed to reverse it. Order matters:
 * emails are taken first so that an address is never partly eaten by the phone
 * or name pass.
 */
export function scrub(input: string): { text: string; map: PiiMap } {
  const map: PiiMap = {};

  const emailToken = nextToken('EMAIL', new Map(), map);
  let text = input.replace(EMAIL, (m) => emailToken(m));

  const phoneToken = nextToken('PHONE', new Map(), map);
  text = text.replace(PHONE, (m) => (m.replace(/\D/g, '').length >= 7 ? phoneToken(m) : m));

  const nameSeen = new Map<string, string>();
  const nameToken = nextToken('NAME', nameSeen, map);

  // Pass 1: unambiguous positions.
  text = text.replace(SALUTATION, (whole, name: string) =>
    whole.replace(new RegExp(`\\b${name}\\b`), nameToken(name))
  );
  text = text.replace(MENTION, (_whole, handle: string) => `@${nameToken(handle)}`);

  // Pass 2: any remaining occurrence of a name already identified above. If
  // "Sarah" was scrubbed in the greeting, every later "Sarah" is the same person.
  for (const [lower, token] of nameSeen) {
    text = text.replace(new RegExp(`\\b${lower}\\b`, 'gi'), token);
  }

  // Pass 3: capitalised mid-sentence words that are not sentence-initial and are
  // not known non-names. Sentence-initial words are skipped entirely, since
  // "Send the report" would otherwise lose its verb.
  text = text.replace(/(^|[.!?]\s+|\n)?\b([A-Z][a-z]{1,20})\b/g, (whole, lead, word: string) => {
    if (lead !== undefined && lead !== '') return whole;      // sentence-initial, leave alone
    if (NOT_A_NAME.has(word.toLowerCase())) return whole;
    if (word.length < 3) return whole;
    return whole.replace(word, nameToken(word));
  });

  return { text, map };
}

/** Put the real values back. Tolerates a model that changed placeholder spacing. */
export function restore(text: string, map: PiiMap): string {
  let out = text;
  for (const [token, value] of Object.entries(map)) {
    const inner = token.slice(1, -1);
    out = out.replace(new RegExp(`\\[\\s*${inner}\\s*\\]`, 'g'), value);
  }
  return out;
}

/** Appended to the system prompt whenever anything was scrubbed. */
export function placeholderInstruction(map: PiiMap): string {
  if (Object.keys(map).length === 0) return '';
  return `\n\nPLACEHOLDERS: This message contains tokens in square brackets such as ${Object.keys(map)
    .slice(0, 3)
    .join(', ')}. Each one stands for a name, email address or phone number that has been removed. Reproduce every placeholder exactly as written, in a natural position. Never rewrite, translate, expand or drop one, and never invent a new one.`;
}

/** For telemetry: how much was removed, never what. */
export function scrubStats(map: PiiMap) {
  const kinds = Object.keys(map).map((t) => t.split('_')[0].slice(1));
  return {
    'pii.total': kinds.length,
    'pii.names': kinds.filter((k) => k === 'NAME').length,
    'pii.emails': kinds.filter((k) => k === 'EMAIL').length,
    'pii.phones': kinds.filter((k) => k === 'PHONE').length,
  };
}
