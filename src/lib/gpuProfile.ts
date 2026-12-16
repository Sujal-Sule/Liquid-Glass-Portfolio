export type RendererBackendLabel = 'WEBGPU' | 'WEBGL2';

export interface GpuProfile {
  hasGraphics: boolean;
  isSoftwareRenderer: boolean;
  isIntegratedGpu: boolean;
  rendererName: string;
  cores: number;
  memoryGb: number;
  preferWebGL2: boolean;
  maxDpr: number;
  ambientFpsCap: number | null;
}

const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|softpipe|mesa offscreen|microsoft basic render|lavapipe/i;

const INTEGRATED_GPU_RE =
  /intel|uhd\s*(graphics)?|iris|hd\s*graphics|swiftshader|llvmpipe|softpipe|mesa|lavapipe|microsoft basic render/i;

let cachedProfile: GpuProfile | null = null;

export function getGpuProfile(): GpuProfile {
  if (cachedProfile) return cachedProfile;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      hasGraphics: false,
      isSoftwareRenderer: false,
      isIntegratedGpu: false,
      rendererName: '',
      cores: 4,
      memoryGb: 4,
      preferWebGL2: true,
      maxDpr: 1.5,
      ambientFpsCap: null,
    };
  }

  let hasGraphics = 'gpu' in navigator;
  let rendererName = '';
  let isSoftwareRenderer = false;
  let isIntegratedGpu = false;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      hasGraphics = true;
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const rawRenderer = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      rendererName = rawRenderer;
      isSoftwareRenderer = SOFTWARE_RENDERER_RE.test(rawRenderer);
      isIntegratedGpu = INTEGRATED_GPU_RE.test(rawRenderer);
    }
  } catch {
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores =
    typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
  const memoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  const preferWebGL2 = isSoftwareRenderer || isIntegratedGpu;

  cachedProfile = {
    hasGraphics,
    isSoftwareRenderer,
    isIntegratedGpu,
    rendererName,
    cores,
    memoryGb,
    preferWebGL2,
    maxDpr: isSoftwareRenderer ? 1 : isIntegratedGpu ? 1.25 : 1.5,
    ambientFpsCap: preferWebGL2 ? 30 : null,
  };

  return cachedProfile;
}
