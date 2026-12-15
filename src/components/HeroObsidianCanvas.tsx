import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  MathUtils,
  MeshBasicNodeMaterial,
  type Node,
  PlaneGeometry,
  Vector2,
} from 'three/webgpu';
import {
  Fn,
  clamp,
  color,
  cos,
  cross,
  dot,
  float,
  length,
  mix,
  mx_noise_float,
  normalize,
  positionLocal,
  positionViewDirection,
  positionWorld,
  pow,
  sin,
  smoothstep,
  time,
  transformNormalToView,
  uniform,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { createWebGPURenderer } from '../lib/createWebGPURenderer';
import { usePreloader } from '../context/PreloaderContext';
import { usePerformance } from '../context/PerformanceContext';
import { useDocumentHidden } from '../hooks/useDocumentHidden';

interface HeroObsidianCanvasProps {
  containerRef: RefObject<HTMLElement | null>;
  isInView: boolean;
}

function ObsidianSilkPlane({
  containerRef,
  isInView,
  isHidden,
  onFirstFrame,
}: {
  containerRef: RefObject<HTMLElement | null>;
  isInView: boolean;
  isHidden: boolean;
  onFirstFrame: () => void;
}) {
  const { invalidate, advance } = useThree();
  const pointerRef = useRef({ x: 0, y: 0 });
  const dampedPointerRef = useRef({ x: 0, y: 0 });
  const notifiedFirstFrameRef = useRef(false);
  const wasActiveRef = useRef(isInView && !isHidden);

  const { geometry, material, uMouse } = useMemo(() => {
    const geom = new PlaneGeometry(18, 11, 84, 54);
    const mouseUniform = uniform(new Vector2(0, 0));

    const silkHeight = (xy: Node<'vec2'>) => {
      const shifted = xy.add(mouseUniform.mul(vec2(0.28, 0.18)));
      const ridgeA = sin(shifted.x.mul(0.42).add(shifted.y.mul(0.55)).sub(time.mul(0.22))).mul(0.52);
      const ridgeB = cos(shifted.x.mul(0.28).sub(shifted.y.mul(0.48)).add(time.mul(0.16))).mul(0.44);
      const n1 = mx_noise_float(vec3(shifted.mul(0.22), time.mul(0.085))).mul(0.85);
      const n2 = mx_noise_float(vec3(shifted.mul(0.46).add(1.7), time.mul(-0.06))).mul(0.28);
      return ridgeA.add(ridgeB).add(n1).add(n2);
    };

    const h0 = silkHeight(positionLocal.xy);
    const eps = 0.06;
    const hX = silkHeight(positionLocal.xy.add(vec2(eps, 0)));
    const hY = silkHeight(positionLocal.xy.add(vec2(0, eps)));
    const displacedNormal = normalize(
      cross(vec3(eps, 0, hX.sub(h0)), vec3(0, eps, hY.sub(h0))),
    );

    const vViewNormal = varying(transformNormalToView(displacedNormal), 'vHeroViewNormal');
    const vWorldPos = varying(positionWorld, 'vHeroWorldPos');

    const mat = new MeshBasicNodeMaterial();
    mat.toneMapped = false;
    mat.positionNode = vec3(positionLocal.x, positionLocal.y, positionLocal.z.add(h0));

    mat.colorNode = Fn(() => {
      const N = normalize(vViewNormal);
      const V = positionViewDirection;

      const ndotv = clamp(dot(N, V), 0.0, 1.0);
      const fresnel = pow(float(1.0).sub(ndotv), 3.2);

      const obsidian = color('#050507').rgb;
      const liquidSilver = color('#E2E8F0').rgb;
      const emeraldTeal = color('#0D9488').rgb;
      const slateIndigo = color('#4338CA').rgb;

      const keyLight = normalize(
        vec3(mouseUniform.x.mul(0.45).add(0.45), mouseUniform.y.mul(0.3).add(0.82), 0.42),
      );
      const rimLight = normalize(vec3(mouseUniform.x.mul(0.25).sub(0.7), -0.35, 0.55));

      const hKey = normalize(keyLight.add(V));
      const hRim = normalize(rimLight.add(V));

      const specCrease = pow(clamp(dot(N, hKey), 0.0, 1.0), 26.0);
      const specBroad = pow(clamp(dot(N, hKey), 0.0, 1.0), 6.0);
      const specTeal = pow(clamp(dot(N, hRim), 0.0, 1.0), 11.0);

      const sheenWave = sin(time.mul(0.18).add(vWorldPos.y.mul(0.25))).mul(0.35);
      const sheenMix = smoothstep(-0.4, 0.65, N.x.add(sheenWave));
      const accentColor = mix(slateIndigo, emeraldTeal, sheenMix);

      const baseLit = obsidian
        .add(accentColor.mul(specBroad).mul(0.16))
        .add(mix(accentColor, liquidSilver, 0.65).mul(fresnel).mul(0.55))
        .add(liquidSilver.mul(specCrease).mul(0.48))
        .add(emeraldTeal.mul(specTeal).mul(0.22));

      const radialMask = smoothstep(9.5, 2.2, length(vWorldPos.xy.mul(vec2(0.65, 1.0))));
      return mix(obsidian, baseLit, radialMask);
    })();

    return { geometry: geom, material: mat, uMouse: mouseUniform };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      const w = el?.clientWidth || window.innerWidth;
      const h = el?.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      const nx = (e.clientX / w) * 2 - 1;
      const ny = -((e.clientY / h) * 2 - 1);
      pointerRef.current.x = MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [containerRef]);

  useEffect(() => {
    const isActive = isInView && !isHidden;
    const reentered = isActive && !wasActiveRef.current;
    wasActiveRef.current = isActive;
    if (!reentered) return;

    invalidate();
    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        advance(performance.now());
      } catch {
        // noop while renderer initializes
      }
      window.dispatchEvent(new CustomEvent('sujal:glass-invalidate'));
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [isInView, isHidden, invalidate, advance]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    dampedPointerRef.current.x = MathUtils.damp(
      dampedPointerRef.current.x,
      pointerRef.current.x,
      3.5,
      dt,
    );
    dampedPointerRef.current.y = MathUtils.damp(
      dampedPointerRef.current.y,
      pointerRef.current.y,
      3.5,
      dt,
    );
    uMouse.value.set(dampedPointerRef.current.x, dampedPointerRef.current.y);

    if (!notifiedFirstFrameRef.current) {
      notifiedFirstFrameRef.current = true;
      requestAnimationFrame(onFirstFrame);
    }
  });

  return <mesh position={[0, 0, -0.5]} rotation={[-0.24, 0, 0]} geometry={geometry} material={material} />;
}

export default function HeroObsidianCanvas({ containerRef, isInView }: HeroObsidianCanvasProps) {
  const { markHeroReady } = usePreloader();
  const { tier } = usePerformance();
  const isHidden = useDocumentHidden();
  const [hasFirstFrame, setHasFirstFrame] = useState(false);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ease-out ${
        hasFirstFrame ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <Canvas
        frameloop={isInView && !isHidden ? 'always' : 'never'}
        dpr={tier === 'medium' ? 1 : [1, 1.5]}
        gl={(props) => createWebGPURenderer(props, { preserveDrawingBuffer: true })}
        camera={{ position: [0, 0, 5.5], fov: 42 }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <ObsidianSilkPlane
          containerRef={containerRef}
          isInView={isInView}
          isHidden={isHidden}
          onFirstFrame={() => {
            setHasFirstFrame(true);
            markHeroReady();
          }}
        />
      </Canvas>
    </div>
  );
}
