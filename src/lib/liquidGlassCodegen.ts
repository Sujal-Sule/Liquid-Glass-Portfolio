export type GlassShape = 'card' | 'pill' | 'circle';
export type GlassScene = 'obsidian-silk' | 'editorial-grid' | 'prism-mesh' | 'checker';
export type GlassRenderMode = 'optical-svg' | 'css-fallback';

export interface GlassConfig {
  refractionScale: number;
  bezelWidth: number;
  blur: number;
  saturation: number;
  tintOpacity: number;
  specularRim: number;
  borderRadius: number;
  shape: GlassShape;
  scene: GlassScene;
  mode: GlassRenderMode;
}

export interface GlassPreset {
  id: string;
  name: string;
  config: Partial<GlassConfig>;
}

export const DEFAULT_GLASS_CONFIG: GlassConfig = {
  refractionScale: 28,
  bezelWidth: 16,
  blur: 10,
  saturation: 160,
  tintOpacity: 6,
  specularRim: 38,
  borderRadius: 24,
  shape: 'card',
  scene: 'obsidian-silk',
  mode: 'optical-svg',
};

export const GLASS_PRESETS: GlassPreset[] = [
  {
    id: 'obsidian-studio',
    name: 'Obsidian Studio',
    config: {
      refractionScale: 28,
      bezelWidth: 16,
      blur: 10,
      saturation: 160,
      tintOpacity: 6,
      specularRim: 38,
      borderRadius: 24,
      shape: 'card',
    },
  },
  {
    id: 'apple-vision',
    name: 'Apple Vision',
    config: {
      refractionScale: 36,
      bezelWidth: 22,
      blur: 14,
      saturation: 185,
      tintOpacity: 12,
      specularRim: 55,
      borderRadius: 32,
      shape: 'card',
    },
  },
  {
    id: 'frosted-pill',
    name: 'Frosted Pill',
    config: {
      refractionScale: 22,
      bezelWidth: 14,
      blur: 12,
      saturation: 170,
      tintOpacity: 8,
      specularRim: 45,
      borderRadius: 999,
      shape: 'pill',
    },
  },
  {
    id: 'crystal-lens',
    name: 'Crystal Lens',
    config: {
      refractionScale: 48,
      bezelWidth: 28,
      blur: 4,
      saturation: 195,
      tintOpacity: 4,
      specularRim: 72,
      borderRadius: 999,
      shape: 'circle',
    },
  },
];

