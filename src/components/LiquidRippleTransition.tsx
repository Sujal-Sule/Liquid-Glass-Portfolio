import { useEffect, useMemo, useRef } from 'react';
import { MeshBasicNodeMaterial, PlaneGeometry, Vector2 } from 'three/webgpu';
import {
  Fn,
  abs,
  clamp,
  color,
  exp,
  float,
  length,
  mix,
  mx_noise_float,
  select,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { createWebGPURenderer } from '../lib/createWebGPURenderer';
import { gsap } from '../lib/gsapSetup';

interface LiquidRippleTransitionProps {
  targetHref: string;
  originUv: { x: number; y: number };
  currentPathname: string;
  onRouteSwap: (href: string) => void;
  onRevealStart: () => void;
  onComplete: () => void;
}

interface RippleQuadProps {
  originUv: { x: number; y: number };
  progressRef: { current: number };
  onFirstFrame: () => void;
}

function RippleQuad({ originUv, progressRef, onFirstFrame }: RippleQuadProps) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const maxRadius = Math.hypot(
    Math.max(originUv.x, 1 - originUv.x) * aspect,
    Math.max(originUv.y, 1 - originUv.y),
  );

  const firstFrameFiredRef = useRef(false);

  const { geometry, material, uniforms } = useMemo(() => {
    const geom = new PlaneGeometry(2, 2);

    const uProgress = uniform(0);
    const uOrigin = uniform(new Vector2(originUv.x, originUv.y));
    const uAspect = uniform(aspect);
    const uMaxRadius = uniform(maxRadius);
    const uTime = uniform(0);

    const mat = new MeshBasicNodeMaterial();
    mat.transparent = true;
    mat.toneMapped = false;

    mat.colorNode = Fn(() => {
      const uvCoord = uv();
      const delta = uvCoord.sub(uOrigin).mul(vec2(uAspect, 1.0));
      const rawDist = length(delta);

      const noiseVal = mx_noise_float(vec3(uvCoord.mul(3.5), uTime.mul(0.6))).mul(0.065);
      const d = rawDist.add(noiseVal);

      const t1 = clamp(uProgress.div(0.5), 0.0, 1.0);
      const t2 = clamp(uProgress.sub(0.5).div(0.5), 0.0, 1.0);

      const rCover = t1.mul(uMaxRadius.add(0.16)).sub(0.06);
      const rReveal = t2.mul(uMaxRadius.add(0.18)).sub(0.06);

      const alphaCover = smoothstep(rCover.add(0.03), rCover.sub(0.03), d);
      const alphaReveal = smoothstep(rReveal.sub(0.03), rReveal.add(0.03), d);

      const isCoverPhase = uProgress.lessThanEqual(0.5);
      const bodyAlpha = select(isCoverPhase, alphaCover, alphaReveal);
      const activeR = select(isCoverPhase, rCover, rReveal);

      const ringSilver = exp(abs(d.sub(activeR).add(0.015)).mul(-68.0));
      const ringTeal = exp(abs(d.sub(activeR)).mul(-46.0));
      const ringOuter = exp(abs(d.sub(activeR).sub(0.015)).mul(-72.0));

      const obsidian = color('#050507').rgb;
      const liquidSilver = color('#F8FAFC').rgb;
      const emeraldTeal = color('#14B8A6').rgb;
      const slateIndigo = color('#4338CA').rgb;

      const causticColor = liquidSilver
        .mul(ringSilver.mul(0.95))
        .add(emeraldTeal.mul(ringTeal.mul(0.75)))
        .add(slateIndigo.mul(ringOuter.mul(0.45)));

      const finalRgb = mix(obsidian, causticColor, clamp(ringTeal.mul(0.9), 0.0, 1.0));
      const totalAlpha = clamp(bodyAlpha.add(ringTeal.mul(0.85)).add(ringSilver.mul(0.4)), 0.0, 1.0);

      return vec4(finalRgb, totalAlpha);
    })();

    return {
      geometry: geom,
      material: mat,
      uniforms: { uProgress, uOrigin, uAspect, uMaxRadius, uTime },
    };
  }, []);

  useEffect(() => {
    uniforms.uOrigin.value.set(originUv.x, originUv.y);
  }, [originUv.x, originUv.y, uniforms]);

  useEffect(() => {
    uniforms.uAspect.value = aspect;
    uniforms.uMaxRadius.value = maxRadius;
  }, [aspect, maxRadius, uniforms]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    uniforms.uTime.value += Math.min(delta, 0.05);
    uniforms.uProgress.value = progressRef.current;

    if (!firstFrameFiredRef.current) {
      firstFrameFiredRef.current = true;
      requestAnimationFrame(onFirstFrame);
    }
  });

  return (
    <mesh
      scale={[size.width / 2, size.height / 2, 1]}
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}

