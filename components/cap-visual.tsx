export function CapVisual({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Gorra CYDEON Phoenix Gold"
    >
      <defs>
        <linearGradient id="cap-crown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#343434" />
          <stop offset="38%" stopColor="#171717" />
          <stop offset="72%" stopColor="#090909" />
          <stop offset="100%" stopColor="#020202" />
        </linearGradient>
        <linearGradient id="cap-brim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#252525" />
          <stop offset="55%" stopColor="#111111" />
          <stop offset="100%" stopColor="#050505" />
        </linearGradient>
        <radialGradient id="cap-sheen" cx="0.34" cy="0.2" r="0.85">
          <stop offset="0%" stopColor="#fff3d6" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#fff3d6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft floor shadow */}
      <ellipse cx="200" cy="324" rx="132" ry="16" fill="#000000" opacity="0.5" />

      {/* crown */}
      <path
        d="M116 216 C116 122 168 84 200 82 C232 84 284 122 284 216 Z"
        fill="url(#cap-crown)"
      />

      {/* panel seams */}
      <path d="M200 82 C198 132 197 174 199 216" stroke="#80602e" strokeWidth="2" opacity="0.6" />
      <path d="M158 96 C168 142 172 182 170 216" stroke="#80602e" strokeWidth="1.5" opacity="0.4" />
      <path d="M242 96 C232 142 228 182 230 216" stroke="#80602e" strokeWidth="1.5" opacity="0.4" />
      <path d="M127 138 C142 160 152 190 154 216" stroke="#80602e" strokeWidth="1.25" opacity="0.3" />
      <path d="M273 138 C258 160 248 190 246 216" stroke="#80602e" strokeWidth="1.25" opacity="0.3" />

      {/* top button */}
      <circle cx="200" cy="82" r="6.5" fill="#6e5512" />
      <circle cx="200" cy="82" r="2.75" fill="#f0d393" opacity="0.85" />

      {/* brim */}
      <path
        d="M116 216 C116 268 148 298 200 298 C252 298 284 268 284 216 C252 236 148 236 116 216 Z"
        fill="url(#cap-brim)"
      />
      <path
        d="M128 234 C158 260 242 260 272 234 C256 254 144 254 128 234 Z"
        fill="#4a3a0c"
        opacity="0.55"
      />

      {/* brim stitching */}
      <path
        d="M134 228 C166 248 234 248 266 228"
        stroke="#80602e"
        strokeWidth="1.5"
        strokeDasharray="3 4"
        opacity="0.6"
      />

      {/* embroidered monogram */}
      <g>
        <text
          x="200"
          y="194"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="62"
          fontWeight="700"
          fill="#5f4a10"
        >
          CD
        </text>
        <text
          x="200"
          y="192"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="62"
          fontWeight="700"
          fill="#d9b66f"
          opacity="0.95"
        >
          CD
        </text>
      </g>

      {/* sheen */}
      <path
        d="M116 216 C116 122 168 84 200 82 C232 84 284 122 284 216 Z"
        fill="url(#cap-sheen)"
      />
    </svg>
  );
}