export function createCustomSdfBevelMapUrl(
  bezelWidthPx: number,
  radiusPx: number,
  shape: GlassShape,
): string {
  if (typeof document === 'undefined') return '';

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const half = size / 2;
  const effectiveRadiusFraction =
    shape === 'circle'
      ? 0.5
      : shape === 'pill'
        ? 0.48
        : Math.max(0.02, Math.min(0.48, radiusPx / 160));

  const radius = size * effectiveRadiusFraction;
  const rimFraction = Math.max(0.04, Math.min(0.36, bezelWidthPx / 110));
  const rimWidth = size * rimFraction;
  const innerHalf = half - radius;

  for (let y = 0; y < size; y++) {
    const py = y + 0.5 - half;
    const ay = Math.abs(py);
    const sy = py >= 0 ? 1 : -1;
    const qy = ay - innerHalf;

    for (let x = 0; x < size; x++) {
      const px = x + 0.5 - half;
      const ax = Math.abs(px);
      const sx = px >= 0 ? 1 : -1;
      const qx = ax - innerHalf;

      const outX = Math.max(qx, 0);
      const outY = Math.max(qy, 0);
      const outLen = Math.hypot(outX, outY);
      const insideDist = Math.min(Math.max(qx, qy), 0);
      const sd = outLen + insideDist - radius;

      let r = 128;
      let g = 128;

      if (sd > -rimWidth && sd <= 1) {
        const u = Math.max(0, Math.min(1, (sd + rimWidth) / rimWidth));
        const slope = Math.sin(u * Math.PI * 0.5);
        const curve = slope * slope;

        let nx = 0;
        let ny = 0;

        if (outLen > 0.0001) {
          nx = sx * (outX / outLen);
          ny = sy * (outY / outLen);
        } else if (qx > qy) {
          nx = sx;
        } else {
          ny = sy;
        }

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
}

export function resolveEffectiveRadius(config: GlassConfig): string {
  if (config.shape === 'circle' || config.shape === 'pill' || config.borderRadius >= 999) {
    return '9999px';
  }
  return `${config.borderRadius}px`;
}

export function buildCssSvgCode(config: GlassConfig): string {
  const radius = resolveEffectiveRadius(config);
  const tint = (config.tintOpacity / 100).toFixed(2);
  const rimAlpha = (config.specularRim / 100).toFixed(2);
  const rimTailAlpha = Math.max(0.06, (config.specularRim / 100) * 0.32).toFixed(2);
  const dispScale = (config.refractionScale * 0.0008).toFixed(4);

  return `/* 1. Liquid Glass Surface (.liquid-glass) */
.liquid-glass {
  position: relative;
  border-radius: ${radius};
  background: rgba(255, 255, 255, ${tint});
  backdrop-filter: blur(${config.blur}px) saturate(${config.saturation}%);
  -webkit-backdrop-filter: blur(${config.blur}px) saturate(${config.saturation}%);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
}

${
  config.mode === 'optical-svg'
    ? `/* Chromium Optical Edge Refraction */
@supports (backdrop-filter: url(#liquid-glass-refract)) {
  .liquid-glass {
    backdrop-filter: blur(${Math.max(1, Math.round(config.blur * 0.35))}px) url(#liquid-glass-refract) saturate(${config.saturation}%);
  }
}

`
    : ''
}/* 2. Diagonal Plus-Lighter Specular Rim */
.liquid-glass::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  pointer-events: none;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, ${rimAlpha}) 0%,
    rgba(255, 255, 255, 0.05) 45%,
    rgba(255, 255, 255, ${rimTailAlpha}) 100%
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  mix-blend-mode: plus-lighter;
}

<!-- 3. Inline SVG Optical Refraction Filter -->
<svg width="0" height="0" style="position:fixed;pointer-events:none">
  <defs>
    <filter id="liquid-glass-refract" x="0%" y="0%" width="100%" height="100%"
      filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox"
      color-interpolation-filters="sRGB">
      <feImage href="YOUR_SDF_BEVEL_DATA_URL" result="bevelMap" preserveAspectRatio="none" />
      <feDisplacementMap in="SourceGraphic" in2="bevelMap"
        scale="${dispScale}" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>
</svg>`;
}

export function buildTailwindV4Code(config: GlassConfig): string {
  const radiusClass =
    config.shape === 'circle' || config.shape === 'pill' || config.borderRadius >= 999
      ? 'rounded-full'
      : `rounded-[${config.borderRadius}px]`;
  const rimAlpha = (config.specularRim / 100).toFixed(2);
  const tint = (config.tintOpacity / 100).toFixed(2);
  const filterRule =
    config.mode === 'optical-svg'
      ? `blur-[${config.blur}px]_url(#liquid-glass-refract)_saturate-[${config.saturation}%]`
      : `blur-[${config.blur}px]_saturate-[${config.saturation}%]`;

  return `/* src/index.css — Tailwind CSS v4 Custom Utility */
@utility liquid-glass-rim {
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    pointer-events: none;
    background: linear-gradient(135deg, rgba(255, 255, 255, ${rimAlpha}) 0%, rgba(255, 255, 255, 0.06) 50%, rgba(153, 246, 228, 0.24) 100%);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    mix-blend-mode: plus-lighter;
  }
}

{/* Component Markup */}
<div className="relative ${radiusClass} bg-white/[${tint}] backdrop-filter-[${filterRule}] liquid-glass-rim p-6 text-white shadow-2xl">
  Optical Liquid Glass Surface
</div>`;
}

export function buildReactTsxCode(config: GlassConfig): string {
  const radius = resolveEffectiveRadius(config);
  const tint = (config.tintOpacity / 100).toFixed(2);
  const rimAlpha = (config.specularRim / 100).toFixed(2);
  const dispScale = (config.refractionScale * 0.0008).toFixed(4);

  return `import { useEffect, useId, useState, type ReactNode } from 'react';

export function LiquidGlass({ children }: { children: ReactNode }) {
  const filterId = useId().replace(/:/g, '');
  const [mapUrl, setMapUrl] = useState('');

  useEffect(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const half = size / 2;
    const radius = size * ${(config.shape === 'circle' ? 0.5 : config.shape === 'pill' ? 0.48 : Math.min(0.48, config.borderRadius / 160)).toFixed(2)};
    const rim = size * ${Math.min(0.36, config.bezelWidth / 110).toFixed(2)};
    const inner = half - radius;

    for (let y = 0; y < size; y++) {
      const sy = y + 0.5 - half >= 0 ? 1 : -1;
      const qy = Math.abs(y + 0.5 - half) - inner;
      for (let x = 0; x < size; x++) {
        const sx = x + 0.5 - half >= 0 ? 1 : -1;
        const qx = Math.abs(x + 0.5 - half) - inner;
        const ox = Math.max(qx, 0);
        const oy = Math.max(qy, 0);
        const len = Math.hypot(ox, oy);
        const sd = len + Math.min(Math.max(qx, qy), 0) - radius;
        let r = 128;
        let g = 128;
        if (sd > -rim && sd <= 1) {
          const u = Math.max(0, Math.min(1, (sd + rim) / rim));
          const curve = Math.sin(u * Math.PI * 0.5) ** 2;
          const nx = len > 1e-4 ? sx * (ox / len) : qx > qy ? sx : 0;
          const ny = len > 1e-4 ? sy * (oy / len) : qy >= qx ? sy : 0;
          r = Math.round(128 + nx * curve * 127);
          g = Math.round(128 + ny * curve * 127);
        }
        const i = (y * size + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    setMapUrl(canvas.toDataURL('image/png'));
  }, []);

  return (
    <>
      {mapUrl && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'fixed' }}>
          <defs>
            <filter id={filterId} x="0%" y="0%" width="100%" height="100%"
              filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB">
              <feImage href={mapUrl} result="map" preserveAspectRatio="none" />
              <feDisplacementMap in="SourceGraphic" in2="map"
                scale="${dispScale}" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
      )}
      <div
        style={{
          position: 'relative',
          borderRadius: '${radius}',
          background: 'rgba(255, 255, 255, ${tint})',
          backdropFilter: mapUrl ? \`blur(${Math.max(1, Math.round(config.blur * 0.4))}px) url(#\${filterId}) saturate(${config.saturation}%)\` : 'blur(${config.blur}px) saturate(${config.saturation}%)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, ${rimAlpha}), 0 20px 50px rgba(0,0,0,0.45)',
        }}
      >
        {children}
      </div>
    </>
  );
}`;
}
