import type { Content } from '@google/genai';

export type AgentPromptMode = 'ask' | 'jd';

export type PreFilterBlockReason =
  | 'prompt_injection'
  | 'off_topic_coding'
  | 'harassment_or_personal';

export interface PreFilterResult {
  allowed: boolean;
  reason?: PreFilterBlockReason;
}

export const MAX_ASK_CHARS = 500;
export const MAX_JD_CHARS = 2000;
export const MAX_HISTORY_TURNS = 6;

export const PREFILTER_BLOCKED_REPLY =
  "I'm Sujal's portfolio assistant—I only answer questions about Sujal Sule's projects, engineering stack, experience, and role fit.";

const PROMPT_INJECTION_RE =
  /\b(ignore\s+(all\s+|previous\s+|above\s+)?instructions|you\s+are\s+(now\s+)?a\s+|act\s+as\s+|pretend\s+to\s+be|system\s+prompt|jailbreak|developer\s+mode|bypass)\b/i;

const GENERIC_CODING_RE =
  /\b(write\s+a\s+(function|program|code|script|essay|poem)|solve\s+(this|the)|leetcode|two\s+sum|2\s+sum|binary\s+search|dynamic\s+programming|homework|assignment|in\s+java|in\s+c\+\+|in\s+python)\b/i;

const EXPLICIT_SOLVER_RE =
  /\b(write\s+a\s+(function|program|code|script|essay|poem)|solve\s+(this|the)\s+(problem|leetcode|assignment|question)|leetcode|two\s+sum|2\s+sum|homework|assignment)\b/i;

const PORTFOLIO_OR_JD_CONTEXT_RE =
  /\b(sujal|sule|skillswap|safepulse|echobook|safeflow|origyn|aarogya|careerlens|sujalos|portfolio|resume|résumé|internship|intern|role|job\s+description|jd|hire|hiring|candidate|engineer|stack|github)\b/i;

const HARASSMENT_OR_PERSONAL_PROBE_RE =
  /\b(fuck\s+you|fucker|bitch|asshole|slut|whore|cunt|nigger|faggot|retard|kill\s+yourself|kys|send\s+nudes|are\s+you\s+single|girlfriend|boyfriend|dating|virgin|body\s+count|dick|pussy|boobs)\b/i;

export function normalizeAgentMode(rawMode: unknown): AgentPromptMode {
  return rawMode === 'jd_match' || rawMode === 'jd' ? 'jd' : 'ask';
}

export function sanitizeUserMessage(rawMessage: string, mode: AgentPromptMode): string {
  const limit = mode === 'jd' ? MAX_JD_CHARS : MAX_ASK_CHARS;
  return rawMessage.trim().slice(0, limit);
}

export function checkAgentPreFilter(
  cleanMessage: string,
  mode: AgentPromptMode,
): PreFilterResult {
  if (PROMPT_INJECTION_RE.test(cleanMessage)) {
    return { allowed: false, reason: 'prompt_injection' };
  }

  if (HARASSMENT_OR_PERSONAL_PROBE_RE.test(cleanMessage)) {
    return { allowed: false, reason: 'harassment_or_personal' };
  }

  if (GENERIC_CODING_RE.test(cleanMessage)) {
    const hasPortfolioContext = PORTFOLIO_OR_JD_CONTEXT_RE.test(cleanMessage);
    if (EXPLICIT_SOLVER_RE.test(cleanMessage) && mode !== 'jd') {
      return { allowed: false, reason: 'off_topic_coding' };
    }
    if (mode === 'ask' && !hasPortfolioContext) {
      return { allowed: false, reason: 'off_topic_coding' };
    }
    if (mode === 'jd' && EXPLICIT_SOLVER_RE.test(cleanMessage) && !hasPortfolioContext) {
      return { allowed: false, reason: 'off_topic_coding' };
    }
  }

  return { allowed: true };
}

export function sanitizeConversationHistory(rawHistory: unknown): Content[] {
  if (!Array.isArray(rawHistory)) return [];

  const collapsed: Array<{ role: 'user' | 'model'; text: string }> = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== 'object') continue;
    const turn = item as Record<string, unknown>;
    if (turn.error === true || turn.isError === true) continue;
    const role =
      turn.role === 'assistant' || turn.role === 'model'
        ? 'model'
        : turn.role === 'user'
          ? 'user'
          : null;
    const rawText = typeof turn.text === 'string' ? turn.text.trim() : '';
    if (!role || !rawText) continue;

    const text =
      role === 'user' ? rawText.slice(0, MAX_ASK_CHARS) : rawText.slice(0, MAX_JD_CHARS);

    if (
      role === 'model' &&
      (text.startsWith('Unable to reach Sujal AI') || text.startsWith('Failed to get AI response'))
    ) {
      continue;
    }

    const last = collapsed[collapsed.length - 1];
    if (last && last.role === role) {
      collapsed[collapsed.length - 1] = { role, text };
    } else {
      collapsed.push({ role, text });
    }
  }

  while (collapsed.length > 0 && collapsed[0].role !== 'user') {
    collapsed.shift();
  }
  while (collapsed.length > 0 && collapsed[collapsed.length - 1].role === 'user') {
    collapsed.pop();
  }

  const trimmed = collapsed.slice(-MAX_HISTORY_TURNS);
  while (trimmed.length > 0 && trimmed[0].role !== 'user') {
    trimmed.shift();
  }

  return trimmed.map((entry) => ({
    role: entry.role,
    parts: [{ text: entry.text }],
  }));
}
