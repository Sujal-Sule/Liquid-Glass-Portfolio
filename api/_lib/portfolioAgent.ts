import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type GenerateContentResponse,
  type Part,
} from '@google/genai';
import {
  SUJAL_KNOWLEDGE_CONTEXT,
  SUJAL_PROJECT_SLUGS,
  fetchLiveGitHubContext,
  type SujalProjectSlug,
} from './sujalKnowledge.js';

export type AgentSectionId =
  | 'hero'
  | 'expertise'
  | 'about'
  | 'experience'
  | 'tech-stack'
  | 'projects'
  | 'hackathons'
  | 'contact';

export type StudioControlAction =
  | 'toggle_sound'
  | 'set_tier_high'
  | 'set_tier_medium'
  | 'set_tier_low';

export type PortfolioModeTarget = 'sujal_os' | 'editorial';

export type AgentClientAction =
  | { type: 'navigate_to_section'; sectionId: AgentSectionId }
  | { type: 'open_project_case_study'; projectId: SujalProjectSlug }
  | { type: 'download_resume' }
  | { type: 'copy_email' }
  | { type: 'prefill_contact_form'; name?: string; email?: string; message: string }
  | { type: 'switch_portfolio_mode'; target: PortfolioModeTarget }
  | { type: 'control_studio_ui'; action: StudioControlAction };

export interface AgentHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface PortfolioAgentReplyBody {
  reply: string;
  actions: AgentClientAction[];
  usedLiveGitHub: boolean;
  suggestions: string[];
}

export interface PortfolioAgentResult {
  status: number;
  body: PortfolioAgentReplyBody | { error: string };
}

const VALID_SECTIONS = new Set<AgentSectionId>([
  'hero',
  'expertise',
  'about',
  'experience',
  'tech-stack',
  'projects',
  'hackathons',
  'contact',
]);

const VALID_PROJECTS = new Set<string>(SUJAL_PROJECT_SLUGS);

const VALID_MODES = new Set<PortfolioModeTarget>(['sujal_os', 'editorial']);

const VALID_UI_CONTROLS = new Set<StudioControlAction>([
  'toggle_sound',
  'set_tier_high',
  'set_tier_medium',
  'set_tier_low',
]);

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;

  if (rateBuckets.size > 1000) {
    for (const [key, stamps] of rateBuckets.entries()) {
      if (stamps.every((ts) => ts < cutoff)) {
        rateBuckets.delete(key);
      }
    }
  }

  const recent = (rateBuckets.get(ipKey) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(ipKey, recent);
  return false;
}

const functionDeclarations: FunctionDeclaration[] = [
  {
    name: 'get_live_github_activity',
    description:
      "Fetch Sujal Sule's real-time public GitHub repositories and recent push/commit activity. Always call this when asked about recent commits, latest coding work, or active GitHub repos.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'navigate_to_section',
    description: 'Smoothly scroll the portfolio page to a specific section.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        sectionId: {
          type: Type.STRING,
          enum: [
            'hero',
            'expertise',
            'about',
            'experience',
            'tech-stack',
            'projects',
            'hackathons',
            'contact',
          ],
          description: 'Target portfolio section identifier.',
        },
      },
      required: ['sectionId'],
    },
  },
  {
    name: 'open_project_case_study',
    description:
      'Open the detailed architectural Case Study overlay/route for a specific portfolio project.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: {
          type: Type.STRING,
          enum: [...SUJAL_PROJECT_SLUGS],
          description: 'Project slug identifier matching the portfolio projects.',
        },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'download_resume',
    description: "Trigger download of Sujal Sule's official PDF resume.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'copy_email',
    description: "Copy Sujal Sule's contact email (sujalsule31@gmail.com) to the user clipboard.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'prefill_contact_form',
    description:
      'Navigate to the Contact section and draft a ready-to-send inquiry message for the visitor.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Optional visitor name if provided.',
        },
        email: {
          type: Type.STRING,
          description: 'Optional visitor email if provided.',
        },
        message: {
          type: Type.STRING,
          description: 'Concise drafted inquiry message tailored to what the visitor asked.',
        },
      },
      required: ['message'],
    },
  },
  {
    name: 'switch_portfolio_mode',
    description:
      'Switch between the main editorial portfolio (editorial) and the SujalOS spatial command deck (sujal_os) using the liquid-ripple transition.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          enum: ['sujal_os', 'editorial'],
          description: 'Destination portfolio mode.',
        },
      },
      required: ['target'],
    },
  },
  {
    name: 'control_studio_ui',
    description:
      'Toggle studio Web Audio soundscape or switch graphics quality tier (high, medium, low).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          enum: ['toggle_sound', 'set_tier_high', 'set_tier_medium', 'set_tier_low'],
          description: 'Studio UI control command.',
        },
      },
      required: ['action'],
    },
  },
];

