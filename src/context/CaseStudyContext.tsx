import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getProjectBySlug, type ProjectData } from '../data/projects';
import { useSmoothScroll } from './SmoothScrollContext';
import { useSound } from './SoundContext';
import proj1Img from '../assets/images/regenerated_image_1779527125445.png';
import proj2Img from '../assets/images/regenerated_image_1779527128713.png';
import proj3Img from '../assets/images/regenerated_image_1779526938706.png';
import proj4Img from '../assets/images/regenerated_image_1779527148841.png';
import origynImg from '../assets/images/Origyn.jpeg';
import aarogyaImg from '../assets/images/Arrogya_ai.jpeg';

const projectImagesBySlug: Record<string, string> = {
  skillswap: proj1Img,
  safepulse: proj2Img,
  echobook: proj3Img,
  safeflow: proj4Img,
  origyn: origynImg,
  'aarogya-ai': aarogyaImg,
};

export interface ActiveCaseStudy {
  project: ProjectData;
  imageSrc: string;
  sourceEl: HTMLElement | null;
  triggerEl: HTMLElement | null;
}

interface CaseStudyContextValue {
  activeCaseStudy: ActiveCaseStudy | null;
  activeCaseStudyId: string | null;
  openCaseStudy: (
    slug: string,
    options?: { sourceEl?: HTMLElement | null; triggerEl?: HTMLElement | null },
  ) => boolean;
  clearCaseStudy: () => void;
}

const CaseStudyContext = createContext<CaseStudyContextValue>({
  activeCaseStudy: null,
  activeCaseStudyId: null,
  openCaseStudy: () => false,
  clearCaseStudy: () => {},
});

export function useCaseStudy() {
  return useContext(CaseStudyContext);
}

export function CaseStudyProvider({ children }: { children: ReactNode }) {
  const [activeCaseStudy, setActiveCaseStudy] = useState<ActiveCaseStudy | null>(null);
  const { lenis } = useSmoothScroll();
  const { playFlipTransition } = useSound();

  const openCaseStudy = useCallback(
    (
      slug: string,
      options?: { sourceEl?: HTMLElement | null; triggerEl?: HTMLElement | null },
    ) => {
      const project = getProjectBySlug(slug);
      if (!project) return false;
      const imageSrc = projectImagesBySlug[slug];
      if (!imageSrc) return false;

      lenis?.stop();
      playFlipTransition(true);

      setActiveCaseStudy({
        project,
        imageSrc,
        sourceEl: options?.sourceEl ?? null,
        triggerEl:
          options?.triggerEl ?? (document.activeElement as HTMLElement | null) ?? null,
      });
      return true;
    },
    [lenis, playFlipTransition],
  );

  const clearCaseStudy = useCallback(() => {
    setActiveCaseStudy(null);
    requestAnimationFrame(() => {
      lenis?.start();
    });
  }, [lenis]);

  const activeCaseStudyId = activeCaseStudy?.project.id ?? null;

  const value = useMemo(
    () => ({
      activeCaseStudy,
      activeCaseStudyId,
      openCaseStudy,
      clearCaseStudy,
    }),
    [activeCaseStudy, activeCaseStudyId, openCaseStudy, clearCaseStudy],
  );

  return <CaseStudyContext.Provider value={value}>{children}</CaseStudyContext.Provider>;
}
