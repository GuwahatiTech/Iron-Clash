export function TitleEmblem() {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 640 164"
        className="w-[310px] sm:w-[460px] md:w-[560px] h-auto select-none"
        role="img"
        aria-label="IRON CLASH"
      >
        <defs>
          <linearGradient id="ironPlate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="48%" stopColor="#cbd5e1" />
            <stop offset="52%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id="clashFlame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>

        {/* Crossed steel dojo slash emblem behind text */}
        <polygon points="96,126 544,32 558,44 110,138" fill="#06b6d4" opacity="0.26" />
        <polygon points="104,34 552,126 538,138 90,46" fill="#ef4444" opacity="0.26" />
        <polygon
          points="320,8 346,32 320,54 294,32"
          fill="#0f172a"
          stroke="#f59e0b"
          strokeWidth="3"
        />
        <polygon points="320,18 334,32 320,44 306,32" fill="#fde047" />

        {/* Beveled arcade plate bar */}
        <path
          d="M36 62 L604 62 L582 142 L58 142 Z"
          fill="#090d18"
          fillOpacity="0.88"
          stroke="#475569"
          strokeWidth="3"
        />
        <path d="M44 68 L596 68 L594 72 L46 72 Z" fill="#06b6d4" opacity="0.85" />
        <path d="M62 134 L578 134 L576 138 L64 138 Z" fill="#ef4444" opacity="0.85" />

        {/* IRON CLASH display lettering */}
        <text
          x="320"
          y="126"
          textAnchor="middle"
          fontFamily="Impact, 'Arial Narrow', 'Franklin Gothic Medium', ui-sans-serif, system-ui, sans-serif"
          fontWeight="900"
          fontSize="74"
          letterSpacing="5"
          stroke="#05070e"
          strokeWidth="12"
          paintOrder="stroke fill"
        >
          <tspan fill="url(#ironPlate)">IRON </tspan>
          <tspan fill="url(#clashFlame)">CLASH</tspan>
        </text>
      </svg>
    </div>
  );
}
