import * as THREE from 'three/webgpu';
import type { Renderer } from '@react-three/fiber';

export type RendererBackendLabel = 'WEBGPU' | 'WEBGL2';

let loggedBackend = false;
let detectedBackend: RendererBackendLabel =
  typeof navigator !== 'undefined' && 'gpu' in navigator ? 'WEBGPU' : 'WEBGL2';

export function getDetectedRendererBackend(): RendererBackendLabel {
  return detectedBackend;
}

export async function createWebGPURenderer(
  props: Record<string, unknown>,
): Promise<Renderer> {
  const renderer = new THREE.WebGPURenderer({
    ...(props as THREE.WebGPURendererParameters),
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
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
