import * as THREE from 'three/webgpu';
import type { Renderer } from '@react-three/fiber';
import { getGpuProfile, type RendererBackendLabel } from './gpuProfile';

export type { RendererBackendLabel };

export interface CreateWebGPURendererOptions {
  preserveDrawingBuffer?: boolean;
}

let loggedBackend = false;
let detectedBackend: RendererBackendLabel = (() => {
  const profile = getGpuProfile();
  if (profile.preferWebGL2) return 'WEBGL2';
  return typeof navigator !== 'undefined' && 'gpu' in navigator ? 'WEBGPU' : 'WEBGL2';
})();

export function getDetectedRendererBackend(): RendererBackendLabel {
  return detectedBackend;
}

function patchCanvasForPreserveDrawingBuffer(canvas: HTMLCanvasElement) {
  const nativeGetContext = canvas.getContext.bind(canvas);
  canvas.getContext = ((
    contextId: string,
    options?: Record<string, unknown>,
  ) => {
    if (contextId === 'webgl2' || contextId === 'webgl') {
      return nativeGetContext(contextId, {
        ...(options ?? {}),
        preserveDrawingBuffer: true,
      });
    }
    return nativeGetContext(contextId, options as CanvasRenderingContext2DSettings);
  }) as typeof canvas.getContext;
}

export async function createWebGPURenderer(
  props: Record<string, unknown>,
  options?: CreateWebGPURendererOptions,
): Promise<Renderer> {
  if (
    options?.preserveDrawingBuffer &&
    typeof HTMLCanvasElement !== 'undefined' &&
    props.canvas instanceof HTMLCanvasElement
  ) {
    patchCanvasForPreserveDrawingBuffer(props.canvas);
  }

  const gpuProfile = getGpuProfile();
  const renderer = new THREE.WebGPURenderer({
    ...(props as THREE.WebGPURendererParameters),
    antialias: !gpuProfile.preferWebGL2,
    alpha: true,
    forceWebGL: gpuProfile.preferWebGL2,
    powerPreference: gpuProfile.preferWebGL2 ? 'low-power' : 'high-performance',
  });

  await renderer.init();

  const backend = renderer.backend as { isWebGPUBackend?: boolean } | undefined;
  detectedBackend = backend?.isWebGPUBackend ? 'WEBGPU' : 'WEBGL2';
  window.dispatchEvent(
    new CustomEvent('sujal:renderer-backend', { detail: detectedBackend }),
  );

  if (import.meta.env.DEV && !loggedBackend) {
    loggedBackend = true;
    console.info(
      'Renderer backend:',
      detectedBackend === 'WEBGPU' ? 'WebGPU' : 'WebGL 2 Fallback',
    );
  }

  return renderer as unknown as Renderer;
}
