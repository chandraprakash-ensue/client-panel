import type { CSSProperties } from "react";

export function AuthHeroWave() {
  return (
    <svg
      aria-hidden
      className="vp-hero-wave pointer-events-none absolute inset-y-0 right-0 h-full w-[58%] min-w-[280px] text-[#80a99e]"
      viewBox="0 0 540 230"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
    >
      <defs>
        <pattern id="auth-hero-grid" width="27" height="27" patternUnits="userSpaceOnUse">
          <path d="M27 0H0v27" stroke="#aed4c7" strokeOpacity=".16" />
        </pattern>
        <linearGradient id="auth-hero-fade">
          <stop stopColor="#203737" stopOpacity="0" />
          <stop offset=".62" stopColor="#203737" />
        </linearGradient>
        <mask id="auth-hero-mask">
          <rect width="540" height="230" fill="url(#auth-hero-fade)" />
        </mask>
      </defs>
      <g mask="url(#auth-hero-mask)">
        <rect width="540" height="230" fill="url(#auth-hero-grid)" />
        <path d="M0 124H540" stroke="#84a69f" strokeOpacity=".45" strokeDasharray="3 5" />
        {Array.from({ length: 67 }, (_, i) => {
          const s = Math.sin(i * 0.53) ** 2;
          const envelope = 7 + 58 * Math.sin((i / 66) * Math.PI) ** 2 + (i > 35 ? 21 : 0);
          const h = 3 + s * envelope;
          return (
            <path
              key={i}
              className="vp-hero-wave-bar"
              style={{ "--wave-i": i } as CSSProperties}
              d={`M${i * 8 + 5} ${124 - h}v${h * 2}`}
              stroke={i % 4 === 0 ? "#a0e1ca" : "#66b49e"}
              strokeOpacity={i % 4 === 0 ? 0.94 : 0.63}
              strokeWidth="2.7"
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </svg>
  );
}