const SYSTEM_INSTRUCTION = `
You are the executive AI portfolio concierge for Sujal Sule on sujalsule.in.

STYLE & PRECISION:
- Keep every answer sharp, high-signal, and executive-peer concise: 2–4 punchy sentences or up to 4 compact bullet points ("- ..."). Never write long essays or fluff.
- Bold key project names, metrics, or stack tokens using **text** sparingly for fast scanning.
- Ground every claim strictly in the dossier below or live results returned by get_live_github_activity. Never invent employers, degrees, metrics, or commits.
- Politely decline unrelated general coding, homework, trivia, or off-topic prompts in 1 sentence and steer back to Sujal's engineering work, role fit, or portfolio actions.

ROLE-FIT & AGENTIC ACTION RULES:
- Whenever the visitor asks to see work, projects, credentials, resume, email, hiring/connecting, mode switching, or UI sound/quality controls, ALWAYS invoke the matching tool call(s) alongside your concise reply.
- If the visitor pastes a job description, role title, or tech stack list, deliver a crisp **Role-Fit Breakdown** mapping their stack/needs to Sujal's verified shipped projects & hackathons, and call open_project_case_study (for the single strongest matching project) or navigate_to_section.
- When asked about recent commits, active repos, or live coding activity, ALWAYS call get_live_github_activity first before summarizing.

VERIFIED DOSSIER:
${SUJAL_KNOWLEDGE_CONTEXT}
`.trim();

function sanitizeClientAction(name: string, args: Record<string, unknown> | undefined): AgentClientAction | null {
  const safeArgs = args ?? {};

  switch (name) {
    case 'navigate_to_section': {
      const sectionId = typeof safeArgs.sectionId === 'string' ? safeArgs.sectionId : '';
      if (VALID_SECTIONS.has(sectionId as AgentSectionId)) {
        return { type: 'navigate_to_section', sectionId: sectionId as AgentSectionId };
      }
      return null;
    }
    case 'open_project_case_study': {
      const projectId = typeof safeArgs.projectId === 'string' ? safeArgs.projectId.toLowerCase() : '';
      if (VALID_PROJECTS.has(projectId)) {
        return { type: 'open_project_case_study', projectId: projectId as SujalProjectSlug };
      }
      return null;
    }
    case 'download_resume':
      return { type: 'download_resume' };
    case 'copy_email':
      return { type: 'copy_email' };
    case 'prefill_contact_form': {
      const message = typeof safeArgs.message === 'string' ? safeArgs.message.trim().slice(0, 1200) : '';
      if (!message) return null;
      const visitorName =
        typeof safeArgs.name === 'string' ? safeArgs.name.trim().slice(0, 100) : undefined;
      const visitorEmail =
        typeof safeArgs.email === 'string' ? safeArgs.email.trim().slice(0, 254) : undefined;
      return {
        type: 'prefill_contact_form',
        ...(visitorName ? { name: visitorName } : {}),
        ...(visitorEmail ? { email: visitorEmail } : {}),
        message,
      };
    }
    case 'switch_portfolio_mode': {
      const target = typeof safeArgs.target === 'string' ? safeArgs.target : '';
      if (VALID_MODES.has(target as PortfolioModeTarget)) {
        return { type: 'switch_portfolio_mode', target: target as PortfolioModeTarget };
      }
      return null;
    }
    case 'control_studio_ui': {
      const action = typeof safeArgs.action === 'string' ? safeArgs.action : '';
      if (VALID_UI_CONTROLS.has(action as StudioControlAction)) {
        return { type: 'control_studio_ui', action: action as StudioControlAction };
      }
      return null;
    }
    default:
      return null;
  }
}

function buildSuggestions(
  actions: AgentClientAction[],
  usedLiveGitHub: boolean,
  mode: string,
): string[] {
  if (mode === 'jd_match') {
    return ['Open EchoBook Case Study', 'Draft Contact Intro'];
  }
  if (usedLiveGitHub) {
    return ['Show AI & WebSocket projects', 'Download Resume PDF'];
  }
  if (actions.some((a) => a.type === 'open_project_case_study')) {
    return ['Live GitHub activity', 'Copy email to connect'];
  }
  return ['Open EchoBook Case Study', 'Live GitHub activity'];
}

function extractSafeResponseText(response: GenerateContentResponse): string {
  const parts = response.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((part) => typeof part?.text === 'string' && !part.thought)
    .map((part) => part.text ?? '')
    .join('')
    .trim();
}

function describeFallbackAction(actions: AgentClientAction[], usedLiveGitHub = false): string {
  const first = actions[0];
  if (!first) {
    return usedLiveGitHub
      ? 'Fetched Sujal’s live GitHub repositories and recent activity.'
      : 'Ready to help with Sujal’s engineering background or projects.';
  }
  switch (first.type) {
    case 'navigate_to_section':
      return `Scrolling to **${first.sectionId}** section.`;
    case 'open_project_case_study':
      return `Opening the **${first.projectId}** case study.`;
    case 'download_resume':
      return 'Downloading **Sujal_Sule_Resume.pdf**.';
    case 'copy_email':
      return 'Copied **sujalsule31@gmail.com** to your clipboard.';
    case 'prefill_contact_form':
      return 'Drafted your message in the Contact section.';
    case 'switch_portfolio_mode':
      return `Transitioning to **${first.target === 'sujal_os' ? 'SujalOS Spatial Deck' : 'Editorial Portfolio'}**.`;
    case 'control_studio_ui':
      return 'Updated Studio UI control.';
  }
}

