interface SujalAIGlyphProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

export default function SujalAIGlyph({
  size = 18,
  animated = false,
  className = '',
}: SujalAIGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <g className={animated ? 'sujal-glyph-arcs origin-center' : 'origin-center'}>
        <path
          d="M 10 2.25 A 7.75 7.75 0 0 1 17.35 7.55"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M 10 17.75 A 7.75 7.75 0 0 1 2.65 12.45"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>

      <path
        d="M 10 5.25 L 14.75 10 L 10 14.75 L 5.25 10 Z"
        stroke="currentColor"
        strokeOpacity="0.65"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />

      <circle
        cx="10"
        cy="10"
        r="1.35"
        fill="#14B8A6"
        className={animated ? 'sujal-glyph-core origin-center' : 'origin-center'}
      />
    </svg>
  );
}
