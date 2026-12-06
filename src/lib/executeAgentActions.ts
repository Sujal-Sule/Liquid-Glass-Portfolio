import type { AgentClientAction, AgentSectionId } from '../../api/_lib/portfolioAgent';
import type { PerformanceMode } from '../context/PerformanceContext';
import type { SujalProjectSlug } from '../../api/_lib/sujalKnowledge';
import { forceMountSection } from './sectionPrewarm';

export interface ExecutedActionChip {
  id: string;
  label: string;
}

export interface AgentActionHandlers {
  navigateToSection: (domId: string, onArrival?: () => void) => void;
  openProjectCaseStudy: (slug: SujalProjectSlug) => void;
  downloadResume: () => void;
  copyEmail: () => void;
  switchPortfolioMode: (target: 'sujal_os' | 'editorial') => void;
  toggleSound: () => void;
  setPerformanceTier: (mode: PerformanceMode) => void;
  playSuccessChime?: () => void;
  beforeNavigateOrExit?: () => void;
}

const SECTION_DOM_ID_MAP: Record<AgentSectionId, string> = {
  hero: 'portfolio',
  expertise: 'expertise',
  about: 'about',
  experience: 'experience',
  'tech-stack': 'stack',
  projects: 'archives',
  hackathons: 'hackathons',
  contact: 'contact',
};

const SECTION_LABEL_MAP: Record<AgentSectionId, string> = {
  hero: 'Hero',
  expertise: 'Expertise',
  about: 'About Me',
  experience: 'Experience',
  'tech-stack': 'Tech Stack',
  projects: 'Projects',
  hackathons: 'Hackathons',
  contact: 'Contact',
};

const PROJECT_TITLE_MAP: Record<SujalProjectSlug, string> = {
  skillswap: 'SkillSwap',
  safepulse: 'SafePulse',
  echobook: 'EchoBook',
  safeflow: 'SafeFlow',
  origyn: 'Origyn',
  'aarogya-ai': 'AAROGYA AI',
};

export function describeAgentAction(action: AgentClientAction): string {
  switch (action.type) {
    case 'navigate_to_section':
      return `↗ Navigated to ${SECTION_LABEL_MAP[action.sectionId] || action.sectionId}`;
    case 'open_project_case_study':
      return `◈ Opened ${PROJECT_TITLE_MAP[action.projectId] || action.projectId} Case Study`;
    case 'download_resume':
      return '⬇ Downloading Resume PDF';
    case 'copy_email':
      return '✓ Copied sujalsule31@gmail.com';
    case 'prefill_contact_form':
      return '✓ Drafted Contact Form';
    case 'switch_portfolio_mode':
      return action.target === 'sujal_os'
        ? '◈ Launched SujalOS Deck'
        : '◈ Returned to Editorial Portfolio';
    case 'control_studio_ui':
      if (action.action === 'toggle_sound') return '♪ Toggled Studio Sound';
      return `⚙ Graphics Tier · ${action.action.replace('set_tier_', '').toUpperCase()}`;
  }
}

export function executeAgentActions(
  actions: AgentClientAction[],
  handlers: AgentActionHandlers,
): ExecutedActionChip[] {
  const chips: ExecutedActionChip[] = [];

  actions.forEach((action, index) => {
    chips.push({
      id: `${action.type}-${index}`,
      label: describeAgentAction(action),
    });

    switch (action.type) {
      case 'navigate_to_section': {
        const domId = SECTION_DOM_ID_MAP[action.sectionId] ?? 'portfolio';
        if (domId === 'hackathons' || domId === 'contact' || domId === 'archives') {
          forceMountSection(domId);
        }
        handlers.navigateToSection(domId);
        break;
      }
      case 'open_project_case_study': {
        handlers.openProjectCaseStudy(action.projectId);
        break;
      }
      case 'download_resume': {
        handlers.downloadResume();
        handlers.playSuccessChime?.();
        break;
      }
      case 'copy_email': {
        handlers.copyEmail();
        break;
      }
      case 'prefill_contact_form': {
        const dispatchPrefill = () => {
          window.dispatchEvent(
            new CustomEvent('sujal:prefill-contact', {
              detail: {
                name: action.name,
                email: action.email,
                message: action.message,
              },
            }),
          );
          const nameEl = document.getElementById('contact-name') as HTMLInputElement | null;
          const emailEl = document.getElementById('contact-email') as HTMLInputElement | null;
          const msgEl = document.getElementById('contact-message') as HTMLTextAreaElement | null;
          const targetEl = !action.name ? nameEl : !action.email ? emailEl : msgEl;
          targetEl?.focus({ preventScroll: true });
        };

        forceMountSection('contact');
        handlers.beforeNavigateOrExit?.();
        handlers.navigateToSection('contact', dispatchPrefill);
        handlers.playSuccessChime?.();
        break;
      }
      case 'switch_portfolio_mode': {
        handlers.switchPortfolioMode(action.target);
        break;
      }
      case 'control_studio_ui': {
        if (action.action === 'toggle_sound') {
          handlers.toggleSound();
        } else if (action.action === 'set_tier_high') {
          handlers.setPerformanceTier('high');
        } else if (action.action === 'set_tier_medium') {
          handlers.setPerformanceTier('medium');
        } else if (action.action === 'set_tier_low') {
          handlers.setPerformanceTier('low');
        }
        break;
      }
    }
  });

  return chips;
}
