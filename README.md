<div align="center">

<br />

# *Sujal Sule* — Liquid Glass Portfolio

**An obsidian-studio developer portfolio combining Three.js WebGPU/TSL shaders, optical `<feDisplacementMap>` Liquid Glass refraction, GSAP/Lenis choreography, and adaptive real-time FPS tiering.**

<br />

[![Live Portfolio](https://img.shields.io/badge/LIVE_SITE-sujalsule.in-14B8A6?style=for-the-badge&logo=vercel&logoColor=050507&labelColor=0B0D12)](https://sujalsule.in)
[![React 19](https://img.shields.io/badge/React_19-TypeScript-F8FAFC?style=for-the-badge&logo=react&logoColor=14B8A6&labelColor=0B0D12)](https://react.dev/)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU_%2F_TSL-F8FAFC?style=for-the-badge&logo=threedotjs&logoColor=FFFFFF&labelColor=0B0D12)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger_%2B_Flip-F8FAFC?style=for-the-badge&logo=greensock&logoColor=14B8A6&labelColor=0B0D12)](https://gsap.com/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-v4.0-F8FAFC?style=for-the-badge&logo=tailwindcss&logoColor=14B8A6&labelColor=0B0D12)](https://tailwindcss.com/)

<br />

[Live Showcase](https://sujalsule.in) · [Interactive Sandbox Links](#-interactive-live-demos) · [Architecture](#-system-architecture) · [Engineering Deep-Dives](#-engineering-deep-dives) · [Local Setup](#-local-development)

<br />

<!-- Replace public/preview.png with a high-res screenshot or 6-second WebP/GIF capture of sujalsule.in -->
<a href="https://sujalsule.in">
  <img src="./public/preview.png" alt="Sujal Sule — Obsidian & Liquid Glass Portfolio" width="100%" />
</a>

</div>

---

## // Interactive Live Demos

Launch specific engineered states directly in production using built-in URL flags and keyboard shortcuts:

| Mode / Feature | Live Launch Link | What to Inspect |
| :--- | :--- | :--- |
| **Optical Preloader** | [`sujalsule.in/?intro=1`](https://sujalsule.in/?intro=1) | Concentric `156px` convex `<feDisplacementMap>` lens refracting orbiting perimeter caustics with milestone telemetry |
| **SujalOS Spatial Deck** | [`sujalsule.in/sujalOS-spatial-command-deck`](https://sujalsule.in/sujalOS-spatial-command-deck) | Origin-aware full-screen TSL/WebGPU liquid-ripple route transition |
| **Live FPS & GPU Telemetry** | [`sujalsule.in/?perf=debug`](https://sujalsule.in/?perf=debug) | Real-time bottom-left `FPS · TIER · WEBGPU/WEBGL2` diagnostic HUD |
| **Integrated GPU Tier** | [`sujalsule.in/?perf=medium&perf=debug`](https://sujalsule.in/?perf=medium&perf=debug) | Clamps canvas `dpr=1`, swaps SVG displacement for GPU-composited glass while preserving layout parity |
| **Ultra-Light DOM Tier** | [`sujalsule.in/?perf=low&perf=debug`](https://sujalsule.in/?perf=low&perf=debug) | Gracefully sheds WebGL canvases and restores crisp DOM project frames + native cursor |

> **On-Site Keyboard Controls:**
> <kbd>⌘</kbd> + <kbd>K</kbd> *(macOS)* / <kbd>Ctrl</kbd> + <kbd>K</kbd> *(Windows & Linux)* or <kbd>/</kbd> opens the **Recruiter Fast-Track Command Palette** · <kbd>↑</kbd> <kbd>↓</kbd> navigate with procedural mechanical detents · <kbd>↵</kbd> execute · <kbd>Esc</kbd> close.

---

## // System Architecture

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#0B0D12', 'primaryTextColor': '#F8FAFC', 'primaryBorderColor': '#2D3548', 'lineColor': '#14B8A6', 'secondaryColor': '#11141C', 'tertiaryColor': '#050507', 'fontFamily': 'ui-monospace, SFMono-Regular, Menlo, monospace' }}}%%
flowchart TB
    subgraph CORE["Runtime Orchestration"]
        PERF["PerformanceContext\nReal-Time FPS Guard\nhigh / medium / low"]
        LENIS["Lenis Smooth Scroll\n+ GSAP Ticker Sync"]
        PRE["PreloaderContext\nMilestone Gate + Session Skip"]
    end

    subgraph RENDER["Visual & Motion Pipeline"]
        TSL["Three.js WebGPU + TSL\nAutomatic WebGL 2 Fallback\nHero Silk · Curved Projects · Contact Orb"]
        GLASS["Optical Liquid Glass\nCanvas Meniscus Map + SVG feDisplacementMap\n1.5px plus-lighter Specular Rim"]
        GSAP["GSAP Choreography\nSplitText · ScrambleText · Flip Case Studies\nPin-Aware Scroll-Spy"]
    end

    subgraph UX["Tactile Studio Layer"]
        CURSOR["28px Sculpted Glass Pointer\nquickSetter 0ms + Velocity Banking"]
        AUDIO["Procedural Web Audio\n0 KB Synthesized Micro-Sounds\nDefault OFF"]
        CMD["WAI-ARIA Command Palette\n⌘K Fuzzy Search + SujalOS Ripple"]
    end

    subgraph MAIL["Dual-Runtime Contact Relay"]
        SHARED["api/_lib/contactMailer.ts\nValidation · XSS Escape · Honeypot"]
        EXPRESS["server.ts\nExpress + Pooled SMTP"]
        VERCEL["api/contact.ts\nVercel Serverless"]
    end

    PERF --> TSL & GLASS & CURSOR
    LENIS --> GSAP & TSL
    PRE --> GSAP & CURSOR & PERF
    CMD --> LENIS & AUDIO & TSL
    EXPRESS & VERCEL --> SHARED
```

---

## // Engineering Deep-Dives

Click any section below to expand implementation specs:

<details>
<summary><strong>01 · Optical Liquid Glass & 28px Sculpted Cursor</strong></summary>
<br />

- **True Edge Refraction:** Instead of generic milky `blur()`, key lenses generate a circular convex meniscus displacement map on an offscreen `<canvas>` fed into an SVG `<feDisplacementMap>` filter (`blur < 1px`), paired with a `1.5px` `mix-blend-mode: plus-lighter` diagonal specular rim.
- **Zero-Allocation Tracking:** The `28px` sculpted liquid-glass pointer runs strictly on desktop mouse pointers (`hover: hover` & `pointer: fine`) via `gsap.quickSetter` (`0ms` tip lock) and `gsap.quickTo` velocity banking—morphing into an unblurred velocity-squishing droplet (`VIEW ↗` / `COPY` → `COPIED ✓`) over media and restoring native `cursor: text` inside form inputs.
- **Transparent Autofill Preservation:** Overrides Chromium's `:-webkit-autofill` solid paint using infinite transition delays rather than opaque inset shadows so the 3D WebGPU sculpture stays visible through autofilled inputs.

</details>

<details>
<summary><strong>02 · Three.js WebGPU / TSL Shaders & DOM-Synced Curved Project Planes</strong></summary>
<br />

- **Single Shared Renderer Factory:** All 3D stages import exclusively from `three/webgpu` and `three/tsl` with automatic fallback to WebGL 2 when WebGPU adapters are unavailable.
- **Curved Velocity Project Rail:** The 4 flagship horizontal projects render on DOM-synced WebGL/TSL planes that physically bend with scroll velocity. The `1.5px` diagonal Liquid Glass specular border is computed inside the TSL rounded-box SDF fragment shader itself—so the border curves in lockstep with the screenshot with zero rigid DOM box edges.
- **Zero-Idle Route Transition:** The `SujalOS` liquid-ripple transition mounts its WebGPU canvas strictly during route changes (`0%` GPU usage at rest), expands an aspect-corrected `mx_noise_float` shockwave from the exact click origin, swaps routes at `uProgress = 0.5`, and cleanly unmounts on reveal.

</details>

<details>
<summary><strong>03 · Adaptive Performance Tiering (Real-Time FPS Watchdog)</strong></summary>
<br />

After preloader exit + a `2.5s` shader-compile grace period, `PerformanceContext` monitors rolling `1.5s` FPS windows (pausing automatically on tab switches or route transitions) and steps down cleanly without shifting any `ScrollTrigger` geometry:

| Tier | Trigger Condition | Visual & GPU Adjustments |
| :--- | :--- | :--- |
| **`high`** | Default capable hardware | Full `dpr={[1, 1.5]}`, WebGPU/TSL canvases, SVG `<feDisplacementMap>`, 3D specular tilt, 28px glass cursor |
| **`medium`** | `< 38 FPS` sustained `3.0s` (or constrained mobile) | Clamps canvas `dpr={1}`, reduces Contact 3D geometry density, swaps SVG displacement for GPU-composited glass |
| **`low`** | `< 24 FPS` sustained `3.0s`, software GPU, or `prefers-reduced-motion` | Unmounts 3D canvases & custom cursor, restores crisp DOM `<img>` project slots (preserving GSAP `Flip` transitions) |

</details>

<details>
<summary><strong>04 · Procedural Web Audio Micro-Soundscape & Recruiter Command Palette</strong></summary>
<br />

- **0 KB Synthesized Audio (`lib/soundEngine.ts`):** Lazy-initializes `AudioContext` strictly on explicit user toggle (default **OFF**, zero autoplay warnings), routed through a `DynamicsCompressorNode` with zero-pop exponential envelopes and cooldown anti-spam guards:
  - `playGlassHover` (`~22ms`) · `playGlassClick` (`~34ms`) · `playDetentTick` (`~18ms`) · `playPortalLock` (`~105ms`) · `playSuccessChime` (`~120ms`).
- **Zero-Dependency `⌘K` Palette:** WAI-ARIA compliant combobox/listbox portal with fuzzy keyword scoring (`pdf`, `mail`, `fastapi`, `webrtc`, `graphics`), pin-aware Lenis section jumps (Scroll-Spy strobe-locked), one-click email copy, live graphics tier cycling, and `SujalOS` launch.

</details>

<details>
<summary><strong>05 · Editorial Motion System & Section Architecture</strong></summary>
<br />

- **Hero → Expertise Portal:** Scrubbed `ScrollTrigger` portal transition into a slowed (`0.45x` `playbackRate`) ambient coding stage.
- **Kinetic About Dossier:** Edge-to-edge scrubbed parallax video stage with floating Liquid Glass telemetry HUD and animated `tabular-nums` metric strip.
- **Sticky Experience Timeline:** Asymmetric `4fr / 8fr` sticky editorial rail paired with a scrubbed vertical liquid spine and active role tracker (`01 / 03`).
- **3-Column Tech Stack Matrix & Editorial Hackathon Ledger:** Interactive row-spotlight dimming and a velocity-damped floating Liquid Glass preview card on hackathon hover.
- **Monumental Footer:** Live Indore (`IST`) clock, `SujalOS ◈` / `Back to Top ↑` glass controls, and an edge-to-edge serif wordmark with pointer-reactive specular illumination.

</details>

<details>
<summary><strong>06 · Hardened Dual-Runtime Contact Relay</strong></summary>
<br />

- **Single Shared Module (`api/_lib/contactMailer.ts`):** Imported by both local Express (`server.ts`, pooled SMTP) and production Vercel Serverless (`api/contact.ts`, non-pooled to avoid dangling sockets).
- **Isolated Relay Credentials:** Authenticates via a dedicated relay account (`GMAIL_USER` / `GMAIL_PASS`), delivers cleanly to `CONTACT_TO_EMAIL` with structured `replyTo` pointing directly to the visitor, and intentionally skips visitor auto-replies to prevent bounce spam.
- **Defense-in-Depth:** Server-side length/regex checks, CRLF header-injection stripping, full HTML entity escaping in the obsidian email template, hidden inbox preheader snippet, and a silent honeypot field.

</details>

---

## // Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Core UI** | React 19, TypeScript, Vite, Tailwind CSS 4 |
| **3D & Shaders** | Three.js (`three/webgpu`, `three/tsl`), Custom SDF & Noise Node Materials |
| **Motion & Scroll** | GSAP (`ScrollTrigger`, `SplitText`, `ScrambleText`, `Flip`), Lenis |
| **Audio & UX** | Native Web Audio API, SVG `<feDisplacementMap>`, WAI-ARIA Command Palette |
| **Backend & Deploy** | Express (`server.ts`), Vercel Serverless (`api/contact.ts`), Nodemailer |

---

## // Local Development

```bash
# 1. Clone repository
git clone [https://github.com/Sujal-Sule/Liquid-Glass-Portfolio.git](https://github.com/Sujal-Sule/Liquid-Glass-Portfolio.git)
cd Liquid-Glass-Portfolio

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
```

```env
# Dedicated SMTP relay account (Gmail App Password)
GMAIL_USER=your-relay-account@gmail.com
GMAIL_PASS=your-16-char-app-password

# Target inbox where portfolio inquiries are delivered
CONTACT_TO_EMAIL=sujalsule31@gmail.com
```

```bash
# 4. Run full-stack dev server (Vite + Express API on http://localhost:3000)
npm run dev

# 5. Production build
npm run build
```

---

<div align="center">

<sub>**SUJAL SULE** · INDORE, INDIA · © 2026</sub><br />
<sub>[sujalsule.in](https://sujalsule.in) · [LinkedIn](https://linkedin.com/in/sujal-sule/) · [GitHub](https://github.com/Sujal-Sule)</sub>

</div>