export type StemCategory = 'chem' | 'phys' | 'bio';

export interface StemApparatusItem {
  id: string;
  name: string;
  cat: StemCategory;
  w: number;
  h: number;
  svgInner: string;
}

export const STEM_APPARATUS: StemApparatusItem[] = [
  // ---------------- CHEMISTRY ----------------
  {
    id: 'atom',
    name: 'Atomic Structure',
    cat: 'chem',
    w: 230,
    h: 230,
    svgInner: `
      <defs>
        <radialGradient id="atom-nuc" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stop-color="#7dd3fc"/>
          <stop offset="45%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#0c4a6e"/>
        </radialGradient>
        <radialGradient id="atom-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="atom-e1" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fef9c3"/>
          <stop offset="55%" stop-color="#facc15"/>
          <stop offset="100%" stop-color="#b45309"/>
        </radialGradient>
      </defs>
      <circle cx="115" cy="115" r="96" fill="url(#atom-glow)"/>
      <ellipse cx="115" cy="115" rx="92" ry="32" transform="rotate(-35 115 115)" fill="none" stroke="#0284c7" stroke-width="5.5" stroke-opacity="0.45"/>
      <ellipse cx="115" cy="115" rx="92" ry="32" transform="rotate(-35 115 115)" fill="none" stroke="#7dd3fc" stroke-width="2.5"/>
      <ellipse cx="115" cy="115" rx="92" ry="32" transform="rotate(35 115 115)" fill="none" stroke="#7c3aed" stroke-width="5.5" stroke-opacity="0.45"/>
      <ellipse cx="115" cy="115" rx="92" ry="32" transform="rotate(35 115 115)" fill="none" stroke="#c084fc" stroke-width="2.5"/>
      <ellipse cx="115" cy="115" rx="92" ry="32" transform="rotate(90 115 115)" fill="none" stroke="#059669" stroke-width="5.5" stroke-opacity="0.45"/>
      <ellipse cx="115" cy="115" rx="92" ry="32" transform="rotate(90 115 115)" fill="none" stroke="#34d399" stroke-width="2.5"/>
      <circle cx="115" cy="115" r="25" fill="url(#atom-nuc)" stroke="#e0f2fe" stroke-width="2.5"/>
      <ellipse cx="107" cy="105" rx="9" ry="5" transform="rotate(-25 107 105)" fill="#ffffff" fill-opacity="0.42"/>
      <text x="115" y="121" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="16" fill="#ffffff">+12</text>
      <circle cx="48" cy="68" r="9" fill="url(#atom-e1)" stroke="#ffffff" stroke-width="1.8"/>
      <text x="48" y="72" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="9" fill="#451a03">e⁻</text>
      <circle cx="182" cy="162" r="9" fill="url(#atom-e1)" stroke="#ffffff" stroke-width="1.8"/>
      <text x="182" y="166" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="9" fill="#451a03">e⁻</text>
      <circle cx="115" cy="23" r="9" fill="#fb7185" stroke="#ffffff" stroke-width="1.8"/>
      <text x="115" y="27" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="9" fill="#ffffff">e⁻</text>
    `,
  },
  {
    id: 'beaker',
    name: 'Beaker',
    cat: 'chem',
    w: 210,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="beaker-glass" x1="40" y1="24" x2="170" y2="204" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/>
          <stop offset="45%" stop-color="#bae6fd" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.35"/>
        </linearGradient>
        <linearGradient id="beaker-liq" x1="56" y1="110" x2="156" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.82"/>
          <stop offset="65%" stop-color="#0284c7" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#0369a1" stop-opacity="0.95"/>
        </linearGradient>
      </defs>
      <path d="M54,42 L38,26 L166,26 L166,188 Q166,204 148,204 L72,204 Q54,204 54,188 Z" fill="url(#beaker-glass)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M54,42 L38,26 L166,26 L166,188 Q166,204 148,204 L72,204 Q54,204 54,188 Z" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-linejoin="round"/>
      <ellipse cx="110" cy="26" rx="56" ry="7.5" fill="#e0f2fe" fill-opacity="0.5" stroke="#0369a1" stroke-width="2.5"/>
      <path d="M57,114 Q84,122 110,114 T163,114 L163,188 Q163,200 148,200 L72,200 Q57,200 57,188 Z" fill="url(#beaker-liq)"/>
      <ellipse cx="110" cy="114" rx="53" ry="8" fill="#7fe3ff" fill-opacity="0.72" stroke="#e0f2fe" stroke-width="2"/>
      <circle cx="88" cy="166" r="4.5" fill="#e0f2fe" fill-opacity="0.78"/>
      <circle cx="128" cy="146" r="3.5" fill="#e0f2fe" fill-opacity="0.78"/>
      <circle cx="108" cy="182" r="3" fill="#e0f2fe" fill-opacity="0.78"/>
      <rect x="64" y="42" width="11" height="148" rx="5.5" fill="#ffffff" fill-opacity="0.34"/>
      <line x1="68" y1="68" x2="94" y2="68" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      <line x1="68" y1="92" x2="86" y2="92" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="68" y1="116" x2="94" y2="116" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      <line x1="68" y1="140" x2="86" y2="140" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="68" y1="164" x2="94" y2="164" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      <text x="102" y="72" font-family="sans-serif" font-weight="800" font-size="11" fill="#0f172a">150</text>
      <text x="102" y="168" font-family="sans-serif" font-weight="800" font-size="11" fill="#ffffff">50 mL</text>
    `,
  },
  {
    id: 'conical_flask',
    name: 'Conical Flask',
    cat: 'chem',
    w: 210,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="cflask-glass" x1="40" y1="24" x2="170" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.62"/>
          <stop offset="55%" stop-color="#bae6fd" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.35"/>
        </linearGradient>
        <linearGradient id="cflask-liq" x1="45" y1="130" x2="165" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#34d399" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#059669" stop-opacity="0.95"/>
        </linearGradient>
      </defs>
      <path d="M88,30 L122,30 L122,78 L174,178 Q180,198 158,202 L52,202 Q30,198 36,178 L88,78 Z" fill="url(#cflask-glass)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M88,30 L122,30 L122,78 L174,178 Q180,198 158,202 L52,202 Q30,198 36,178 L88,78 Z" fill="none" stroke="#7dd3fc" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M58,136 Q86,144 105,136 T152,136 L170,178 Q174,195 156,198 L54,198 Q36,195 40,178 Z" fill="url(#cflask-liq)"/>
      <ellipse cx="105" cy="136" rx="47" ry="6.5" fill="#6ee7b7" fill-opacity="0.82" stroke="#ecfdf5" stroke-width="1.8"/>
      <rect x="81" y="21" width="48" height="11" rx="5.5" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/>
      <circle cx="88" cy="170" r="5" fill="#d1fae5" fill-opacity="0.82"/>
      <circle cx="122" cy="158" r="4" fill="#d1fae5" fill-opacity="0.82"/>
      <circle cx="106" cy="184" r="3.5" fill="#d1fae5" fill-opacity="0.82"/>
      <path d="M93,86 L54,178" stroke="#ffffff" stroke-width="7" stroke-opacity="0.38" stroke-linecap="round"/>
      <line x1="126" y1="122" x2="140" y2="122" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="136" y1="150" x2="152" y2="150" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'round_flask',
    name: 'Round Flask',
    cat: 'chem',
    w: 210,
    h: 230,
    svgInner: `
      <defs>
        <radialGradient id="rflask-glass" cx="38%" cy="48%" r="60%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.62"/>
          <stop offset="60%" stop-color="#bae6fd" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.38"/>
        </radialGradient>
        <linearGradient id="rflask-liq" x1="50" y1="138" x2="160" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <path d="M90,26 L120,26 L120,82 A62,62 0 1,1 90,82 Z" fill="url(#rflask-glass)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M47,140 A58,58 0 0,0 163,140 Q135,148 105,140 T47,140 Z" fill="url(#rflask-liq)"/>
      <ellipse cx="105" cy="140" rx="58" ry="8" fill="#7fe3ff" fill-opacity="0.72" stroke="#e0f2fe" stroke-width="2"/>
      <rect x="83" y="18" width="44" height="11" rx="5.5" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/>
      <path d="M62,126 A45,45 0 0,1 86,96" fill="none" stroke="#ffffff" stroke-width="7" stroke-opacity="0.48" stroke-linecap="round"/>
      <circle cx="90" cy="166" r="4.5" fill="#e0f2fe" fill-opacity="0.8"/>
      <circle cx="118" cy="176" r="3.5" fill="#e0f2fe" fill-opacity="0.8"/>
    `,
  },
  {
    id: 'distillation',
    name: 'Distillation Flask',
    cat: 'chem',
    w: 240,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="dist-liq" x1="40" y1="142" x2="152" y2="204" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fde047" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#d97706" stop-opacity="0.94"/>
        </linearGradient>
      </defs>
      <path d="M84,26 L112,26 L112,68 L186,102 L180,114 L112,84 A58,58 0 1,1 84,84 Z" fill="rgba(224,242,254,0.34)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M43,144 A54,54 0 0,0 153,144 Q126,152 98,144 T43,144 Z" fill="url(#dist-liq)"/>
      <ellipse cx="98" cy="144" rx="55" ry="7.5" fill="#fef08a" fill-opacity="0.82" stroke="#ffffff" stroke-width="1.8"/>
      <rect x="78" y="18" width="40" height="11" rx="5" fill="#f97316" stroke="#7c2d12" stroke-width="2.5"/>
      <line x1="98" y1="18" x2="98" y2="112" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      <circle cx="98" cy="112" r="4" fill="#ef4444"/>
      <circle cx="82" cy="166" r="4.5" fill="#fef9c3"/>
      <circle cx="110" cy="174" r="5" fill="#fef9c3"/>
      <circle cx="194" cy="118" r="4" fill="#38bdf8"/>
      <path d="M58,128 A42,42 0 0,1 80,98" fill="none" stroke="#ffffff" stroke-width="6" stroke-opacity="0.45" stroke-linecap="round"/>
    `,
  },
  {
    id: 'u_tube',
    name: 'U-Tube',
    cat: 'chem',
    w: 210,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="utube-liq" x1="56" y1="90" x2="154" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#0369a1"/>
        </linearGradient>
      </defs>
      <path d="M52,28 L52,138 A53,53 0 0,0 158,138 L158,28 L130,28 L130,138 A25,25 0 0,1 80,138 L80,28 Z" fill="rgba(224,242,254,0.34)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M56,110 L76,110 L76,138 A29,29 0 0,0 134,138 L134,84 L154,84 L154,138 A49,49 0 0,1 56,138 Z" fill="url(#utube-liq)"/>
      <ellipse cx="66" cy="110" rx="10" ry="3.2" fill="#7fe3ff"/>
      <ellipse cx="144" cy="84" rx="10" ry="3.2" fill="#7fe3ff"/>
      <line x1="60" y1="42" x2="60" y2="138" stroke="#ffffff" stroke-width="4" stroke-opacity="0.42" stroke-linecap="round"/>
      <line x1="140" y1="42" x2="140" y2="138" stroke="#ffffff" stroke-width="4" stroke-opacity="0.42" stroke-linecap="round"/>
      <line x1="40" y1="84" x2="50" y2="84" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="40" y1="110" x2="50" y2="110" stroke="#0f172a" stroke-width="2.5"/>
    `,
  },
  {
    id: 'test_tube',
    name: 'Test Tube',
    cat: 'chem',
    w: 150,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="tt-liq" x1="50" y1="108" x2="100" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="100%" stop-color="#be123c"/>
        </linearGradient>
      </defs>
      <path d="M50,28 L100,28 L100,170 A25,25 0 0,1 50,170 Z" fill="rgba(224,242,254,0.34)" stroke="#0f172a" stroke-width="4"/>
      <path d="M54,112 L96,112 L96,170 A21,21 0 0,1 54,170 Z" fill="url(#tt-liq)"/>
      <ellipse cx="75" cy="112" rx="21" ry="4.5" fill="#fda4af" stroke="#fff1f2" stroke-width="1.5"/>
      <rect x="42" y="20" width="66" height="11" rx="5.5" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/>
      <rect x="59" y="38" width="7" height="134" rx="3.5" fill="#ffffff" fill-opacity="0.38"/>
      <circle cx="68" cy="146" r="4" fill="#ffe4e6"/>
      <circle cx="82" cy="132" r="3" fill="#ffe4e6"/>
      <circle cx="76" cy="166" r="3.5" fill="#ffe4e6"/>
    `,
  },
  {
    id: 'gas_jar',
    name: 'Gas Jar',
    cat: 'chem',
    w: 190,
    h: 230,
    svgInner: `
      <defs>
        <radialGradient id="gj-gas" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#c084fc" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#7e22ce" stop-opacity="0.1"/>
        </radialGradient>
      </defs>
      <rect x="46" y="44" width="98" height="162" rx="14" fill="rgba(224,242,254,0.32)" stroke="#0f172a" stroke-width="4"/>
      <circle cx="80" cy="118" r="24" fill="url(#gj-gas)"/>
      <circle cx="112" cy="96" r="26" fill="url(#gj-gas)"/>
      <circle cx="98" cy="148" r="22" fill="url(#gj-gas)"/>
      <rect x="34" y="32" width="122" height="14" rx="7" fill="#cbd5e1" stroke="#1e293b" stroke-width="3.5"/>
      <rect x="82" y="20" width="26" height="12" rx="5" fill="#94a3b8" stroke="#1e293b" stroke-width="2.5"/>
      <path d="M95,46 L95,156" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <rect x="54" y="54" width="10" height="140" rx="5" fill="#ffffff" fill-opacity="0.38"/>
    `,
  },
  {
    id: 'acid_buret',
    name: 'Acid Buret',
    cat: 'chem',
    w: 150,
    h: 240,
    svgInner: `
      <rect x="61" y="18" width="28" height="154" rx="5" fill="rgba(224,242,254,0.34)" stroke="#0f172a" stroke-width="3.8"/>
      <rect x="65" y="66" width="20" height="103" fill="rgba(2,132,199,0.78)"/>
      <ellipse cx="75" cy="66" rx="10" ry="3" fill="#7fe3ff"/>
      <path d="M66,172 L71,214 L79,214 L84,172 Z" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>
      <rect x="46" y="177" width="58" height="12" rx="6" fill="#fb923c" stroke="#7c2d12" stroke-width="2.8"/>
      <circle cx="75" cy="183" r="6" fill="#fed7aa" stroke="#7c2d12" stroke-width="2"/>
      <path d="M75,219 C78,225 79,229 75,233 C71,229 72,225 75,219 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1.5"/>
      <line x1="65" y1="42" x2="77" y2="42" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="65" y1="68" x2="80" y2="68" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="65" y1="94" x2="77" y2="94" stroke="#ffffff" stroke-width="2.2"/>
      <line x1="65" y1="120" x2="80" y2="120" stroke="#ffffff" stroke-width="2.2"/>
      <line x1="65" y1="146" x2="77" y2="146" stroke="#ffffff" stroke-width="2.2"/>
    `,
  },
  {
    id: 'funnel',
    name: 'Funnel',
    cat: 'chem',
    w: 200,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="fun-g" x1="28" y1="36" x2="172" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/>
          <stop offset="55%" stop-color="#bae6fd" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.45"/>
        </linearGradient>
      </defs>
      <path d="M26,38 L174,38 L112,126 L112,206 L88,194 L88,126 Z" fill="url(#fun-g)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="44,38 156,38 100,116" fill="#fef3c7" fill-opacity="0.55" stroke="#d97706" stroke-width="1.8" stroke-dasharray="4 3"/>
      <ellipse cx="100" cy="38" rx="74" ry="14" fill="rgba(224,242,254,0.52)" stroke="#0f172a" stroke-width="3.8"/>
      <path d="M46,56 L92,122" stroke="#ffffff" stroke-width="6" stroke-opacity="0.45" stroke-linecap="round"/>
    `,
  },
  {
    id: 'spirit_lamp',
    name: 'Spirit Lamp',
    cat: 'chem',
    w: 210,
    h: 230,
    svgInner: `
      <defs>
        <radialGradient id="sl-flame" cx="50%" cy="62%" r="55%">
          <stop offset="0%" stop-color="#fef9c3"/>
          <stop offset="50%" stop-color="#facc15"/>
          <stop offset="100%" stop-color="#ea580c"/>
        </radialGradient>
        <linearGradient id="sl-brass" x1="90" y1="80" x2="120" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#a16207"/>
        </linearGradient>
      </defs>
      <path d="M105,22 Q128,50 120,76 Q105,90 90,76 Q82,50 105,22 Z" fill="url(#sl-flame)" stroke="#ea580c" stroke-width="2"/>
      <path d="M105,46 Q115,62 111,74 Q105,82 99,74 Q95,62 105,46 Z" fill="#fef9c3"/>
      <path d="M105,64 Q109,72 105,78 Q101,72 105,64 Z" fill="#38bdf8"/>
      <rect x="92" y="80" width="26" height="20" rx="5" fill="url(#sl-brass)" stroke="#451a03" stroke-width="2.5"/>
      <path d="M48,128 L162,128 L179,180 Q181,200 160,202 L50,202 Q29,200 31,180 Z" fill="rgba(224,242,254,0.34)" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M39,158 L171,158 L176,180 Q178,196 158,197 L52,197 Q32,196 34,180 Z" fill="rgba(2,132,199,0.68)"/>
      <ellipse cx="105" cy="158" rx="66" ry="7" fill="#7fe3ff" fill-opacity="0.7"/>
      <path d="M105,100 L105,190" stroke="#e2e8f0" stroke-width="5" stroke-dasharray="6 3" stroke-linecap="round"/>
      <path d="M56,136 L44,178" stroke="#ffffff" stroke-width="6" stroke-opacity="0.4" stroke-linecap="round"/>
    `,
  },
  {
    id: 'tripod',
    name: 'Tripod Stand',
    cat: 'chem',
    w: 220,
    h: 210,
    svgInner: `
      <ellipse cx="110" cy="52" rx="74" ry="18" fill="#334155" stroke="#0f172a" stroke-width="4"/>
      <ellipse cx="110" cy="52" rx="50" ry="11" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
      <line x1="72" y1="52" x2="148" y2="52" stroke="#64748b" stroke-width="1.6"/>
      <line x1="84" y1="45" x2="136" y2="59" stroke="#64748b" stroke-width="1.5"/>
      <line x1="84" y1="59" x2="136" y2="45" stroke="#64748b" stroke-width="1.5"/>
      <line x1="56" y1="62" x2="32" y2="188" stroke="#475569" stroke-width="11" stroke-linecap="round"/>
      <line x1="56" y1="62" x2="32" y2="188" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      <line x1="164" y1="62" x2="188" y2="188" stroke="#475569" stroke-width="11" stroke-linecap="round"/>
      <line x1="164" y1="62" x2="188" y2="188" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      <line x1="110" y1="66" x2="110" y2="194" stroke="#475569" stroke-width="10" stroke-linecap="round"/>
      <line x1="110" y1="66" x2="110" y2="194" stroke="#e2e8f0" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="32" cy="188" r="7" fill="#0f172a"/>
      <circle cx="188" cy="188" r="7" fill="#0f172a"/>
      <circle cx="110" cy="194" r="6.5" fill="#0f172a"/>
    `,
  },

  // ---------------- PHYSICS ----------------
  {
    id: 'voltmeter',
    name: 'Voltmeter',
    cat: 'phys',
    w: 220,
    h: 220,
    svgInner: `
      <defs>
        <linearGradient id="vm-case" x1="24" y1="24" x2="196" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <rect x="24" y="22" width="172" height="174" rx="20" fill="url(#vm-case)" stroke="#1e293b" stroke-width="5"/>
      <rect x="36" y="34" width="148" height="100" rx="12" fill="#ffffff" stroke="#334155" stroke-width="3"/>
      <path d="M52,120 A58,58 0 0,1 168,120" fill="none" stroke="#0284c7" stroke-width="3"/>
      <line x1="56" y1="114" x2="64" y2="116" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="76" y1="78" x2="82" y2="85" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="110" y1="62" x2="110" y2="72" stroke="#0f172a" stroke-width="2.8"/>
      <line x1="144" y1="78" x2="138" y2="85" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="164" y1="114" x2="156" y2="116" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="110" y1="122" x2="148" y2="80" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="110" cy="122" r="8" fill="#0f172a" stroke="#cbd5e1" stroke-width="2"/>
      <text x="110" y="102" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#0f172a">V</text>
      <circle cx="68" cy="164" r="12" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>
      <text x="68" y="169" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="#ffffff">+</text>
      <circle cx="152" cy="164" r="12" fill="#0f172a" stroke="#475569" stroke-width="3"/>
      <text x="152" y="168" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="16" fill="#ffffff">-</text>
    `,
  },
  {
    id: 'ammeter',
    name: 'Ammeter',
    cat: 'phys',
    w: 220,
    h: 220,
    svgInner: `
      <defs>
        <linearGradient id="am-case" x1="24" y1="24" x2="196" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e0f2fe"/>
          <stop offset="100%" stop-color="#60a5fa"/>
        </linearGradient>
      </defs>
      <rect x="24" y="22" width="172" height="174" rx="20" fill="url(#am-case)" stroke="#1e3a8a" stroke-width="5"/>
      <rect x="36" y="34" width="148" height="100" rx="12" fill="#ffffff" stroke="#1e3a8a" stroke-width="3"/>
      <path d="M52,120 A58,58 0 0,1 168,120" fill="none" stroke="#2563eb" stroke-width="3"/>
      <line x1="110" y1="62" x2="110" y2="72" stroke="#1e3a8a" stroke-width="2.8"/>
      <line x1="76" y1="78" x2="82" y2="85" stroke="#1e3a8a" stroke-width="2.5"/>
      <line x1="144" y1="78" x2="138" y2="85" stroke="#1e3a8a" stroke-width="2.5"/>
      <line x1="110" y1="122" x2="74" y2="80" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="110" cy="122" r="8" fill="#0f172a" stroke="#cbd5e1" stroke-width="2"/>
      <text x="110" y="102" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#1e3a8a">A</text>
      <circle cx="68" cy="164" r="12" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>
      <text x="68" y="169" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="#ffffff">+</text>
      <circle cx="152" cy="164" r="12" fill="#0f172a" stroke="#1e3a8a" stroke-width="3"/>
      <text x="152" y="168" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="16" fill="#ffffff">-</text>
    `,
  },
  {
    id: 'bulb',
    name: 'Glowing Bulb',
    cat: 'phys',
    w: 200,
    h: 230,
    svgInner: `
      <defs>
        <radialGradient id="bulb-g" cx="44%" cy="38%" r="58%">
          <stop offset="0%" stop-color="#fef9c3"/>
          <stop offset="50%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </radialGradient>
      </defs>
      <circle cx="100" cy="92" r="64" fill="#fde047" fill-opacity="0.22"/>
      <path d="M56,120 A54,54 0 1,1 144,120 Q130,136 126,152 L74,152 Q70,136 56,120 Z" fill="url(#bulb-g)" stroke="#92400e" stroke-width="3.8"/>
      <ellipse cx="78" cy="68" rx="14" ry="8" transform="rotate(-30 78 68)" fill="#ffffff" fill-opacity="0.58"/>
      <path d="M84,152 L88,104 L94,114 L100,102 L106,114 L112,104 L116,152" fill="none" stroke="#92400e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
      <rect x="74" y="152" width="52" height="36" rx="7" fill="#cbd5e1" stroke="#334155" stroke-width="3.5"/>
      <line x1="74" y1="164" x2="126" y2="164" stroke="#475569" stroke-width="3"/>
      <line x1="74" y1="176" x2="126" y2="176" stroke="#475569" stroke-width="3"/>
      <path d="M86,188 L114,188 L108,200 L92,200 Z" fill="#334155"/>
      <line x1="100" y1="12" x2="100" y2="26" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="20" y1="92" x2="34" y2="92" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="166" y1="92" x2="180" y2="92" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="38" y1="36" x2="50" y2="48" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="162" y1="36" x2="150" y2="48" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'battery',
    name: 'Battery Cell',
    cat: 'phys',
    w: 230,
    h: 190,
    svgInner: `
      <defs>
        <linearGradient id="bat-body" x1="30" y1="54" x2="200" y2="158" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#334155"/>
          <stop offset="50%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <rect x="54" y="34" width="32" height="22" rx="5" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>
      <rect x="144" y="34" width="32" height="22" rx="5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="3"/>
      <rect x="30" y="54" width="170" height="106" rx="16" fill="url(#bat-body)" stroke="#94a3b8" stroke-width="4"/>
      <rect x="34" y="58" width="162" height="18" rx="10" fill="#475569" fill-opacity="0.55"/>
      <text x="70" y="108" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" fill="#fca5a5">+</text>
      <text x="160" y="108" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="34" fill="#7fe3ff">-</text>
      <rect x="74" y="118" width="82" height="26" rx="8" fill="#0284c7" fill-opacity="0.3" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="115" y="136" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="#f8fafc">12V DC</text>
    `,
  },
  {
    id: 'magnet',
    name: 'Bar Magnet',
    cat: 'phys',
    w: 250,
    h: 150,
    svgInner: `
      <defs>
        <linearGradient id="mag-n" x1="25" y1="42" x2="125" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="45%" stop-color="#ef4444"/>
          <stop offset="100%" stop-color="#991b1b"/>
        </linearGradient>
        <linearGradient id="mag-s" x1="125" y1="42" x2="225" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#60a5fa"/>
          <stop offset="45%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#1e3a8a"/>
        </linearGradient>
      </defs>
      <path d="M56,42 C85,12 165,12 194,42" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="5 4"/>
      <path d="M56,108 C85,138 165,138 194,108" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="5 4"/>
      <rect x="26" y="42" width="99" height="66" rx="8" fill="url(#mag-n)" stroke="#ffffff" stroke-width="3"/>
      <rect x="125" y="42" width="99" height="66" rx="8" fill="url(#mag-s)" stroke="#ffffff" stroke-width="3"/>
      <rect x="32" y="46" width="186" height="12" rx="4" fill="#ffffff" fill-opacity="0.22"/>
      <text x="75" y="86" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="32" fill="#ffffff">N</text>
      <text x="175" y="86" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="32" fill="#ffffff">S</text>
    `,
  },
  {
    id: 'prism',
    name: 'Glass Prism',
    cat: 'phys',
    w: 250,
    h: 210,
    svgInner: `
      <defs>
        <linearGradient id="pr-face" x1="60" y1="30" x2="190" y2="176" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.72"/>
          <stop offset="50%" stop-color="#7dd3fc" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.48"/>
        </linearGradient>
      </defs>
      <line x1="12" y1="122" x2="88" y2="96" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="12" y1="122" x2="88" y2="96" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>
      <polygon points="122,22 192,174 52,174" fill="url(#pr-face)" stroke="#0369a1" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="122,22 142,174 52,174" fill="#ffffff" fill-opacity="0.18"/>
      <line x1="88" y1="96" x2="152" y2="86" stroke="#fef08a" stroke-width="2.5" stroke-opacity="0.8"/>
      <line x1="152" y1="86" x2="236" y2="66" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
      <line x1="155" y1="92" x2="236" y2="82" stroke="#f97316" stroke-width="3.8" stroke-linecap="round"/>
      <line x1="158" y1="98" x2="236" y2="98" stroke="#facc15" stroke-width="3.8" stroke-linecap="round"/>
      <line x1="161" y1="104" x2="236" y2="114" stroke="#10d47a" stroke-width="3.8" stroke-linecap="round"/>
      <line x1="164" y1="110" x2="236" y2="132" stroke="#3b82f6" stroke-width="3.8" stroke-linecap="round"/>
      <line x1="167" y1="116" x2="236" y2="152" stroke="#a855f7" stroke-width="4" stroke-linecap="round"/>
    `,
  },
  {
    id: 'lens_optics',
    name: 'Optics Lens',
    cat: 'phys',
    w: 250,
    h: 200,
    svgInner: `
      <defs>
        <linearGradient id="lo-glass" x1="90" y1="22" x2="160" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.72"/>
          <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.58"/>
        </linearGradient>
      </defs>
      <line x1="12" y1="100" x2="238" y2="100" stroke="#64748b" stroke-width="2.5" stroke-dasharray="7 4"/>
      <path d="M125,20 Q162,100 125,180 Q88,100 125,20 Z" fill="url(#lo-glass)" stroke="#0369a1" stroke-width="4"/>
      <path d="M112,48 Q104,100 112,152" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-opacity="0.55" stroke-linecap="round"/>
      <line x1="20" y1="56" x2="125" y2="56" stroke="#f59e0b" stroke-width="3.8"/>
      <line x1="125" y1="56" x2="226" y2="120" stroke="#f59e0b" stroke-width="3.8"/>
      <line x1="20" y1="144" x2="125" y2="144" stroke="#ef4444" stroke-width="3.8"/>
      <line x1="125" y1="144" x2="226" y2="80" stroke="#ef4444" stroke-width="3.8"/>
      <circle cx="58" cy="100" r="5" fill="#0284c7" stroke="#ffffff" stroke-width="2"/>
      <text x="58" y="122" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="#0369a1">F₁</text>
      <circle cx="195" cy="100" r="6" fill="#e11d48" stroke="#ffffff" stroke-width="2"/>
      <text x="195" y="124" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="15" fill="#e11d48">F₂</text>
    `,
  },
  {
    id: 'pulley',
    name: 'Pulley System',
    cat: 'phys',
    w: 210,
    h: 230,
    svgInner: `
      <rect x="64" y="8" width="82" height="10" rx="5" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="105" y1="18" x2="105" y2="74" stroke="#64748b" stroke-width="7" stroke-linecap="round"/>
      <line x1="65" y1="74" x2="65" y2="162" stroke="#f59e0b" stroke-width="5"/>
      <line x1="145" y1="74" x2="145" y2="146" stroke="#f59e0b" stroke-width="5"/>
      <circle cx="105" cy="74" r="40" fill="#334155" stroke="#0f172a" stroke-width="4"/>
      <circle cx="105" cy="74" r="30" fill="#64748b" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="105" cy="74" r="11" fill="#facc15" stroke="#854d0e" stroke-width="2.5"/>
      <rect x="43" y="160" width="44" height="44" rx="8" fill="#0284c7" stroke="#0c4a6e" stroke-width="3.2"/>
      <rect x="123" y="144" width="44" height="44" rx="8" fill="#e11d48" stroke="#881337" stroke-width="3.2"/>
      <text x="65" y="188" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="15" fill="#ffffff">m₁</text>
      <text x="145" y="172" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="15" fill="#ffffff">m₂</text>
    `,
  },

  // ---------------- BIOLOGY ----------------
  {
    id: 'microscope',
    name: 'Microscope',
    cat: 'bio',
    w: 210,
    h: 230,
    svgInner: `
      <defs>
        <linearGradient id="mic-tube" x1="70" y1="24" x2="120" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#7dd3fc"/>
          <stop offset="50%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#0c4a6e"/>
        </linearGradient>
      </defs>
      <rect x="44" y="188" width="122" height="20" rx="9" fill="#334155" stroke="#0f172a" stroke-width="3.5"/>
      <path d="M136,188 Q168,120 124,62" fill="none" stroke="#475569" stroke-width="16" stroke-linecap="round"/>
      <path d="M136,188 Q168,120 124,62" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
      <rect x="78" y="26" width="32" height="80" rx="7" transform="rotate(-20 94 66)" fill="url(#mic-tube)" stroke="#0f172a" stroke-width="3.2"/>
      <rect x="78" y="16" width="24" height="14" rx="4" transform="rotate(-20 90 23)" fill="#0f172a"/>
      <rect x="48" y="134" width="84" height="12" rx="5" fill="#1e293b" stroke="#cbd5e1" stroke-width="2.5"/>
      <rect x="64" y="129" width="46" height="5" rx="2" fill="#bae6fd"/>
      <circle cx="132" cy="112" r="13" fill="#facc15" stroke="#78350f" stroke-width="3"/>
      <circle cx="132" cy="112" r="5" fill="#78350f"/>
      <ellipse cx="94" cy="172" rx="22" ry="7" fill="#7fe3ff" stroke="#0369a1" stroke-width="2.8"/>
    `,
  },
  {
    id: 'plant_cell',
    name: 'Plant Cell',
    cat: 'bio',
    w: 240,
    h: 210,
    svgInner: `
      <defs>
        <radialGradient id="pc-nuc" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#d8b4fe"/>
          <stop offset="60%" stop-color="#9333ea"/>
          <stop offset="100%" stop-color="#581c87"/>
        </radialGradient>
        <linearGradient id="pc-vac" x1="100" y1="80" x2="190" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.82"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.62"/>
        </linearGradient>
      </defs>
      <polygon points="54,22 186,22 222,105 186,188 54,188 18,105" fill="#dcfce7" fill-opacity="0.42" stroke="#15803d" stroke-width="8" stroke-linejoin="round"/>
      <polygon points="62,33 178,33 208,105 178,177 62,177 32,105" fill="#bbf7d0" fill-opacity="0.45" stroke="#22c55e" stroke-width="3"/>
      <ellipse cx="144" cy="112" rx="46" ry="34" fill="url(#pc-vac)" stroke="#0284c7" stroke-width="3"/>
      <ellipse cx="132" cy="98" rx="16" ry="6" transform="rotate(-15 132 98)" fill="#ffffff" fill-opacity="0.45"/>
      <circle cx="76" cy="84" r="24" fill="url(#pc-nuc)" stroke="#3b0764" stroke-width="3"/>
      <circle cx="76" cy="84" r="9" fill="#3b0764"/>
      <ellipse cx="74" cy="146" rx="17" ry="9" transform="rotate(-14 74 146)" fill="#16a34a" stroke="#14532d" stroke-width="2"/>
      <line x1="64" y1="146" x2="84" y2="146" stroke="#bbf7d0" stroke-width="2"/>
      <ellipse cx="164" cy="56" rx="17" ry="9" transform="rotate(14 164 56)" fill="#16a34a" stroke="#14532d" stroke-width="2"/>
      <line x1="154" y1="56" x2="174" y2="56" stroke="#bbf7d0" stroke-width="2"/>
      <ellipse cx="116" cy="160" rx="15" ry="8" fill="#f97316" stroke="#7c2d12" stroke-width="2"/>
      <path d="M106,160 Q111,156 116,160 T126,160" fill="none" stroke="#fef3c7" stroke-width="1.8"/>
    `,
  },
  {
    id: 'heart',
    name: 'Human Heart',
    cat: 'bio',
    w: 220,
    h: 230,
    svgInner: `
      <defs>
        <radialGradient id="ht-musc" cx="42%" cy="38%" r="62%">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="55%" stop-color="#e11d48"/>
          <stop offset="100%" stop-color="#881337"/>
        </radialGradient>
      </defs>
      <path d="M74,26 L74,72" stroke="#2563eb" stroke-width="16" stroke-linecap="round"/>
      <path d="M74,26 L74,72" stroke="#60a5fa" stroke-width="5" stroke-linecap="round"/>
      <path d="M110,66 C110,32 134,24 148,38 C158,48 152,66 142,74" fill="none" stroke="#dc2626" stroke-width="15" stroke-linecap="round"/>
      <line x1="118" y1="30" x2="114" y2="14" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
      <line x1="134" y1="26" x2="136" y2="10" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
      <path d="M104,64 C66,46 36,80 48,128 C58,168 98,196 114,206 C134,194 170,154 172,106 C174,66 138,44 104,64 Z" fill="url(#ht-musc)" stroke="#4c0519" stroke-width="3.8"/>
      <path d="M106,68 Q112,130 114,198" fill="none" stroke="#4c0519" stroke-width="4" stroke-linecap="round"/>
      <path d="M62,106 Q104,114 152,100" fill="none" stroke="#fda4af" stroke-width="3.5" stroke-dasharray="6 4"/>
      <path d="M114,124 Q134,140 144,164" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="78" cy="86" rx="12" ry="7" transform="rotate(-24 78 86)" fill="#ffffff" fill-opacity="0.28"/>
    `,
  },
  {
    id: 'dna',
    name: 'DNA Helix',
    cat: 'bio',
    w: 180,
    h: 240,
    svgInner: `
      <line x1="60" y1="42" x2="120" y2="42" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>
      <line x1="60" y1="68" x2="120" y2="68" stroke="#10d47a" stroke-width="5" stroke-linecap="round"/>
      <line x1="60" y1="96" x2="120" y2="96" stroke="#a855f7" stroke-width="5" stroke-linecap="round"/>
      <line x1="60" y1="144" x2="120" y2="144" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>
      <line x1="60" y1="170" x2="120" y2="170" stroke="#10d47a" stroke-width="5" stroke-linecap="round"/>
      <line x1="60" y1="198" x2="120" y2="198" stroke="#a855f7" stroke-width="5" stroke-linecap="round"/>
      <line x1="90" y1="36" x2="90" y2="104" stroke="#ffffff" stroke-width="2" stroke-dasharray="2 24"/>
      <path d="M46,20 C134,54 134,94 46,120 C134,146 134,186 46,220" fill="none" stroke="#0369a1" stroke-width="11" stroke-linecap="round"/>
      <path d="M46,20 C134,54 134,94 46,120 C134,146 134,186 46,220" fill="none" stroke="#38bdf8" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M134,20 C46,54 46,94 134,120 C46,146 46,186 134,220" fill="none" stroke="#9f1239" stroke-width="11" stroke-linecap="round"/>
      <path d="M134,20 C46,54 46,94 134,120 C46,146 46,186 134,220" fill="none" stroke="#fb7185" stroke-width="5.5" stroke-linecap="round"/>
    `,
  },
];

