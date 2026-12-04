export type BlogCategory = 'Graphics & Shaders' | 'AI Systems' | 'Frontend Architecture';

export interface BlogCodeBlock {
  lang: string;
  filename: string;
  snippet: string;
}

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  code?: BlogCodeBlock;
  callout?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  summary: string;
  publishedAt: string;
  updatedAt: string;
  readTime: string;
  category: BlogCategory;
  tags: string[];
  relatedProjectSlug?: string;
  interactiveCta?: { eyebrow: string; title: string; label: string; href: string };
  internalLinks: Array<{ label: string; href: string }>;
  sections: BlogSection[];
}

export const blogPosts: BlogPost[] = [
  {
    slug: 'optical-liquid-glass-svg-fedisplacementmap-react',
    title: 'Optical Liquid Glass in React: True Edge Refraction with SVG feDisplacementMap',
    seoTitle: 'Optical Liquid Glass in React via SVG feDisplacementMap',
    description:
      'Build Apple-style optical Liquid Glass in React using SDF bevel displacement maps, SVG feDisplacementMap RGB refraction, and plus-lighter specular rims.',
    summary:
      'Generating SDF bevel displacement textures on HTML5 Canvas, driving chromatic SVG refraction, and layering crisp plus-lighter rims.',
    publishedAt: '2026-12-05T09:00:00+05:30',
    updatedAt: '2026-12-05T09:00:00+05:30',
    readTime: '7 min read',
    category: 'Graphics & Shaders',
    tags: ['React', 'SVG Filters', 'feDisplacementMap', 'Glassmorphism', 'CSS Blend Modes'],
    relatedProjectSlug: 'echobook',
    interactiveCta: {
      eyebrow: 'INTERACTIVE PLAYGROUND',
      title: 'Tune Bevel Width, Refraction Scale & Specular Rims Live',
      label: 'Try it live in the Liquid Glass CSS & SVG Generator →',
      href: '/tools/liquid-glass-generator',
    },
    internalLinks: [
      { label: 'Liquid Glass CSS & SVG Generator', href: '/tools/liquid-glass-generator' },
      { label: 'Explore Editorial Portfolio', href: '/' },
      { label: 'Launch SujalOS Spatial Deck', href: '/sujalOS-spatial-command-deck' },
    ],
    sections: [
      {
        id: 'why-blur-alone-fails',
        heading: 'Why Backdrop Blur Alone Never Reads as Real Glass',
        paragraphs: [
          'Standard CSS glassmorphism relies almost entirely on backdrop-filter: blur(16px) paired with a translucent white fill and a flat 1px border. While that formula softens background noise, human vision does not interpret uniform Gaussian blur as solid glass. A physical glass lens bends light non-uniformly near its curved perimeter while leaving its optical center comparatively sharp and legible.',
          'When you move typography, thin hairline rules, or bright highlights behind a real piece of molded glass, straight lines visibly warp along the beveled meniscus. Near the rim, red, green, and blue wavelengths refract at slightly different angles, producing faint chromatic dispersion. Replicating that optical behavior directly in the DOM without wrapping every button in a WebGL canvas requires combining Signed Distance Field (SDF) normal maps generated once on an offscreen HTML5 Canvas with SVG feDisplacementMap primitives.',
          'You can see this optical system running across every pill, navigation bar, and telemetry drawer in the live studio portfolio on the homepage and inside the interactive SujalOS command deck. Rather than blurring pixels indiscriminately across the entire surface, the center of each glass surface preserves near-zero blur so small monospace badges and serif headlines remain razor sharp.',
        ],
        callout:
          'Optical rule of thumb: keep the interior center of Liquid Glass under 1–2px blur so type contrast stays crisp, and concentrate bending curvature within the outer 15% bevel rim.',
      },
      {
        id: 'sdf-meniscus-displacement-map',
        heading: 'Encoding a Smooth Rounded-Box SDF Normal Map on Canvas',
        paragraphs: [
          'SVG feDisplacementMap shifts source pixels horizontally and vertically according to two selected color channels—commonly Red (R) for the X displacement axis and Green (G) for the Y displacement axis. Neutral gray (128, 128) leaves pixels untouched, values below 128 push pixels toward negative coordinates, and values above 128 pull pixels toward positive coordinates.',
          'Generating that map analytically with a 2D rounded-box Signed Distance Field avoids exporting bulky raster PNG assets for every pill ratio and keeps refraction resolution-independent through objectBoundingBox coordinates. For each pixel in a 256×256 offscreen canvas, compute the signed distance sd from the rounded perimeter. Inside the flat optical center where sd <= -rimWidth, output pure neutral (128, 128). Across the meniscus rim where -rimWidth < sd <= 1, compute the normalized outward normal vector (nx, ny) and weight its slope with a squared sine curve.',
          'Squaring the sine eased profile (curve = slope * slope) eliminates harsh step discontinuities where the curved bevel meets the flat optical center. Without that C1 slope continuity, refracted hairline borders behind the glass show a visible kink just inside the border.',
        ],
        code: {
          lang: 'ts',
          filename: 'src/components/LiquidGlassFilter.tsx',
          snippet: `export function createSdfBevelMapUrl(size = 256): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const half = size / 2;
  const radius = size * 0.22;
  const rimWidth = size * 0.15;
  const innerHalf = half - radius;

  for (let y = 0; y < size; y++) {
    const py = y + 0.5 - half;
    const sy = py >= 0 ? 1 : -1;
    const qy = Math.abs(py) - innerHalf;

    for (let x = 0; x < size; x++) {
      const px = x + 0.5 - half;
      const sx = px >= 0 ? 1 : -1;
      const qx = Math.abs(px) - innerHalf;

      const outX = Math.max(qx, 0);
      const outY = Math.max(qy, 0);
      const outLen = Math.hypot(outX, outY);
      const sd = outLen + Math.min(Math.max(qx, qy), 0) - radius;

      let r = 128;
      let g = 128;

      if (sd > -rimWidth && sd <= 1) {
        const u = Math.max(0, Math.min(1, (sd + rimWidth) / rimWidth));
        const slope = Math.sin(u * Math.PI * 0.5);
        const curve = slope * slope;
        const nx = outLen > 1e-4 ? sx * (outX / outLen) : qx > qy ? sx : 0;
        const ny = outLen > 1e-4 ? sy * (outY / outLen) : qy >= qx ? sy : 0;

        r = Math.round(128 + nx * curve * 127);
        g = Math.round(128 + ny * curve * 127);
      }

      const idx = (y * size + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}`,
        },
      },
      {
        id: 'chromatic-fe-displacement',
        heading: 'Chromatic Dispersion via Per-Channel feDisplacementMap',
        paragraphs: [
          'Once the displacement map data URL is mounted inside a hidden global SVG definition via feImage, a single feDisplacementMap creates clean edge bending. Pushing realism one step further comes from subtle chromatic aberration: splitting SourceGraphic through three parallel displacement nodes with slightly staggered scale factors for Red, Green, and Blue.',
          'Using feColorMatrix matrices tuned to isolate R, G, and B respectively, each displaced channel is isolated cleanly and recombined with feBlend mode="screen" or CSS additive blending. Keeping the delta small—for example scales [0.024, 0.021, 0.018] in objectBoundingBox units—produces an authentic subtle prismatic catchlight strictly along high-contrast edges without muddying text.',
          'Always specify colorInterpolationFilters="sRGB" explicitly on the SVG filter element. By default, SVG filters operate in linearRGB, which alters mid-gray channel encodings around 128 and shifts neutral pixels unevenly away from zero displacement.',
        ],
        code: {
          lang: 'tsx',
          filename: 'src/components/LiquidGlassFilter.tsx',
          snippet: `<filter
  id="liquid-glass-refract"
  x="0%"
  y="0%"
  width="100%"
  height="100%"
  filterUnits="objectBoundingBox"
  primitiveUnits="objectBoundingBox"
  colorInterpolationFilters="sRGB"
>
  <feImage href={bevelMapUrl} result="dispMap" preserveAspectRatio="none" />
  <feDisplacementMap
    in="SourceGraphic"
    in2="dispMap"
    scale="0.024"
    xChannelSelector="R"
    yChannelSelector="G"
    result="dispR"
  />
  <feColorMatrix
    in="dispR"
    type="matrix"
    values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
    result="redChannel"
  />
</filter>`,
        },
      },
      {
        id: 'specular-rim-and-browser-limits',
        heading: 'Specular Rim Lighting and Chromium Composite Pitfalls',
        paragraphs: [
          'Refracting background pixels handles half of the illusion; specular surface reflection completes it. In CSS, pair the subtle backdrop-filter with a razor-thin diagonal gradient border mask and a directional top-left catchlight layer using mix-blend-mode: plus-lighter. Because plus-lighter adds pixel luminance directly onto underlying obsidian colors without flattening darks into chalky gray, silver highlights shimmer naturally as the cursor tilts.',
          'There are three production pitfalls to guard against when deploying SVG backdrop filters in React 19. First, Firefox and WebKit treat CSS backdrop-filter: url(#filter) inconsistently on elements animated with 3D transforms; apply the SVG refraction URL defensively via Chromium capability checks and degrade cleanly to pure specular blur gradients on unsupported engines.',
          'Second, never stack multiple heavy SVG feDisplacementMap filters inside horizontal GSAP ScrollTrigger scrub containers, or compositor upload overhead will drop frames on integrated GPUs. In my portfolio, passive container cards disable heavy displacement while interactive navbar pills, top-right HUD controls, and small buttons showcase full optical refraction—connected to the adaptive FPS tiering system. Check the homepage implementation or jump into SujalOS to test optical pills over live WebGPU waves.',
          'Third, pay careful attention to border-radius mismatch when applying SVG filters over pill and squircle geometries. Because our 256×256 displacement map uses a fixed corner fraction inside objectBoundingBox coordinates, wide banners (where aspect ratio exceeds 4:1) stretch corner bevels horizontally unless you ship separate square, rounded-rectangle, and capsule displacement shapes or constrain SVG distortion filters to compact pills and circular buttons.',
        ],
      },
    ],
  },
  {
    slug: 'threejs-webgpu-tsl-shaders-webgl2-fallback',
    title: 'Three.js WebGPU & TSL Shaders in Production with Automatic WebGL 2 Fallback',
    seoTitle: 'Three.js WebGPU & TSL Shaders With WebGL 2 Fallback',
    description:
      'Deploy Three.js WebGPU and TSL node shaders in production with automatic WebGL 2 fallback, FPS adaptive tiering, and curved SDF borders on scroll planes.',
    summary:
      'Dual-backend WebGPURenderer initialization, writing node shaders in Three.js Shading Language, and GPU tier shedding.',
    publishedAt: '2026-12-05T10:00:00+05:30',
    updatedAt: '2026-12-05T10:00:00+05:30',
    readTime: '8 min read',
    category: 'Graphics & Shaders',
    tags: ['Three.js', 'WebGPU', 'TSL', 'WebGL 2', 'React Three Fiber', 'Shaders'],
    relatedProjectSlug: 'skillswap',
    internalLinks: [
      { label: 'Inspect SkillSwap Case Study', href: '/projects/skillswap' },
      { label: 'Explore SujalOS Command Deck', href: '/sujalOS-spatial-command-deck' },
    ],
    sections: [
      {
        id: 'why-tsl-over-raw-wgsl',
        heading: 'One Node Graph Across WebGPU and WebGL 2 Backends',
        paragraphs: [
          'WebGPU unlocks modern compute pipelines, clean resource binding, and lower driver CPU overhead inside supported Chromium and Safari builds, but real production traffic still includes browsers, virtual machines, and corporate devices locked to WebGL 2. Maintaining parallel GLSL and WGSL shader strings for every visual effect quickly becomes brittle and twice as expensive to test.',
          'Three.js Shading Language (TSL) solves this cleanly by expressing vertex displacement and fragment shading as a typed TypeScript AST imported from three/tsl. Pair TSL materials with WebGPURenderer from three/webgpu, and Three.js compiles the exact same node graph into WGSL when navigator.gpu initializes cleanly, or automatically compiles down to GLSL ES 3.0 on the internal WebGLBackend fallback.',
          'Inside @react-three/fiber, integrating WebGPURenderer requires supplying an async gl factory prop to Canvas that calls await renderer.init() before returning the renderer instance, because WebGPU adapter negotiation is inherently asynchronous.',
        ],
        code: {
          lang: 'ts',
          filename: 'src/lib/createWebGPURenderer.ts',
          snippet: `import * as THREE from 'three/webgpu';
import type { Renderer } from '@react-three/fiber';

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
  const activeBackend = backend?.isWebGPUBackend ? 'WEBGPU' : 'WEBGL2';
  window.dispatchEvent(new CustomEvent('sujal:renderer-backend', { detail: activeBackend }));

  return renderer as unknown as Renderer;
}`,
        },
      },
      {
        id: 'scroll-velocity-curved-planes',
        heading: 'Bending Scroll-Synced Image Planes Without DOM Flicker',
        paragraphs: [
          'DOM-synced shader overlays let project thumbnails warp gracefully with horizontal scroll velocity while keeping accessible HTML text and Flip transition geometry untouched. Each visible project thumbnail slot measures getBoundingClientRect() in a synchronized loop and projects its normalized plane center, width, and height into an orthographic shader overlay.',
          'Rather than duplicating the same rounded-corner clip calculation blindly, extracting a shared TSL helper function for the rounded-box SDF (computeRoundedBoxSdf) allows both opacityNode and colorNode to share exact antialiasing boundaries in pixel space. When positionNode offsets each mesh vertex along Z by a scroll-velocity sine bend (bendX) plus pointer hover ripples, an inner 1.5px diagonal specular rim evaluated inside colorNode bends physically with the warped geometry.',
          'That detail matters visually: keeping a static square CSS glass border over a curving WebGL mesh creates obvious separation during fast scrolls. Pushing the 135-degree Liquid Glass catchlight directly into the fragment shader eliminates any decoupling between plane and border.',
        ],
        code: {
          lang: 'ts',
          filename: 'src/components/ProjectsWebGLOverlay.tsx',
          snippet: `const computeRoundedBoxSdf = () => {
  const pixelPos = uv().sub(0.5).mul(uPlaneSize);
  const halfSize = max(uPlaneSize.mul(0.5).sub(uRadius), vec2(0.0, 0.0));
  const dVec = abs(pixelPos).sub(halfSize);
  return length(max(dVec, vec2(0.0, 0.0)))
    .add(min(max(dVec.x, dVec.y), 0.0))
    .sub(uRadius);
};

material.colorNode = Fn(() => {
  const sdf = computeRoundedBoxSdf();
  const innerRim = smoothstep(-2.4, -1.1, sdf).mul(
    float(1.0).sub(smoothstep(-0.35, 0.5, sdf)),
  );
  const diagTopLeft = float(1.0).sub(uv().x).add(uv().y).mul(0.5);
  const rimIntensity = float(0.14)
    .add(diagTopLeft.mul(diagTopLeft).mul(0.46))
    .mul(mix(float(1.0), float(1.45), uHover));

  return baseColor.add(vec3(0.92, 0.96, 1.0).mul(innerRim).mul(rimIntensity));
})();`,
        },
      },
      {
        id: 'adaptive-performance-tiering',
        heading: 'Adaptive FPS Tiering & Graceful Low-Tier Shedding',
        paragraphs: [
          'Running WebGPU silk shaders, 3D orbital refraction spheres, and curved project planes simultaneously feels effortless on Apple Silicon or discrete GPUs, yet thermal throttling or software rasterizers can push frame times past 24ms. Instead of choosing between a flashy site that stutters or a downgraded design for everyone, combine static device heuristics with a real-time PerformanceObserver / requestAnimationFrame frame-time guard.',
          'Always evaluate hardware heuristics strictly inside useEffect on the client—never during SSR—so hydration markup matches identically. Start on high when hardwareConcurrency and WebGPU/WebGL capabilities look solid, step down to medium (capping DPR at 1.0–1.25 and simplifying post passes) if rolling frame averages dip, and gracefully unmount heavy GPU canvases on low tier while revealing crisp CSS obsidian radial gradients and clean DOM images.',
          'You can test this directly inside the Command Palette (Cycle Graphics Quality) or compare the architectural case study of SkillSwap and the live SujalOS spatial deck, both of which reuse lazy React.Suspense boundaries wrapped in React ErrorBoundaries so WebGL failures never crash page navigation.',
        ],
        callout:
          'Keep your React tree safe: always pair lazy Three.js imports with an ErrorBoundary and clean IntersectionObserver visibility gating so off-screen canvases stop ticking.',
      },
      {
        id: 'dpr-calibration-and-memory-hygiene',
        heading: 'DPR Clamping, Pointer Normalized Coordinates, and GPU Cleanup',
        paragraphs: [
          'Retina laptops running Windows fractional scaling or macOS 3x displays easily push window.devicePixelRatio above 2.5. Rendering full-screen procedural TSL silk shaders or multi-pass refraction orbs at 3x hardware resolution multiplies fragment shader invocations by nine compared to 1x—saturating memory bandwidth before users even start scrolling.',
          'Cap pixel ratio strictly at Math.min(window.devicePixelRatio, 1.5) for WebGPU high tier and 1.0 on medium tier, while normalizing pointer hover uniforms using container bounding rectangles cached on pointerenter rather than querying getBoundingClientRect inside every animation tick.Eliminating forced layout recalculation inside requestAnimationFrame keeps JavaScript frame overhead under 0.4ms on modern laptops.',
          'Equally critical is teardown hygiene when unmounting scenes or switching routes between the editorial landing page and the SujalOS Spatial Command Deck. Every BufferGeometry, ShaderMaterial/MeshBasicNodeMaterial, and CanvasTexture created for DOM-synced project planes must be disposed inside React useEffect cleanup callbacks, preventing progressive VRAM leaks during repeated back-and-forth route transitions.',
        ],
        code: {
          lang: 'ts',
          filename: 'src/context/PerformanceContext.tsx',
          snippet: `export function evaluateInitialTier(): 'high' | 'medium' | 'low' {
  if (typeof window === 'undefined') return 'high';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';

  const cores = navigator.hardwareConcurrency ?? 4;
  const memGb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 2 || memGb <= 2) return 'low';

  const hasWebGpu = 'gpu' in navigator;
  return hasWebGpu || cores >= 6 ? 'high' : 'medium';
}`,
        },
      },
      {
        id: 'synchronizing-scroll-and-webgl',
        heading: 'Syncing Lenis Smooth Scroll, GSAP Flip, and Shader Overlays',
        paragraphs: [
          'Combining WebGL image planes with DOM Flip modal transitions introduces an intriguing choreography edge case: if WebGL draws a floating curved screenshot while DOM <img> thumbnails are hidden with opacity: 0, clicking a project card to launch its Case Study modal must hand visual ownership back to the DOM element immediately without losing glass border continuity.',
          'Track activeCaseStudyId inside shared React context so the horizontal rail conditionally applies a passthrough utility class on slots currently owned by the WebGPU overlay, while restoring the native DOM LiquidGlass frame whenever low tier is active or while GSAP Flip captures initial/final bounding boxes. In the SkillSwap case study and SujalOS spatial deck, the same architectural discipline guarantees zero z-fighting, instant click responsiveness, and identical aesthetics regardless of whether the visitor renders on Metal, Vulkan, WebGL 2, or pure CSS.',
          'When testing shader portability across real machines, pay special attention to uniform initialization ordering and floating-point precision defaults. Every uniform created via uniform(value) in three/tsl should receive an explicit finite numeric seed during scene construction—never NaN or uninitialized viewport dimensions of 0—because strict WebGPU validation pipelines reject degenerate matrix transforms or divide-by-zero shader passes even when WebGL 2 silently clamps them to zero.',
          'Finally, keep Vite bundle splitting disciplined by lazy-loading your WebGPU canvas components behind React.lazy and wrapping them cleanly inside an IntersectionObserver margin window (such as rootMargin: 500px). That ensures visitors landing on fast mobile connections paint the Instrument Serif headline and Call-to-Action pills immediately while Three.js WebGPU modules compile in the background without blocking First Contentful Paint.',
        ],
      },
    ],
  },
  {
    slug: 'gemini-live-api-fastapi-websockets-voice-agent',
    title: 'Building a Real-Time Voice AI App with Gemini Live API, FastAPI & WebSockets',
    seoTitle: 'Real-Time Voice AI With Gemini Live, FastAPI & WebSockets',
    description:
      'Architect low-latency voice and text AI apps using the Gemini Live API, FastAPI async WebSockets, and multi-turn conversation state orchestration.',
    summary:
      'Full-duplex WebSocket streaming, FastAPI session orchestration, and latency budgeting for multimodal conversational apps.',
    publishedAt: '2026-12-05T11:00:00+05:30',
    updatedAt: '2026-12-05T11:00:00+05:30',
    readTime: '8 min read',
    category: 'AI Systems',
    tags: ['Gemini Live API', 'FastAPI', 'WebSockets', 'Voice AI', 'Python', 'React'],
    relatedProjectSlug: 'echobook',
    internalLinks: [
      { label: 'Read EchoBook Case Study', href: '/projects/echobook' },
      { label: 'Explore SkillSwap Case Study', href: '/projects/skillswap' },
    ],
    sections: [
      {
        id: 'why-rest-fails-voice-ai',
        heading: 'Moving Past Request-Response REST Loops for Voice AI',
        paragraphs: [
          'Traditional request-response REST pipelines break down quickly in interactive voice applications. Buffering an entire spoken utterance, running speech-to-text, hitting an LLM chat endpoint, waiting for text-to-speech synthesis, and returning an audio file often creates 2.5 to 4 seconds of dead silence—completely destroying conversational flow.',
          'While building EchoBook for the Google Cloud Gemini Live Agent Challenge—and earlier real-time collaborative features in SkillSwap—the central architectural goal was full-duplex streaming. By opening a persistent bidirectional WebSocket between the browser and a FastAPI orchestration layer, partial voice/text events, state transitions, and narrative cues can flow concurrently without blocking on round-trip HTTP handshakes.',
          'Separating the React/Next.js presentation tier from the Python FastAPI orchestration server also keeps API credentials, rate-limit guards, and structured conversation state cleanly server-side while letting UI components react frame-by-frame to streamed tokens.',
        ],
      },
      {
        id: 'fastapi-async-orchestration',
        heading: 'Concurrent Read/Write Loops in FastAPI WebSockets',
        paragraphs: [
          'A naive WebSocket handler that awaits a client frame, awaits an external Gemini response, and then sends the result serializes the entire conversation pipeline. In production voice interfaces, users interrupt mid-sentence, toggle between typed prompts and spoken turns, or disconnect unexpectedly.',
          'The clean solution in Python asyncio is spawning paired producer and consumer coroutines inside an asyncio.TaskGroup (or explicit task cancellation on WebSocketDisconnect). One coroutine drains inbound WebSocket frames into a bounded asyncio.Queue—dropping or cancelling stale turns cleanly when interruption events arrive—while the second coroutine streams upstream responses and UI telemetry events back to the client.',
        ],
        code: {
          lang: 'python',
          filename: 'app/ws/story_stream.py',
          snippet: `import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter()

@router.websocket("/ws/session/{session_id}")
async def multimodal_session(websocket: WebSocket, session_id: str) -> None:
    await websocket.accept()
    inbound_queue: asyncio.Queue[dict] = asyncio.Queue(maxsize=32)

    async def read_client() -> None:
        while True:
            payload = await websocket.receive_json()
            if payload.get("type") == "interrupt":
                while not inbound_queue.empty():
                    inbound_queue.get_nowait()
            await inbound_queue.put(payload)

    async def process_turns() -> None:
        history: list[dict] = []
        while True:
            turn = await inbound_queue.get()
            async for delta in stream_gemini_response(session_id, turn, history):
                await websocket.send_json(delta)
            history = history[-10:]

    reader = asyncio.create_task(read_client())
    worker = asyncio.create_task(process_turns())
    try:
        await asyncio.gather(reader, worker)
    except WebSocketDisconnect:
        reader.cancel()
        worker.cancel()`,
        },
        callout:
          'Bound your inbound asyncio.Queue size and drain queued prompts on interruption signals so sluggish network bursts never replay stale audio minutes later.',
      },
      {
        id: 'multi-turn-state-and-latency',
        heading: 'Bounding Context Windows and Tool Latency',
        paragraphs: [
          'Unbounded conversation history turns quickly become the hidden enemy of streaming latency. Each extra 2,000 tokens of raw transcript slows Time-To-First-Token (TTFT) and invites instruction drift. Cap active short-term context to recent turns while persisting structured session state (scene metadata, tone, character traits, or user skill tags) in a compact JSON header.',
          'Whenever external context or database lookups are required—such as checking a learner graph in SkillSwap or hydrating live GitHub activity in this portfolio’s @google/genai assistant—enforce strict AbortController or asyncio.wait_for timeouts (around 3.5 seconds) paired with an in-memory TTL cache. That ensures one slow third-party HTTP call never stalls the entire live socket.',
          'You can inspect the full system breakdown on the EchoBook case study or compare how real-time WebSocket workspaces work inside SkillSwap.',
        ],
      },
      {
        id: 'thinking-budgets-and-token-caps',
        heading: 'Calibrating Thinking Budgets, Function Calls, and Audio Chunking',
        paragraphs: [
          'With newer reasoning-enabled Gemini Flash models, default internal thinking tokens count directly toward maxOutputTokens. In latency-sensitive tool loops—where Gemini emits a functionCall (such as querying live telemetry or updating UI state) before summarizing results—an aggressive token cap paired with unconstrained internal reasoning can truncate the final spoken or rendered sentence mid-thought.',
          'Explicitly configure thinkingBudget: 0 when building sub-second navigation routers or voice backchannels where fast structured dispatch matters more than multi-step mathematical deduction. Reserve positive thinking budgets strictly for offline synthesis or deep document evaluation modes where a 1-second reasoning pause improves analytical accuracy.',
          'On the browser audio playback side, schedule incoming PCM or encoded audio slices cleanly on Web Audio AudioContext timestamps rather than relying solely on HTMLAudioElement chunk concatenation. Keeping a tiny 60ms jitter buffer smoothed click artifacts across fluctuating Wi-Fi links during live hackathon demos.',
          'Equally important on the client is guarding against stale closures and race conditions whenever users fire rapid voice prompts back-to-back. Maintain a monotonic turn ID or active AbortController inside your state hook so delayed packets from an aborted turn never overwrite newer assistant responses or animate outdated waveform bars on screen.',
        ],
        code: {
          lang: 'ts',
          filename: 'api/_lib/portfolioAgent.ts',
          snippet: `const response = await ai.models.generateContent({
  model,
  contents,
  config: {
    systemInstruction: SYSTEM_INSTRUCTION,
    tools: [{ functionDeclarations }],
    maxOutputTokens: 450,
    temperature: 0.35,
    ...(model.startsWith('gemini-2.5')
      ? { thinkingConfig: { thinkingBudget: 0 } }
      : {}),
  },
});`,
        },
      },
      {
        id: 'rate-limiting-and-production-hardening',
        heading: 'Securing Public Multimodal Endpoints Against Token Abuse',
        paragraphs: [
          'Any public-facing portfolio agent or interactive hackathon demo connected to paid LLM APIs requires strict perimeter defense. Never import server SDK keys via VITE_* client environment variables, which bundle plaintext secrets straight into public JavaScript chunks. Keep all Gemini orchestration isolated inside serverless handlers or FastAPI services.',
          'Enforce server-side input validation (trimmed 1–1200 character ceilings on messages, capped 6-turn conversation arrays, sanitized tool enum parsing) alongside per-IP sliding-window rate limiting returning crisp HTTP 429 JSON notices. Pairing disciplined server validation with deterministic UI fallback hints guarantees your EchoBook or SkillSwap live deployments remain resilient during traffic spikes on Product Hunt or Hacker News.',
          'Finally, log only anonymized token telemetry and error codes—never raw user prompts paired with personal email addresses—so production debugging remains fast without storing sensitive visitor transcripts unnecessarily. When evaluating architecture trade-offs across projects, compare how EchoBook manages live narrative continuity over WebSockets alongside how SkillSwap coordinates collaborative peer state with MongoDB and Firebase sync.',
          'Testing websocket resiliency locally also benefits from simulating network flakiness intentionally: throttle DevTools network connections to Slow 3G, fire an interruption frame mid-response, and confirm both the Python task cancellation handler and React client state recover cleanly without duplicating messages or leaving zombie sockets open on the backend.',
          'Another critical production concern for Gemini Live voice streams is choosing an intentional frame serialization format between text deltas, tool telemetry, and binary audio frames. Sending pure UTF-8 JSON packets for control state alongside compact base64-encoded PCM chunks simplifies React debugging during hackathons, whereas switching binary audio to raw WebSocket ArrayBuffer frames trims ~33% bandwidth overhead once user concurrency grows past dozens of simultaneous learners.',
          'Always wire a clean heartbeat ping/pong interval every 20 seconds so idle cloud reverse proxies on Render, Fly.io, or Vercel Edge do not silently reap half-open sockets while a listener pauses to think mid-conversation. When the WebSocket reconnects after a mobile network handoff between Wi-Fi and 5G, resume using the persisted session identifier rather than wiping the learner narrative history—turning brittle demo code into reliable real-world infrastructure.',
          'Instrumenting each stage—socket accept latency, first byte from Gemini Live, client audio buffer underruns, and turn cancellation timing—inside structured FastAPI JSON logs lets you pinpoint real bottlenecks under load in minutes rather than guessing blindly across frontend React hooks and Python event loops.',
        ],
      },
    ],
  },
  {
    slug: 'prerender-react-vite-seo-without-nextjs',
    title: 'Static HTML Pre-Rendering for React 19 & Vite SEO Without Next.js or Puppeteer',
    seoTitle: 'Static HTML Pre-Rendering for React 19 & Vite SEO',
    description:
      "Eliminate Google Search Console 'Crawled - currently not indexed' issues in React 19 + Vite using zero-Puppeteer post-build static HTML pre-rendering.",
    summary:
      'Fixing thin SPA shells with an esbuild-powered post-build generator for per-route metadata, JSON-LD, fallback DOM, and RSS.',
    publishedAt: '2026-12-05T12:00:00+05:30',
    updatedAt: '2026-12-05T12:00:00+05:30',
    readTime: '6 min read',
    category: 'Frontend Architecture',
    tags: ['React 19', 'Vite', 'Technical SEO', 'Google Search Console', 'Vercel', 'JSON-LD'],
    relatedProjectSlug: 'safepulse',
    internalLinks: [
      { label: 'Inspect SafePulse Case Study', href: '/projects/safepulse' },
      { label: 'Browse All Engineering Notes', href: '/blog' },
    ],
    sections: [
      {
        id: 'crawled-currently-not-indexed',
        heading: 'Why Client-Only Vite SPAs Hit "Crawled - Currently Not Indexed"',
        paragraphs: [
          'Out of the box, a standard Vite + React Router single-page app serves the exact same dist/index.html shell for /, /projects/echobook, and every deep link. Every route initially returns identical <title> tags, an empty <div id="root"></div>, and identical canonical URLs pointing back to the homepage.',
          'Even though Googlebot renders JavaScript in a secondary wave, it prioritizes crawl budget around clear HTML signals first. When multiple URLs serve identical initial shells, Google Search Console routinely groups them under duplicate canonical signals or drops deep routes into "Crawled - currently not indexed"—and lightweight social unfurlers or AI crawlers that skip full Chromium execution see zero page content.',
          'Migrating an entire interactive WebGPU/GSAP codebase into Next.js App Router isn’t always practical or necessary. If your routes share structured TypeScript data files, a 120-line post-build Node script delivers static per-route HTML without Puppeteer or headless Chrome overhead.',
        ],
      },
      {
        id: 'zero-puppeteer-esbuild-prerender',
        heading: 'Bundling Route Metadata In-Memory with esbuild Post-Build',
        paragraphs: [
          'Instead of duplicating titles, descriptions, and schema objects across separate JSON files, keep one typed TypeScript registry (src/data/seoRoutes.ts) imported by both the runtime React router and the build script. Right after vite build emits dist/index.html, scripts/prerender.mjs invokes esbuild synchronously in memory (write: false) to import the TypeScript module in ~15 milliseconds.',
          'For each registered route, the script rewrites <title>, <link rel="canonical">, OpenGraph/Twitter tags, and a single <script type="application/ld+json" id="route-jsonld"> block, then writes semantic <main> or <article> fallback markup inside <div id="root">. When a real user’s browser loads the page, React 19 createRoot cleanly replaces the fallback container with the animated interface—no hydration mismatch errors.',
        ],
        code: {
          lang: 'js',
          filename: 'scripts/prerender.mjs',
          snippet: `import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';

const bundled = buildSync({
  entryPoints: [path.join(process.cwd(), 'src/data/seoRoutes.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});

const moduleUrl = \`data:text/javascript;base64,\${Buffer.from(
  bundled.outputFiles[0].text,
  'utf8',
).toString('base64')}\`;
const { seoRoutes } = await import(moduleUrl);

for (const route of seoRoutes) {
  const html = injectHeadAndFallback(baseHtml, route);
  const segment = route.path.replace(/^\\/+|\\/+$/g, '');
  const outDir = segment ? path.join(distDir, segment) : distDir;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
}`,
        },
        callout:
          'Keep client-side navigation synced too: run a lightweight useRouteSeo(path) hook on mount so transitioning from /blog back to / replaces #route-jsonld and document.title in place.',
      },
      {
        id: 'vercel-cleanurls-and-sitemaps',
        heading: 'Vercel Clean URLs, Sitemaps, and RSS Automation',
        paragraphs: [
          'Two subtle deployment details determine whether Googlebot actually receives those static files on Vercel. First, set "cleanUrls": true and "trailingSlash": false in vercel.json above your SPA fallback rewrite /((?!api/.*).*). That ensures /projects/safepulse resolves dist/projects/safepulse/index.html directly from Vercel’s CDN edge without 308 trailing-slash loops, while unknown URLs still fall through to React Router.',
          'Second, auto-generate both sitemap.xml and rss.xml inside the same prerender step from seoRoutes. When a single source of truth feeds client meta tags, static HTML files, sitemap priorities, and RSS items, canonical drift becomes structurally impossible. Inspect the SafePulse case study or browse the full Engineering Notes index to verify how every route in this portfolio links seamlessly.',
        ],
      },
      {
        id: 'semantic-fallback-and-react-hydration',
        heading: 'Preventing Blank Flash & Avoiding createRoot Pitfalls',
        paragraphs: [
          'A frequent question when adopting static HTML fallback injection is whether React will throw hydration warnings or flash unstyled content before JavaScript mounts. Because standard Vite SPAs initialize with createRoot(rootEl).render(<App />) rather than hydrateRoot, React treats existing children inside <div id="root"> as temporary pre-paint DOM and replaces the container atomically on first mount without mismatch warnings.',
          'To ensure seamless visual transitions even on throttled 3G mobile networks, style the injected semantic <main> or <article> wrapper directly with the exact dark obsidian canvas (#050507 background, #f8fafc foreground, comfortable max-width measure). Human visitors waiting 150ms for Vite module execution never experience a harsh white flash or layout thrash, while search bots and curl scrapers immediately read clean heading hierarchy (<h1>, <h2>), code samples, and crawlable <a> anchor links.',
          'When rendering technical journal posts through this pipeline, take extra care to inject every section heading, paragraph, and code block cleanly into the static <article> tree and serialize JSON-LD safely by escaping raw left angle brackets as Unicode escapes inside script tags. That keeps the static output 100% immune to broken closing-script syntax even when code snippets include JSX or TypeScript generics.',
        ],
        code: {
          lang: 'ts',
          filename: 'src/hooks/useRouteSeo.ts',
          snippet: `function upsertRouteJsonLd(data: Record<string, unknown>) {
  let script = document.head.querySelector<HTMLScriptElement>('script#route-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'route-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}`,
        },
      },
      {
        id: 'validating-indexed-routes-checklist',
        heading: 'Pre-Deployment SEO Verification Checklist for Solo Engineers',
        paragraphs: [
          'Before requesting re-indexing in Google Search Console, verify four concrete assertions directly against your local dist output. First, curl or read dist/projects/safepulse/index.html and dist/blog/*/index.html to confirm each route contains its own unique <title>, self-referencing <link rel="canonical">, and zero homepage ProfilePage schema leakage.',
          'Second, inspect dist/sitemap.xml to verify every canonical URL uses exact protocol/host casing (no trailing slash on cleanUrls: false mismatches) with current ISO <lastmod> stamps. Third, validate dist/rss.xml syntax and confirm robots.txt explicitly links both sitemap.xml and llms.txt for AI answer engines. Following that automated build check permanently eliminates thin SPA indexing delays while keeping instant client-side transitions across the SafePulse case study and the full journal.',
          'Fourth, verify Express or local Node preview servers match production behavior before pushing: ensure static directory lookup sits ahead of your SPA catch-all wildcard route, and check response headers with curl -sI so pre-rendered routes serve HTTP 200 directly rather than unexpected redirect loops. With build times hovering around fifteen milliseconds for the entire static pass, zero-Puppeteer pre-rendering scales effortlessly across dozens of portfolio case studies and engineering articles.',
          'Pay equal attention to HTTP Cache-Control headers on your static route HTML versus hashed Vite JS/CSS assets inside /assets/*. Content-hashed bundles in dist/assets/* can safely use immutable long-lived caching, whereas route HTML files (dist/index.html, dist/blog/*/index.html, and dist/projects/*/index.html) should revalidate immediately so newly deployed articles, sitemap timestamps, and updated structured data appear instantaneously for search crawlers and social link previews.',
          'When Google Search Console next crawls https://sujalsule.in/sitemap.xml, every listed URL returns distinct semantic content on the very first byte without waiting for headless browser queues—translating into faster indexing of deep engineering articles, rich SoftwareApplication/BlogPosting snippets, and accurate citations across AI search assistants.',
          'Equally helpful is adding automated CI smoke checks inside your deploy script verifying that the byte size of every pre-rendered route exceeds a minimal content floor, that zero duplicate canonical tags exist anywhere inside dist/, and that RSS publication dates match valid RFC-822 formatting before traffic hits production.',
          'Combined with dynamic client-side Helmet/useRouteSeo head synchronization on pushState route changes, visitors enjoy instant 60fps WebGPU and GSAP transitions while crawlers receive clean static HTML across every single route.',
        ],
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}