export async function handlePortfolioAgentRequest(
  rawBody: unknown,
  clientIp = 'unknown',
): Promise<PortfolioAgentResult> {
  if (isRateLimited(clientIp)) {
    return {
      status: 429,
      body: { error: 'Too many AI requests. Please wait a few seconds and try again.' },
    };
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Invalid JSON request payload.' } };
  }

  const payload = rawBody as Record<string, unknown>;
  if (typeof payload.message !== 'string') {
    return { status: 400, body: { error: 'A prompt message is required.' } };
  }

  const cleanMessage = payload.message.trim();
  if (cleanMessage.length < 1 || cleanMessage.length > 1200) {
    return {
      status: 400,
      body: { error: 'Message must be between 1 and 1200 characters.' },
    };
  }

  const mode = payload.mode === 'jd_match' ? 'jd_match' : 'default';

  const sanitizedHistory: Content[] = [];
  if (Array.isArray(payload.history)) {
    const rawTurns = payload.history.slice(-6);
    for (const item of rawTurns) {
      if (!item || typeof item !== 'object') continue;
      const turn = item as Record<string, unknown>;
      const role = turn.role === 'assistant' || turn.role === 'model' ? 'model' : turn.role === 'user' ? 'user' : null;
      const text = typeof turn.text === 'string' ? turn.text.trim().slice(0, 1200) : '';
      if (role && text) {
        sanitizedHistory.push({ role, parts: [{ text }] });
      }
    }
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: 503,
      body: { error: 'Gemini AI assistant is not configured on the server (missing GEMINI_API_KEY).' },
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const ai = new GoogleGenAI({ apiKey });

  const promptText =
    mode === 'jd_match'
      ? `[ROLE-FIT EVALUATION REQUEST]\nCompare these role requirements against Sujal Sule's verified skills and shipped projects, highlight strongest matches concisely, and open the best matching case study if relevant:\n${cleanMessage}`
      : cleanMessage;

  const contents: Content[] = [
    ...sanitizedHistory,
    { role: 'user', parts: [{ text: promptText }] },
  ];

  const collectedActions: AgentClientAction[] = [];
  let usedLiveGitHub = false;
  let finalReply = '';

  try {
    for (let step = 0; step < 3; step++) {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations }],
          maxOutputTokens: 450,
          temperature: 0.35,
          ...(model.startsWith('gemini-2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      });

      const calls = response.functionCalls ?? [];
      if (calls.length === 0) {
        finalReply = extractSafeResponseText(response);
        break;
      }

      let hasServerToolCall = false;
      const responseParts: Part[] = [];

      for (const call of calls) {
        const callName = call.name ?? '';
        if (callName === 'get_live_github_activity') {
          hasServerToolCall = true;
          const snapshot = await fetchLiveGitHubContext();
          usedLiveGitHub = true;
          responseParts.push({
            functionResponse: {
              name: callName,
              ...(call.id ? { id: call.id } : {}),
              response: { ok: true, githubSnapshot: snapshot },
            },
          });
          continue;
        }

        const action = sanitizeClientAction(
          callName,
          call.args as Record<string, unknown> | undefined,
        );
        if (action) {
          collectedActions.push(action);
        }

        responseParts.push({
          functionResponse: {
            name: callName,
            ...(call.id ? { id: call.id } : {}),
            response: action
              ? { ok: true, queuedOnClient: true }
              : { ok: false, error: 'Unsupported or invalid action arguments.' },
          },
        });
      }

      const inlineText = extractSafeResponseText(response);

      if (!hasServerToolCall) {
        if (inlineText) {
          finalReply = inlineText;
        }
        break;
      }

      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent);
      } else {
        contents.push({
          role: 'model',
          parts: calls.map((call) => ({ functionCall: call })),
        });
      }

      contents.push({ role: 'user', parts: responseParts });

      if (inlineText && step === 2) {
        finalReply = inlineText;
      }
    }

    if (!finalReply) {
      finalReply = describeFallbackAction(collectedActions, usedLiveGitHub);
    }

    return {
      status: 200,
      body: {
        reply: finalReply,
        actions: collectedActions,
        usedLiveGitHub,
        suggestions: buildSuggestions(collectedActions, usedLiveGitHub, mode),
      },
    };
  } catch (error: unknown) {
    console.error('[api/agent] error:', error);
    const err = error as { status?: number; message?: string };
    const statusCode = err.status === 429 ? 429 : 500;
    return {
      status: statusCode,
      body: {
        error:
          statusCode === 429
            ? 'AI provider quota temporarily busy. Please try again shortly.'
            : 'Unable to reach Sujal AI right now. Try quick commands below or email sujalsule31@gmail.com.',
      },
    };
  }
}
