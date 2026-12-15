import { useEffect, useState } from 'react';

let cachedBevelMapUrl: string | null = null;

function createSdfBevelMapUrl(): string {
  if (cachedBevelMapUrl) return cachedBevelMapUrl;
  if (typeof document === 'undefined') return '';

  const size = 128;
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
  cachedBevelMapUrl = canvas.toDataURL('image/png');
  return cachedBevelMapUrl;
}

interface RefractionFilterDefProps {
  id: string;
  bevelMapUrl: string;
  scales: [number, number, number];
}

function RefractionFilterDef({ id, bevelMapUrl, scales }: RefractionFilterDefProps) {
  const [scaleR, scaleG, scaleB] = scales;

  return (
    <filter
      id={id}
      x="0%"
      y="0%"
      width="100%"
      height="100%"
      filterUnits="objectBoundingBox"
      primitiveUnits="objectBoundingBox"
      colorInterpolationFilters="sRGB"
    >
      <feImage
        href={bevelMapUrl}
        x="0"
        y="0"
        width="1"
        height="1"
        preserveAspectRatio="none"
        result="bevelMap"
      />

      <feColorMatrix
        in="SourceGraphic"
        type="matrix"
        values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
        result="srcR"
      />
      <feColorMatrix
        in="SourceGraphic"
        type="matrix"
        values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
        result="srcG"
      />
      <feColorMatrix
        in="SourceGraphic"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
        result="srcB"
      />

      <feDisplacementMap
        in="srcR"
        in2="bevelMap"
        scale={scaleR}
        xChannelSelector="R"
        yChannelSelector="G"
        result="dispR"
      />
      <feDisplacementMap
        in="srcG"
        in2="bevelMap"
        scale={scaleG}
        xChannelSelector="R"
        yChannelSelector="G"
        result="dispG"
      />
      <feDisplacementMap
        in="srcB"
        in2="bevelMap"
        scale={scaleB}
        xChannelSelector="R"
        yChannelSelector="G"
        result="dispB"
      />

      <feBlend in="dispR" in2="dispG" mode="screen" result="rg" />
      <feBlend in="rg" in2="dispB" mode="screen" result="refracted" />
    </filter>
  );
}

export default function LiquidGlassFilter() {
  const [bevelMapUrl, setBevelMapUrl] = useState<string>(() => cachedBevelMapUrl ?? '');

  useEffect(() => {
    if (bevelMapUrl) return;
    let cancelled = false;
    const populate = () => {
      if (cancelled) return;
      const url = createSdfBevelMapUrl();
      if (url) setBevelMapUrl(url);
    };

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(populate, { timeout: 300 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const timer = globalThis.setTimeout(populate, 0);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
    };
  }, [bevelMapUrl]);

  if (!bevelMapUrl) return null;

  return (
    <svg
      aria-hidden="true"
      style={{
        position: 'fixed',
        width: 0,
        height: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <defs>
        <RefractionFilterDef
          id="apple-liquid-refract"
          bevelMapUrl={bevelMapUrl}
          scales={[0.045, 0.038, 0.031]}
        />
        <RefractionFilterDef
          id="apple-liquid-refract-thin"
          bevelMapUrl={bevelMapUrl}
          scales={[0.026, 0.022, 0.018]}
        />
      </defs>
    </svg>
  );
}