export default function LiquidRippleTransition({
  targetHref,
  originUv,
  currentPathname,
  onRouteSwap,
  onRevealStart,
  onComplete,
}: LiquidRippleTransitionProps) {
  const progressRef = useRef(0);
  const currentPathnameRef = useRef(currentPathname);
  currentPathnameRef.current = currentPathname;

  const routeReadyResolverRef = useRef<(() => void) | null>(null);
  const startedRef = useRef(false);
  const phase2StartedRef = useRef(false);
  const fallbackStartTimerRef = useRef<number | null>(null);
  const routeTimeoutRef = useRef<number | null>(null);
  const revealTlRef = useRef<gsap.core.Timeline | null>(null);
  const coverTlRef = useRef<gsap.core.Timeline | null>(null);
  const unmountedRef = useRef(false);

  const launchPhase2 = () => {
    if (unmountedRef.current || phase2StartedRef.current) return;
    phase2StartedRef.current = true;
    onRevealStart();

    const state = { progress: 0.5 };
    revealTlRef.current = gsap.timeline({
      onComplete: () => {
        if (!unmountedRef.current) onComplete();
      },
    });

    revealTlRef.current.to(state, {
      progress: 1.0,
      duration: 0.58,
      ease: 'power4.out',
      onUpdate: () => {
        progressRef.current = state.progress;
      },
    });
  };

  const handleFirstFrame = () => {
    if (unmountedRef.current || startedRef.current) return;
    startedRef.current = true;
    if (fallbackStartTimerRef.current !== null) {
      window.clearTimeout(fallbackStartTimerRef.current);
      fallbackStartTimerRef.current = null;
    }

    const state = { progress: 0 };
    coverTlRef.current = gsap.timeline({
      onComplete: () => {
        if (unmountedRef.current) return;
        progressRef.current = 0.5;
        onRouteSwap(targetHref);

        const waitForRoute = new Promise<void>((resolve) => {
          routeReadyResolverRef.current = resolve;
          routeTimeoutRef.current = window.setTimeout(resolve, 900);
        });

        waitForRoute.then(() => {
          if (routeTimeoutRef.current !== null) {
            window.clearTimeout(routeTimeoutRef.current);
            routeTimeoutRef.current = null;
          }
          routeReadyResolverRef.current = null;
          requestAnimationFrame(() => {
            launchPhase2();
          });
        });
      },
    });

    coverTlRef.current.to(state, {
      progress: 0.5,
      duration: 0.52,
      ease: 'power3.inOut',
      onUpdate: () => {
        progressRef.current = state.progress;
      },
    });
  };

  useEffect(() => {
    if (currentPathname === targetHref && routeReadyResolverRef.current) {
      routeReadyResolverRef.current();
    }
  }, [currentPathname, targetHref]);

  useEffect(() => {
    unmountedRef.current = false;
    fallbackStartTimerRef.current = window.setTimeout(handleFirstFrame, 180);

    return () => {
      unmountedRef.current = true;
      if (fallbackStartTimerRef.current !== null) window.clearTimeout(fallbackStartTimerRef.current);
      if (routeTimeoutRef.current !== null) window.clearTimeout(routeTimeoutRef.current);
      coverTlRef.current?.kill();
      revealTlRef.current?.kill();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[115] pointer-events-auto"
    >
      <Canvas
        orthographic
        frameloop="always"
        dpr={[1, 1.5]}
        gl={createWebGPURenderer}
        camera={{ position: [0, 0, 10], near: 0.1, far: 100, zoom: 1 }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <RippleQuad
          originUv={originUv}
          progressRef={progressRef}
          onFirstFrame={handleFirstFrame}
        />
      </Canvas>
    </div>
  );
}
