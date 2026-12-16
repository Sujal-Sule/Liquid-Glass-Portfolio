import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import {
  MathUtils,
  Mesh,
  MeshBasicNodeMaterial,
  type Node,
  TorusKnotGeometry,
  Vector2,
} from 'three/webgpu';
import {
  Fn,
  abs,
  clamp,
  color,
  cos,
  cross,
  dot,
  exp,
  float,
  length,
  max,
  mix,
  mx_noise_float,
  normalLocal,
  normalize,
  positionLocal,
  positionViewDirection,
  positionWorld,
  pow,
  reflect,
  select,
  sin,
  smoothstep,
  transformNormalToView,
  varying,
  uniform,
  vec2,
  vec3,
} from 'three/tsl';
import type Lenis from 'lenis';
import { Canvas, useFrame } from '@react-three/fiber';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { usePerformance } from '../context/PerformanceContext';
import { useDocumentHidden } from '../hooks/useDocumentHidden';
import { createWebGPURenderer } from '../lib/createWebGPURenderer';

interface ContactLiquidOrbProps {
  containerRef: RefObject<HTMLElement | null>;
  isInView: boolean;
}

function LiquidRibbonMesh({
  containerRef,
  lenisRef,
  tubularSegments,
  radialSegments,
  onFirstFrame,
}: {
  containerRef: RefObject<HTMLElement | null>;
  lenisRef: MutableRefObject<Lenis | null>;
  tubularSegments: number;
  radialSegments: number;
  onFirstFrame: () => void;
}) {
  const meshRef = useRef<Mesh>(null);

  const pointerRef = useRef({ x: 0, y: 0 });
  const dampedPointerRef = useRef({ x: 0, y: 0 });
  const impulseRef = useRef(0);
  const pulseRef = useRef(0);
  const timeRef = useRef(0);
  const spinRef = useRef(0);
  const velRef = useRef(0);
  const warmFramesRef = useRef(0);

  const { geometry, material, uTime, uPulse, uMouse } = useMemo(() => {
    const geom = new TorusKnotGeometry(2.2, 0.55, tubularSegments, radialSegments);
    const timeUniform = uniform(0);
    const pulseUniform = uniform(0);
    const mouseUniform = uniform(new Vector2(0, 0));

    const displaceVertex = (pos: Node<'vec3'>) => {
      const n1 = mx_noise_float(
        pos.mul(0.45).add(vec3(timeUniform.mul(0.16), timeUniform.mul(0.11), timeUniform.mul(-0.14))),
      );
      const n2 = mx_noise_float(
        pos.mul(0.85).sub(vec3(timeUniform.mul(0.11), timeUniform.mul(-0.15), timeUniform.mul(0.1))),
      ).mul(0.35);

      const dist = length(pos.xy.sub(mouseUniform.mul(vec2(2.8, 1.8))));
      const ripple = sin(dist.mul(2.2).sub(timeUniform.mul(3.0)))
        .mul(exp(dist.mul(-0.52)))
        .mul(pulseUniform.mul(0.11).add(0.045));

      const disp = n1.add(n2).mul(pulseUniform.mul(0.12).add(0.14)).add(ripple);
      return pos.add(normalLocal.mul(disp));
    };

    const displaced = displaceVertex(positionLocal);
    const ortho = select(
      abs(normalLocal.y).lessThan(0.99),
      vec3(0.0, 1.0, 0.0),
      vec3(1.0, 0.0, 0.0),
    );
    const tangent = normalize(cross(ortho, normalLocal));
    const bitangent = normalize(cross(normalLocal, tangent));
    const eps = 0.035;
    const pT = displaceVertex(positionLocal.add(tangent.mul(eps)));
    const pB = displaceVertex(positionLocal.add(bitangent.mul(eps)));
    const rawN = normalize(cross(pT.sub(displaced), pB.sub(displaced)));
    const perturbedN = select(dot(rawN, normalLocal).lessThan(0.0), rawN.negate(), rawN);

    const vViewNormal = varying(transformNormalToView(perturbedN), 'vContactViewNormal');
    const vWorldPos = varying(positionWorld, 'vContactWorldPos');

    const mat = new MeshBasicNodeMaterial();
    mat.transparent = true;
    mat.depthWrite = false;
    mat.toneMapped = false;
    mat.positionNode = displaced;

    mat.colorNode = Fn(() => {
      const N = normalize(vViewNormal);
      const V = positionViewDirection;

      const ndotv = clamp(dot(N, V), 0.0, 1.0);
      const fresnel = pow(float(1.0).sub(ndotv), 3.0);
      const coreGlow = pow(float(1.0).sub(ndotv), 1.7).mul(0.24);

      const flowA = sin(N.x.mul(2.0).add(N.y.mul(1.4)).add(timeUniform.mul(0.32)))
        .mul(0.5)
        .add(0.5);
      const flowB = cos(N.y.mul(1.9).sub(N.z.mul(1.7)).sub(timeUniform.mul(0.26)))
        .mul(0.5)
        .add(0.5);

      const obsidianCore = color('#040507').rgb;
      const liquidSilver = color('#E2E8F0').rgb;
      const emeraldTeal = color('#0D9488').rgb;
      const violetIndigo = color('#4338CA').rgb;

      const causticTint = mix(violetIndigo, emeraldTeal, smoothstep(0.12, 0.88, flowA));
      const rimHighlight = mix(causticTint, liquidSilver, smoothstep(0.22, 0.92, flowB));

      const lightDirA = normalize(
        vec3(mouseUniform.x.mul(0.3).add(0.35), mouseUniform.y.mul(0.2).add(0.85), 0.45),
      );
      const lightDirB = normalize(vec3(-0.65, -0.35, 0.65));

      const specSilver = pow(clamp(dot(reflect(V.negate(), N), lightDirA), 0.0, 1.0), 16.0);
      const specTeal = pow(clamp(dot(reflect(V.negate(), N), lightDirB), 0.0, 1.0), 9.0);

      return obsidianCore
        .add(causticTint.mul(coreGlow).mul(0.45))
        .add(rimHighlight.mul(fresnel).mul(pulseUniform.mul(0.35).add(0.95)))
        .add(liquidSilver.mul(specSilver).mul(pulseUniform.mul(0.25).add(0.65)))
        .add(emeraldTeal.mul(specTeal).mul(0.28));
    })();

    mat.opacityNode = Fn(() => {
      const N = normalize(vViewNormal);
      const V = positionViewDirection;
      const ndotv = clamp(dot(N, V), 0.0, 1.0);
      const fresnel = pow(float(1.0).sub(ndotv), 3.0);
      const edgeFade = smoothstep(5.0, 2.6, length(vWorldPos.xy));
      return clamp(fresnel.mul(0.12).add(0.88).mul(edgeFade), 0.0, 1.0);
    })();

    return {
      geometry: geom,
      material: mat,
      uTime: timeUniform,
      uPulse: pulseUniform,
      uMouse: mouseUniform,
    };
  }, [tubularSegments, radialSegments]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.x = MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    const triggerImpulse = () => {
      impulseRef.current = 1;
    };

    el.addEventListener('pointermove', handlePointerMove, { passive: true });
    el.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    el.addEventListener('pointerdown', triggerImpulse, { passive: true });
    el.addEventListener('focusin', triggerImpulse, { passive: true });

    return () => {
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerleave', handlePointerLeave);
      el.removeEventListener('pointerdown', triggerImpulse);
      el.removeEventListener('focusin', triggerImpulse);
    };
  }, [containerRef]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dt = Math.min(delta, 0.05);

    impulseRef.current = MathUtils.damp(impulseRef.current, 0, 2.8, dt);
    pulseRef.current = MathUtils.damp(pulseRef.current, impulseRef.current, 9, dt);
    const pulse = pulseRef.current;

    const rawVel = lenisRef.current?.velocity ?? 0;
    const targetVel = MathUtils.clamp(rawVel * 0.015, -1.6, 1.6);
    velRef.current = MathUtils.damp(velRef.current, targetVel, 5, dt);
    const vel = velRef.current;

    dampedPointerRef.current.x = MathUtils.damp(
      dampedPointerRef.current.x,
      pointerRef.current.x,
      4.5,
      dt,
    );
    dampedPointerRef.current.y = MathUtils.damp(
      dampedPointerRef.current.y,
      pointerRef.current.y,
      4.5,
      dt,
    );

    timeRef.current += dt * (1 + pulse * 1.4 + Math.abs(vel) * 0.55);
    spinRef.current += dt * (0.09 + vel * 0.32 + pulse * 0.22);

    uTime.value = timeRef.current;
    uPulse.value = pulse;
    uMouse.value.set(dampedPointerRef.current.x, dampedPointerRef.current.y);

    const targetRotX = 0.22 - dampedPointerRef.current.y * 0.22;
    const targetRotY = spinRef.current + dampedPointerRef.current.x * 0.34;
    const targetPosX = dampedPointerRef.current.x * 0.22;
    const targetPosY =
      -0.18 + Math.sin(timeRef.current * 0.45) * 0.08 + dampedPointerRef.current.y * 0.14;

    mesh.rotation.x = MathUtils.damp(mesh.rotation.x, targetRotX, 4.2, dt);
    mesh.rotation.y = MathUtils.damp(mesh.rotation.y, targetRotY, 4.2, dt);
    mesh.position.x = MathUtils.damp(mesh.position.x, targetPosX, 4.2, dt);
    mesh.position.y = MathUtils.damp(mesh.position.y, targetPosY, 4.2, dt);

    if (warmFramesRef.current < 2) {
      warmFramesRef.current += 1;
      if (warmFramesRef.current === 2) {
        onFirstFrame();
      }
    }
  });

  return (
    <mesh
      ref={(node) => {
        meshRef.current = node as unknown as Mesh | null;
      }}
      position={[0, -0.18, 0]}
      scale={0.74}
      geometry={geometry}
      material={material}
    />
  );
}

