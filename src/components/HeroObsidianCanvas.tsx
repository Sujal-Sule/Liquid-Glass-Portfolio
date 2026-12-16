import { useEffect, useRef, useState, type RefObject } from 'react';
import { hasHardwareWebGL } from '../lib/gpuProfile';
import { usePreloader } from '../context/PreloaderContext';
import { usePerformance } from '../context/PerformanceContext';
import { useDocumentHidden } from '../hooks/useDocumentHidden';

interface HeroObsidianCanvasProps {
  containerRef: RefObject<HTMLElement | null>;
  isInView: boolean;
}

const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0)) +
    i.y + vec4(0.0, i1.y, i2.y, 1.0)) +
    i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float silkHeight(vec2 xy) {
  vec2 shifted = xy + uMouse * vec2(0.28, 0.18);
  float ridgeA = sin(shifted.x * 0.42 + shifted.y * 0.55 - uTime * 0.22) * 0.52;
  float ridgeB = cos(shifted.x * 0.28 - shifted.y * 0.48 + uTime * 0.16) * 0.44;
  float n1 = snoise(vec3(shifted * 0.22, uTime * 0.085)) * 0.85;
  float n2 = snoise(vec3(shifted * 0.46 + 1.7, -uTime * 0.06)) * 0.28;
  return ridgeA + ridgeB + n1 + n2;
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 centered = (vUv - 0.5) * vec2(aspect * 5.2, 5.2);
  vec2 xy = vec2(centered.x, centered.y * 1.04);

  float h0 = silkHeight(xy);
  float eps = 0.06;
  float hX = silkHeight(xy + vec2(eps, 0.0));
  float hY = silkHeight(xy + vec2(0.0, eps));
  vec3 localN = normalize(cross(vec3(eps, 0.0, hX - h0), vec3(0.0, eps, hY - h0)));

  float ct = cos(-0.24);
  float st = sin(-0.24);
  vec3 N = normalize(vec3(
    localN.x,
    localN.y * ct - localN.z * st,
    localN.y * st + localN.z * ct
  ));

  vec3 worldPos = vec3(xy, h0 * 0.35 - 0.5);
  vec3 V = normalize(vec3(0.0, 0.0, 5.5) - worldPos);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 3.2);

  vec3 obsidian = vec3(0.0196, 0.0196, 0.0275);
  vec3 liquidSilver = vec3(0.886, 0.910, 0.941);
  vec3 emeraldTeal = vec3(0.051, 0.580, 0.533);
  vec3 slateIndigo = vec3(0.263, 0.220, 0.792);

  vec3 keyLight = normalize(vec3(uMouse.x * 0.45 + 0.45, uMouse.y * 0.3 + 0.82, 0.42));
  vec3 rimLight = normalize(vec3(uMouse.x * 0.25 - 0.7, -0.35, 0.55));
  vec3 hKey = normalize(keyLight + V);
  vec3 hRim = normalize(rimLight + V);

  float specCrease = pow(clamp(dot(N, hKey), 0.0, 1.0), 26.0);
  float specBroad = pow(clamp(dot(N, hKey), 0.0, 1.0), 6.0);
  float specTeal = pow(clamp(dot(N, hRim), 0.0, 1.0), 11.0);

  float sheenWave = sin(uTime * 0.18 + worldPos.y * 0.25) * 0.35;
  float sheenMix = smoothstep(-0.4, 0.65, N.x + sheenWave);
  vec3 accentColor = mix(slateIndigo, emeraldTeal, sheenMix);

  vec3 baseLit = obsidian
    + accentColor * specBroad * 0.16
    + mix(accentColor, liquidSilver, 0.65) * fresnel * 0.55
    + liquidSilver * specCrease * 0.48
    + emeraldTeal * specTeal * 0.22;

  float radialMask = smoothstep(5.4, 1.15, length(worldPos.xy * vec2(0.65, 1.0)));
  vec3 finalColor = mix(obsidian, baseLit, radialMask);

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export default function HeroObsidianCanvas({ containerRef, isInView }: HeroObsidianCanvasProps) {
  const { markHeroReady } = usePreloader();
  const { maxDpr, ambientFpsCap, preferWebGL2 } = usePerformance();
  const isHidden = useDocumentHidden();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerDampedRef = useRef({ x: 0, y: 0 });
  const [hasFirstFrame, setHasFirstFrame] = useState(false);

  const isInViewRef = useRef(isInView);
  const isHiddenRef = useRef(isHidden);
  const maxDprRef = useRef(maxDpr);
  const fpsCapRef = useRef(ambientFpsCap);
  const renderOnceRef = useRef<(() => void) | null>(null);

  isInViewRef.current = isInView;
  isHiddenRef.current = isHidden;
  maxDprRef.current = maxDpr;
  fpsCapRef.current = ambientFpsCap;

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      const w = el?.clientWidth || window.innerWidth;
      const h = el?.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      const nx = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, -((e.clientY / h) * 2 - 1)));
      pointerTargetRef.current.x = nx;
      pointerTargetRef.current.y = ny;
    };

    const handlePointerLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [containerRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasHardwareWebGL()) {
      markHeroReady();
      return;
    }

    const attrs: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      failIfMajorPerformanceCaveat: true,
      powerPreference: preferWebGL2 ? 'low-power' : 'high-performance',
    };

    const gl =
      (canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | WebGLRenderingContext | null) ||
      (canvas.getContext('webgl', attrs) as WebGLRenderingContext | null);

    if (!gl) {
      markHeroReady();
      return;
    }

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      markHeroReady();
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      markHeroReady();
      return;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'uRes');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uTime = gl.getUniformLocation(program, 'uTime');

    let cssWidth = 1;
    let cssHeight = 1;

    const syncCanvasSize = () => {
      const target = containerRef.current ?? canvas;
      const w = Math.max(1, Math.round(target.clientWidth || window.innerWidth));
      const h = Math.max(1, Math.round(target.clientHeight || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, maxDprRef.current);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      cssWidth = w;
      cssHeight = h;
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
    };

    syncCanvasSize();

    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        syncCanvasSize();
      }, 90);
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.dispatchEvent(new CustomEvent('sujal:renderer-backend', { detail: 'WEBGL2' }));

    let disposed = false;
    let rafId: number | null = null;
    let firstFrameSent = false;
    let lastRenderNow = 0;
    let simSeconds = 0;
    let prevClock = performance.now();

    const drawFrame = (now: number, force = false) => {
      if (disposed || gl.isContextLost()) return;

      const cap = fpsCapRef.current;
      if (!force && cap && lastRenderNow > 0) {
        const minInterval = 1000 / cap;
        if (now - lastRenderNow < minInterval - 1) {
          return;
        }
      }

      const dt = Math.min(Math.max((now - prevClock) / 1000, 0), 0.05);
      prevClock = now;
      lastRenderNow = now;
      simSeconds += dt;

      const dampFactor = 1 - Math.exp(-3.5 * dt);
      pointerDampedRef.current.x +=
        (pointerTargetRef.current.x - pointerDampedRef.current.x) * dampFactor;
      pointerDampedRef.current.y +=
        (pointerTargetRef.current.y - pointerDampedRef.current.y) * dampFactor;

      syncCanvasSize();
      gl.useProgram(program);
      if (uRes) gl.uniform2f(uRes, cssWidth, cssHeight);
      if (uMouse) {
        gl.uniform2f(uMouse, pointerDampedRef.current.x, pointerDampedRef.current.y);
      }
      if (uTime) gl.uniform1f(uTime, simSeconds);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!firstFrameSent) {
        firstFrameSent = true;
        setHasFirstFrame(true);
        markHeroReady();
      }
    };

    renderOnceRef.current = () => {
      prevClock = performance.now();
      drawFrame(prevClock, true);
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (isInViewRef.current && !isHiddenRef.current) {
        drawFrame(now, false);
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    drawFrame(performance.now(), true);
    if (isInViewRef.current && !isHiddenRef.current) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      window.removeEventListener('resize', onResize);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [containerRef, markHeroReady, preferWebGL2]);

  useEffect(() => {
    if (isInView && !isHidden) {
      renderOnceRef.current?.();
      window.dispatchEvent(new CustomEvent('sujal:glass-invalidate'));
    }
  }, [isInView, isHidden, maxDpr]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 will-change-transform ${
        hasFirstFrame ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
      />
    </div>
  );
}
