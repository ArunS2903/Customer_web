/**
 * The hero backdrop: coast, highway and the fleet.
 *
 * Drawn rather than photographed, for three reasons that matter on a booking
 * page. A vector weighs a couple of kilobytes against a few hundred for a
 * hero photograph, so it is painted on the first frame instead of leaving a
 * grey hole above the search bar. It stays sharp from a phone to a 4K monitor
 * without an `srcset`. And it carries no licence and no stock-photo faces.
 *
 * It is decorative: the headline beside it says everything it says, so it is
 * hidden from assistive technology rather than described.
 *
 * `slice` with `xMaxYMid` is deliberate - when the viewport is narrower than
 * the art, the side that gets cropped is the empty sky on the left, never the
 * vehicles on the right.
 */
export function HeroScene({ className = '' }) {
  return (
    <svg
      viewBox="0 0 1600 620"
      preserveAspectRatio="xMaxYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7fbdf2" />
          <stop offset="45%" stopColor="#bcdcfa" />
          <stop offset="100%" stopColor="#eaf4ff" />
        </linearGradient>
        <linearGradient id="hero-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3f9fd6" />
          <stop offset="100%" stopColor="#7fd0ea" />
        </linearGradient>
        <linearGradient id="hero-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3c8f63" />
          <stop offset="100%" stopColor="#226b45" />
        </linearGradient>
        <linearGradient id="hero-road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6b7384" />
          <stop offset="100%" stopColor="#434a59" />
        </linearGradient>
        <radialGradient id="hero-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hero-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9fc6e8" />
          <stop offset="100%" stopColor="#5d8fba" />
        </linearGradient>
      </defs>

      {/* Sky, and the haze the sun throws across it */}
      <rect width="1600" height="620" fill="url(#hero-sky)" />
      <circle cx="1180" cy="90" r="260" fill="url(#hero-sun)" />

      {/* Clouds: three soft banks, lightest at the top */}
      <g fill="#ffffff">
        <g opacity="0.75">
          <ellipse cx="250" cy="110" rx="105" ry="34" />
          <ellipse cx="330" cy="96" rx="78" ry="42" />
          <ellipse cx="180" cy="122" rx="66" ry="26" />
        </g>
        <g opacity="0.6">
          <ellipse cx="760" cy="76" rx="92" ry="28" />
          <ellipse cx="830" cy="66" rx="64" ry="34" />
        </g>
        <g opacity="0.45">
          <ellipse cx="1420" cy="140" rx="120" ry="30" />
          <ellipse cx="1330" cy="150" rx="74" ry="22" />
        </g>
      </g>

      {/* The far headland, and the temple gopuram standing on it */}
      <g fill="#2f7f56" opacity="0.55">
        <path d="M980 318c70-46 140-62 220-58 74 4 140 26 200 58Z" />
      </g>
      <g transform="translate(1432 196)" fill="#b08a6a">
        <path d="M0 122h96V96l-8-24H8L0 96Z" />
        <path d="M10 72h76V52l-7-20H17l-7 20Z" fill="#c29a76" />
        <path d="M20 32h56V16l-6-16H26l-6 16Z" fill="#d2a985" />
        <rect x="40" y="-14" width="7" height="16" fill="#d2a985" />
        <rect x="52" y="-14" width="7" height="16" fill="#d2a985" />
      </g>

      {/* Sea, with the light breaking on it */}
      <path d="M0 318h1600v126H0Z" fill="url(#hero-sea)" />
      <g stroke="#ffffff" strokeLinecap="round" fill="none">
        <path d="M80 356h150M300 378h110M560 350h180M900 372h140M1180 344h120" strokeWidth="5" opacity="0.4" />
        <path d="M180 400h120M620 408h90M1000 398h160M1320 376h90" strokeWidth="4" opacity="0.28" />
      </g>

      {/* The sea wall between the water and the road */}
      <path d="M0 436h1600v26H0Z" fill="#e4e9f0" />
      <path d="M0 462h1600v10H0Z" fill="#c3ccd8" />
      <g fill="#ffffff" opacity="0.7">
        {Array.from({ length: 32 }, (_, i) => (
          <rect key={i} x={i * 50 + 8} y="440" width="34" height="18" rx="3" />
        ))}
      </g>

      {/* The highway */}
      <path d="M0 472h1600v148H0Z" fill="url(#hero-road)" />
      <path d="M0 472h1600v5H0Z" fill="#8b93a3" />
      <g fill="#f4f6fa" opacity="0.85">
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={i * 128 + 20} y="548" width="72" height="7" rx="3.5" />
        ))}
      </g>

      {/* Palms: the near pair are darker and larger, so the coast has depth */}
      <Palm x={100} y={436} scale={1.05} tone="#1f6b43" />
      <Palm x={1545} y={430} scale={1.15} tone="#1c6240" />
      <Palm x={1290} y={420} scale={0.8} tone="#2a7c4f" />
      <Palm x={880} y={414} scale={0.62} tone="#35895a" />

      {/* The fleet, smallest nearest the headline so the eye runs right */}
      <Sedan x={812} y={436} scale={0.82} />
      <Suv x={1038} y={420} scale={0.95} />
      <Tempo x={1286} y={398} scale={1} />
    </svg>
  );
}