export default function ContactLiquidOrb({ containerRef, isInView }: ContactLiquidOrbProps) {
  const { lenis } = useSmoothScroll();
  const { tier, maxDpr } = usePerformance();
  const isHidden = useDocumentHidden();
  const lenisRef = useRef<Lenis | null>(lenis);
  lenisRef.current = lenis;
  const [hasPaintedFirstFrame, setHasPaintedFirstFrame] = useState(false);

  const [tubularSegments, radialSegments] = tier === 'medium' ? [128, 34] : [176, 46];
  const dprValue: number | [number, number] = maxDpr <= 1 ? 1 : [1, maxDpr];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ease-out ${
        hasPaintedFirstFrame ? 'opacity-100' : 'opacity-0'
      }`}
      style={{
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 18%, black 88%, transparent 100%)',
        maskImage:
          'linear-gradient(to bottom, transparent 0%, black 18%, black 88%, transparent 100%)',
      }}
    >
      <Canvas
        frameloop={(isInView || !hasPaintedFirstFrame) && !isHidden ? 'always' : 'never'}
        dpr={dprValue}
        gl={createWebGPURenderer}
        onCreated={({ gl }) => {
          const dom = (gl as unknown as { domElement?: HTMLCanvasElement }).domElement;
          dom?.addEventListener('webglcontextlost', (ev) => ev.preventDefault(), false);
        }}
        camera={{ position: [0, 0, 7.4], fov: 45 }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <LiquidRibbonMesh
          containerRef={containerRef}
          lenisRef={lenisRef}
          tubularSegments={tubularSegments}
          radialSegments={radialSegments}
          onFirstFrame={() => setHasPaintedFirstFrame(true)}
        />
      </Canvas>
    </div>
  );
}