export async function renderStemItemToDataUrl(item: StemApparatusItem): Promise<string> {
  const scale = 3;
  const w = item.w * scale;
  const h = item.h * scale;
  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.w} ${item.h}" width="${w}" height="${h}">${item.svgInner}</svg>`;
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = blobUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx && img) {
      ctx.drawImage(img, 0, 0, w, h);
    }
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/**
 * Strips light paper / scanned page background cleanly from a photo or snipped book diagram,
 * converting dark printed ink into high-contrast chalk-white (dark/green board) or crisp obsidian ink (white/cream board).
 */
export async function cleanBookPhotoToBoard(src: string, darkBoard: boolean): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Image load failed'));
    im.src = src;
  });

  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 300) * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Estimate average paper background luminance from top 25% brightest pixels
  let sumLum = 0;
  let sampleCount = 0;
  const step = Math.max(4, Math.floor((d.length / 4) / 4000) * 4);
  for (let i = 0; i < d.length; i += step) {
    if (d[i + 3] < 40) continue;
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sumLum += lum;
    sampleCount++;
  }
  const avgLum = sampleCount > 0 ? sumLum / sampleCount : 200;
  const paperThreshold = Math.max(145, Math.min(235, avgLum - 18));

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 20) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);

    // Strip neutral light/grey paper background
    if (lum >= paperThreshold && sat < 44) {
      d[i + 3] = 0;
      continue;
    }

    // Soft feathering near paper threshold
    const edgeBand = paperThreshold - 28;
    if (lum > edgeBand && sat < 40) {
      const keep = Math.max(0, Math.min(1, (paperThreshold - lum) / 28));
      d[i + 3] = Math.round(a * keep);
    }

    // Dark neutral ink -> invert to clean chalk white when board is dark/green
    if (darkBoard && sat < 45 && lum < 145) {
      const crisp = Math.min(255, Math.round(255 - lum * 0.65));
      d[i] = crisp;
      d[i + 1] = crisp;
      d[i + 2] = Math.min(255, crisp + 4);
    } else if (!darkBoard && sat < 45 && lum < 145) {
      const deep = Math.max(10, Math.round(lum * 0.55));
      d[i] = deep;
      d[i + 1] = deep;
      d[i + 2] = deep;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}