/** A coconut palm: trunk, crown and a few fronds. */
function Palm({ x, y, scale, tone }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 0c-4-42-10-82-4-124" stroke="#6b4a2f" strokeWidth="11" strokeLinecap="round" fill="none" />
      <g fill={tone}>
        <path d="M-4-124c-34-14-62-8-80 12 26-6 48-4 72 8Z" />
        <path d="M-4-124c30-20 60-18 80 2-26-10-50-10-72 2Z" />
        <path d="M-4-124c-20-30-16-58 4-74-6 26-4 50 6 70Z" />
        <path d="M-4-124c-40 4-62 24-66 52 18-24 40-38 70-42Z" />
        <path d="M-4-124c40 0 66 18 74 46-20-24-44-36-74-40Z" />
      </g>
      <circle cx="-2" cy="-118" r="7" fill="#8a5a33" />
    </g>
  );
}

/**
 * The three vehicles.
 *
 * Side elevations rather than three-quarter views: a silhouette a reader
 * recognises instantly beats a perspective drawing that has to be studied,
 * and these sit behind a headline where they are read at a glance.
 */
function Wheels({ front, rear, radius }) {
  return (
    <g>
      {[front, rear].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="0" r={radius} fill="#222835" />
          <circle cx={cx} cy="0" r={radius * 0.52} fill="#c8cfda" />
          <circle cx={cx} cy="0" r={radius * 0.22} fill="#8d97a7" />
        </g>
      ))}
    </g>
  );
}

function Shadow({ width }) {
  return <ellipse cx={width / 2} cy="14" rx={width * 0.52} ry="9" fill="#1d2433" opacity="0.26" />;
}

function Sedan({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shadow width={296} />
      <g transform="translate(0 -20)">
        <path
          d="M8 14c0-14 10-22 26-26l44-10 34-24c10-7 22-10 34-10h50c14 0 27 5 38 14l34 28 36 10c12 3 20 12 20 24v8c0 6-5 10-11 10H19c-6 0-11-4-11-10Z"
          fill="#ffffff"
          stroke="#d4dbe6"
          strokeWidth="2"
        />
        <path d="M112-50h36v38h-66Zm50 0h34c9 0 17 3 24 9l22 29h-80Z" fill="url(#hero-glass)" />
        <path d="M8 6h276" stroke="#dbe2ec" strokeWidth="3" />
        <ellipse cx="22" cy="-2" rx="9" ry="6" fill="#ffd98a" />
        <ellipse cx="276" cy="-2" rx="7" ry="5" fill="#ef6a62" />
      </g>
      <Wheels front={226} rear={76} radius={25} />
    </g>
  );
}

function Suv({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shadow width={318} />
      <g transform="translate(0 -22)">
        <path
          d="M8 12c0-15 9-24 24-28l34-8 26-38c7-10 18-16 30-16h94c13 0 25 6 32 16l26 38 36 8c14 4 22 13 22 28v10c0 6-5 11-11 11H19c-6 0-11-5-11-11Z"
          fill="#ffffff"
          stroke="#d4dbe6"
          strokeWidth="2"
        />
        <path d="M104-66h44v46h-74Zm58 0h46c9 0 17 4 22 12l22 34h-90Z" fill="url(#hero-glass)" />
        <path d="M8 4h294" stroke="#dbe2ec" strokeWidth="3" />
        <rect x="76" y="-6" width="160" height="7" rx="3.5" fill="#e6ebf2" />
        <ellipse cx="24" cy="-6" rx="10" ry="7" fill="#ffd98a" />
        <ellipse cx="292" cy="-6" rx="8" ry="6" fill="#ef6a62" />
      </g>
      <Wheels front={238} rear={82} radius={29} />
    </g>
  );
}

function Tempo({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Shadow width={326} />
      <g transform="translate(0 -24)">
        <path
          d="M10 10c0-8 4-13 12-15l10-3 22-52c5-12 16-20 29-20h190c14 0 25 11 25 25v65c0 7-5 12-12 12H22c-7 0-12-5-12-12Z"
          fill="#ffffff"
          stroke="#d4dbe6"
          strokeWidth="2"
        />
        <path d="M66-62h40v40H49Zm54 0h44v40h-44Zm58 0h44v40h-44Zm58 0h30c7 0 13 6 13 13v27h-43Z" fill="url(#hero-glass)" />
        <rect x="10" y="-4" width="288" height="8" rx="4" fill="#3b7de0" />
        <path d="M10 8h288" stroke="#dbe2ec" strokeWidth="3" />
        <ellipse cx="24" cy="-14" rx="10" ry="7" fill="#ffd98a" />
        <ellipse cx="290" cy="-14" rx="7" ry="6" fill="#ef6a62" />
      </g>
      <Wheels front={244} rear={82} radius={27} />
    </g>
  );
}
