const NOISE_SVG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export default function AmbientObsidianBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050507]"
    >
      <div
        className="absolute -top-44 left-[12%] h-[420px] w-[540px] rounded-full opacity-80"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(20, 184, 166, 0.16) 0%, rgba(13, 148, 136, 0.06) 42%, transparent 72%)',
        }}
      />
      <div
        className="absolute -top-32 right-[8%] h-[360px] w-[460px] rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.11) 0%, rgba(20, 184, 166, 0.05) 45%, transparent 74%)',
        }}
      />
      <div
        className="absolute top-[42%] left-1/2 h-[540px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 50%, rgba(20, 184, 166, 0.12) 0%, rgba(148, 163, 184, 0.04) 48%, transparent 76%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 75% 60% at 50% 18%, #000 10%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 60% at 50% 18%, #000 10%, transparent 80%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: NOISE_SVG,
          backgroundRepeat: 'repeat',
          backgroundSize: '256px 256px',
        }}
      />
    </div>
  );
}
