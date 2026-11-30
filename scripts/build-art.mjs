// Generates the sticker artwork sold in the shop. Flat vector, print-shop palette,
// 1994 boom-bap iconography. Each SVG is a standalone die-cut design.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "public", "assets", "stickers");
mkdirSync(OUT, { recursive: true });

const C = {
  ink: "#12100E",
  paper: "#F2E8D2",
  orange: "#FF4A17",
  yellow: "#FFD23F",
  pink: "#FF3E8F",
  cyan: "#1FD1C7",
  lime: "#B8F02A",
  purple: "#6B46C1",
  gold: "#E9B23C",
  red: "#E4322B",
  blue: "#2B4BD8",
};

const BLACK = `font-family="Arial Black, Arial, sans-serif" font-weight="900"`;
const IMPACT = `font-family="Impact, Haettenschweiler, Arial Narrow, sans-serif"`;
const MONO = `font-family="Courier New, monospace" font-weight="700"`;

const wrap = (body, { w = 400, h = 400 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">${body}</svg>`;

const text = (x, y, size, fill, extra, body) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${body}</text>`;

const halftone = (id, color, size = 6, opacity = 0.35) => `
  <pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
    <circle cx="${size / 2}" cy="${size / 2}" r="${size / 5}" fill="${color}" opacity="${opacity}"/>
  </pattern>`;

const star = (cx, cy, outer, inner, points = 5) => {
  const p = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / points) * i - Math.PI / 2;
    p.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return p.join(" ");
};

const designs = {
  "boom-bap": () => wrap(`
    <defs>${halftone("ht1", C.ink, 7, 0.18)}</defs>
    <g transform="rotate(-4 200 200)">
      <rect x="34" y="106" width="332" height="204" rx="16" fill="${C.ink}"/>
      <rect x="34" y="106" width="332" height="204" rx="16" fill="url(#ht1)"/>
      <rect x="52" y="124" width="296" height="118" rx="4" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>
      <rect x="52" y="124" width="296" height="27" fill="${C.orange}"/>
      ${text(200, 144, 15, C.ink, `text-anchor="middle" letter-spacing="4" ${MONO}`, "MAKEMERCH TAPES")}
      ${text(200, 190, 46, C.ink, `text-anchor="middle" letter-spacing="-1" ${BLACK}`, "BOOM BAP")}
      ${text(200, 214, 14, C.ink, `text-anchor="middle" letter-spacing="3" ${MONO}`, "DEMO · SIDE A · 1994")}
      <g>
        <circle cx="124" cy="268" r="27" fill="${C.ink}"/><circle cx="124" cy="268" r="19" fill="${C.paper}"/>
        <g stroke="${C.ink}" stroke-width="4"><path d="M124 251v34M107 268h34M112 256l24 24M136 256l-24 24"/></g>
        <circle cx="276" cy="268" r="27" fill="${C.ink}"/><circle cx="276" cy="268" r="19" fill="${C.paper}"/>
        <g stroke="${C.ink}" stroke-width="4"><path d="M276 251v34M259 268h34M264 256l24 24M288 256l-24 24"/></g>
      </g>
      <rect x="150" y="248" width="100" height="58" rx="6" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>
      <circle cx="172" cy="277" r="9" fill="${C.ink}"/><circle cx="228" cy="277" r="9" fill="${C.ink}"/>
      <path d="M166 292h68" stroke="${C.ink}" stroke-width="5"/>
      <circle cx="52" cy="296" r="5" fill="${C.yellow}"/><circle cx="348" cy="296" r="5" fill="${C.yellow}"/>
    </g>
    ${text(200, 358, 22, C.ink, `text-anchor="middle" letter-spacing="6" ${BLACK}`, "TURN IT UP")}
  `),

  "45-rpm": () => wrap(`
    <g transform="rotate(6 200 200)">
      <circle cx="200" cy="196" r="172" fill="${C.ink}"/>
      <g fill="none" stroke="#2E2A26" stroke-width="2">
        ${[158, 148, 138, 128, 118, 108, 98].map((r) => `<circle cx="200" cy="196" r="${r}"/>`).join("")}
      </g>
      <g fill="none" stroke="${C.ink}" stroke-width="3">
        <circle cx="200" cy="196" r="163" stroke="${C.ink}" stroke-opacity=".05"/>
      </g>
      <circle cx="200" cy="196" r="74" fill="${C.orange}"/>
      <circle cx="200" cy="196" r="74" fill="none" stroke="${C.paper}" stroke-width="4"/>
      <path d="M200 122a74 74 0 0 1 64 37" fill="none" stroke="${C.paper}" stroke-width="5"/>
      ${text(200, 186, 30, C.paper, `text-anchor="middle" letter-spacing="1" ${BLACK}`, "45")}
      ${text(200, 212, 13, C.paper, `text-anchor="middle" letter-spacing="3" ${MONO}`, "RPM · SIDE A")}
      <circle cx="200" cy="196" r="8" fill="${C.paper}"/>
      <g transform="rotate(-12 306 82)">
        <rect x="236" y="58" width="128" height="46" rx="4" fill="${C.yellow}" stroke="${C.ink}" stroke-width="5"/>
        ${text(300, 88, 19, C.ink, `text-anchor="middle" letter-spacing="1" ${BLACK}`, "GOLD ERA")}
      </g>
      <path d="M92 300c22 14 54 20 84 16" fill="none" stroke="${C.paper}" stroke-width="4" stroke-dasharray="2 8"/>
    </g>
    ${text(200, 382, 15, C.ink, `text-anchor="middle" letter-spacing="5" ${MONO}`, "ORIGINAL PRESSING")}
  `),

  boombox: () => wrap(`
    <g transform="rotate(-3 200 200)">
      <path d="M96 118h208" stroke="${C.ink}" stroke-width="18" stroke-linecap="round"/>
      <path d="M96 118v14M304 118v14" stroke="${C.ink}" stroke-width="18" stroke-linecap="round"/>
      <rect x="28" y="128" width="344" height="198" rx="22" fill="${C.ink}"/>
      <rect x="44" y="144" width="312" height="166" rx="12" fill="#1E1B17" stroke="${C.orange}" stroke-width="4"/>
      <g>
        <circle cx="112" cy="228" r="54" fill="${C.ink}" stroke="${C.orange}" stroke-width="6"/>
        <circle cx="112" cy="228" r="38" fill="none" stroke="#4A443C" stroke-width="3"/>
        <circle cx="112" cy="228" r="22" fill="${C.paper}"/><circle cx="112" cy="228" r="8" fill="${C.ink}"/>
        <circle cx="288" cy="228" r="54" fill="${C.ink}" stroke="${C.orange}" stroke-width="6"/>
        <circle cx="288" cy="228" r="38" fill="none" stroke="#4A443C" stroke-width="3"/>
        <circle cx="288" cy="228" r="22" fill="${C.paper}"/><circle cx="288" cy="228" r="8" fill="${C.ink}"/>
      </g>
      <rect x="168" y="166" width="64" height="52" rx="4" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>
      <circle cx="186" cy="192" r="9" fill="${C.ink}"/><circle cx="214" cy="192" r="9" fill="${C.ink}"/>
      <path d="M176 205h48" stroke="${C.ink}" stroke-width="4"/>
      <g fill="${C.yellow}">
        <rect x="170" y="232" width="8" height="22" rx="2"/><rect x="184" y="238" width="8" height="16" rx="2"/>
        <rect x="198" y="226" width="8" height="28" rx="2"/><rect x="212" y="236" width="8" height="18" rx="2"/>
        <rect x="226" y="242" width="8" height="12" rx="2"/>
      </g>
      <g stroke="${C.ink}" stroke-width="3" fill="${C.paper}">
        <circle cx="176" cy="282" r="9"/><circle cx="224" cy="282" r="9"/>
      </g>
      <path d="M304 140 336 74" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="337" cy="70" r="7" fill="${C.yellow}"/>
      ${text(200, 312, 11, C.paper, `text-anchor="middle" letter-spacing="5" ${MONO}`, "MAKEMERCH SOUND SYSTEM")}
      <g transform="translate(46,296)"><rect width="46" height="16" rx="3" fill="${C.orange}"/>
      ${text(23, 12, 10, C.ink, `text-anchor="middle" letter-spacing="1" ${MONO}`, "BASS")}</g>
    </g>
  `),

  chain: () => {
    const links = [];
    for (let i = 0; i <= 13; i++) {
      const a = Math.PI * (1.09 + i * 0.062);
      const x = 200 + Math.cos(a) * 132;
      const y = 208 + Math.sin(a) * 132;
      const rot = (a * 180) / Math.PI + 90;
      links.push(
        `<rect x="${(x - 13).toFixed(1)}" y="${(y - 21).toFixed(1)}" width="26" height="42" rx="13" fill="none" stroke="${C.gold}" stroke-width="9" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`
      );
    }
    return wrap(`
      <g transform="rotate(3 200 200)">
        <path d="M54 250 C 62 104, 338 104, 346 250" fill="none" stroke="${C.ink}" stroke-width="16" stroke-opacity=".35"/>
        ${links.join("")}
        <path d="M200 118v34" stroke="${C.gold}" stroke-width="9"/>
        <circle cx="200" cy="292" r="72" fill="${C.gold}" stroke="${C.ink}" stroke-width="10"/>
        <circle cx="200" cy="292" r="58" fill="none" stroke="${C.ink}" stroke-width="3"/>
        <path d="M212 250l-26 44h20l-14 38 40-50h-22l16-32z" fill="${C.ink}"/>
        <text x="200" y="382" text-anchor="middle" font-size="16" letter-spacing="7" fill="${C.ink}" ${MONO}>CHAIN SNATCHER</text>
      </g>
    `);
  },

  spray: () => wrap(`
    <g transform="rotate(-8 200 200)">
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${300 + (i % 3) * 22 + (i > 4 ? 10 : 0)}" cy="${128 + Math.floor(i / 3) * 24}" r="${7 - (i % 3)}" fill="${C.cyan}"/>`).join("")}
      <rect x="140" y="146" width="122" height="186" rx="14" fill="${C.pink}" stroke="${C.ink}" stroke-width="9"/>
      <path d="M140 178c0-18 14-32 32-32h58c18 0 32 14 32 32v10h-122z" fill="${C.ink}"/>
      <rect x="170" y="96" width="62" height="52" rx="8" fill="${C.ink}"/>
      <rect x="188" y="78" width="26" height="20" rx="4" fill="${C.paper}" stroke="${C.ink}" stroke-width="5"/>
      <rect x="154" y="196" width="94" height="86" rx="3" fill="${C.paper}"/>
      ${text(201, 236, 34, C.ink, `text-anchor="middle" letter-spacing="-1" ${BLACK}`, "FRESH")}
      ${text(201, 258, 11, C.ink, `text-anchor="middle" letter-spacing="2" ${MONO}`, "AEROSOL 400ML")}
      <path d="M166 292h70M166 304h44" stroke="${C.ink}" stroke-width="5"/>
      <rect x="150" y="316" width="102" height="8" fill="${C.ink}"/>
      <path d="M262 200c14-24 18-40 18-56" stroke="${C.ink}" stroke-width="4" stroke-dasharray="2 6" fill="none"/>
    </g>
    ${text(200, 376, 18, C.ink, `text-anchor="middle" letter-spacing="4" ${BLACK}`, "SHAKE WELL")}
  `),

  crown: () => wrap(`
    <g transform="rotate(-3 200 200)">
      <path d="M96 250V148l52 44 52-74 52 74 52-44v102z" fill="${C.gold}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/>
      <rect x="96" y="250" width="208" height="40" rx="4" fill="${C.gold}" stroke="${C.ink}" stroke-width="10"/>
      <circle cx="200" cy="196" r="9" fill="${C.pink}"/>
      <circle cx="148" cy="216" r="8" fill="${C.cyan}"/><circle cx="252" cy="216" r="8" fill="${C.cyan}"/>
      <path d="M96 250h208" stroke="${C.ink}" stroke-width="4"/>
      <g transform="translate(70 306)">
        <rect width="260" height="46" rx="3" fill="${C.ink}"/>
        ${text(130, 31, 21, C.paper, `text-anchor="middle" letter-spacing="2" ${BLACK}`, "KING OF THE CITY")}
      </g>
      ${[[74, 118], [326, 118], [200, 88]].map(([x, y]) => `<path d="M${x} ${y}v22M${x - 11} ${y + 11}h22" stroke="${C.ink}" stroke-width="4"/>`).join("")}
    </g>
  `),

  mic: () => wrap(`
    <g transform="rotate(18 200 200)">
      <circle cx="200" cy="128" r="62" fill="#3A342C" stroke="${C.ink}" stroke-width="10"/>
      <path d="M138 128h124M200 66v124M156 84l88 88M244 84l-88 88" stroke="${C.ink}" stroke-width="3" opacity=".7"/>
      <rect x="168" y="186" width="64" height="16" fill="${C.orange}" stroke="${C.ink}" stroke-width="6"/>
      <path d="M174 202h52l-7 84h-38z" fill="#2B2722" stroke="${C.ink}" stroke-width="8"/>
      <rect x="180" y="286" width="40" height="16" rx="4" fill="${C.ink}"/>
      <path d="M200 302c0 22 46 18 46 44s-40 22-40 8" fill="none" stroke="${C.ink}" stroke-width="7"/>
      ${text(200, 376, 13, C.ink, `text-anchor="middle" letter-spacing="6" ${MONO}`, "CHECK ONE TWO")}
    </g>
  `),

  ticket: () => wrap(`
    <defs>
      <mask id="notch">
        <rect width="400" height="400" fill="#fff"/>
        <circle cx="264" cy="128" r="16" fill="#000"/>
        <circle cx="264" cy="272" r="16" fill="#000"/>
      </mask>
    </defs>
    <g transform="rotate(-5 200 200)" mask="url(#notch)">
      <rect x="40" y="128" width="320" height="144" rx="8" fill="${C.paper}" stroke="${C.ink}" stroke-width="9"/>
      <rect x="52" y="140" width="296" height="120" rx="4" fill="none" stroke="${C.ink}" stroke-width="2" stroke-dasharray="4 5"/>
      <rect x="40" y="128" width="224" height="144" rx="8" fill="${C.yellow}" stroke="${C.ink}" stroke-width="9"/>
      ${text(152, 178, 15, C.ink, `text-anchor="middle" letter-spacing="4" ${MONO}`, "MAKEMERCH PRESENTS")}
      ${text(152, 224, 40, C.ink, `text-anchor="middle" ${BLACK}`, "ADMIT ONE")}
      ${text(152, 252, 14, C.ink, `text-anchor="middle" letter-spacing="2" ${MONO}`, "TOUR · 1994 · ALL AGES")}
      <path d="M264 140v120" stroke="${C.ink}" stroke-width="4" stroke-dasharray="7 7"/>
      <g transform="translate(282 150) rotate(90)">
        ${text(0, 0, 16, C.ink, `${MONO} letter-spacing="4"`, "NO. 001994")}
      </g>
      <g transform="translate(292 238)">
        ${["#12100E", "#12100E", "#12100E", "#12100E"].map((col, i) => `<rect x="${i * 4}" y="0" width="${[2, 1, 3, 2][i]}" height="28" fill="${col}"/>`).join("")}
      </g>
    </g>
  `),

  bill: () => wrap(`
    <g transform="rotate(-2 200 200)">
      <rect x="34" y="136" width="332" height="150" rx="6" fill="${C.lime}" stroke="${C.ink}" stroke-width="9"/>
      <rect x="46" y="148" width="308" height="126" rx="3" fill="none" stroke="${C.ink}" stroke-width="3"/>
      <rect x="46" y="148" width="308" height="126" rx="3" fill="url(#dots)" opacity=".3"/>
      <circle cx="200" cy="211" r="56" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>
      <g transform="translate(158 190) scale(.55)">
        <rect x="20" y="24" width="84" height="56" rx="6" fill="${C.ink}"/>
        <circle cx="38" cy="52" r="16" fill="${C.paper}"/><circle cx="86" cy="52" r="16" fill="${C.paper}"/>
        <rect x="52" y="34" width="20" height="14" fill="${C.orange}"/>
      </g>
      ${text(200, 258, 10, C.ink, `text-anchor="middle" letter-spacing="2" ${MONO}`, "IN BEATS WE TRUST")}
      ${text(66, 190, 34, C.ink, `text-anchor="middle" ${BLACK}`, "1")}
      ${text(334, 190, 34, C.ink, `text-anchor="middle" ${BLACK}`, "1")}
      ${text(66, 268, 30, C.ink, `text-anchor="middle" ${BLACK}`, "1")}
      ${text(334, 268, 30, C.ink, `text-anchor="middle" ${BLACK}`, "1")}
      <text x="200" y="164" text-anchor="middle" font-size="11" letter-spacing="5" fill="${C.ink}" ${MONO}>MAKEMERCH RESERVE NOTE</text>
      <text x="200" y="296" text-anchor="middle" font-size="16" letter-spacing="8" fill="${C.ink}" ${BLACK}>ONE</text>
    </g>
    <defs>${halftone("dots", C.ink, 8, 0.25)}</defs>
  `),

  advisory: () => {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const r = i % 2 ? 132 : 168;
      const a = (Math.PI / 14) * i - Math.PI / 2;
      pts.push(`${(200 + Math.cos(a) * r).toFixed(1)},${(200 + Math.sin(a) * r).toFixed(1)}`);
    }
    return wrap(`
      <g transform="rotate(-6 200 200)">
        <polygon points="${pts.join(" ")}" fill="${C.yellow}" stroke="${C.ink}" stroke-width="9"/>
        <circle cx="200" cy="200" r="104" fill="${C.ink}"/>
        <text x="200" y="150" text-anchor="middle" font-size="19" letter-spacing="1" fill="${C.paper}" ${BLACK}>PARENTAL</text>
        <text x="200" y="172" text-anchor="middle" font-size="19" letter-spacing="1" fill="${C.paper}" ${BLACK}>ADVISORY</text>
        <path d="M142 184h116" stroke="${C.paper}" stroke-width="2"/>
        <text x="200" y="212" text-anchor="middle" font-size="26" letter-spacing="1" fill="${C.paper}" ${BLACK}>EXPLICIT</text>
        <text x="200" y="242" text-anchor="middle" font-size="26" letter-spacing="4" fill="${C.orange}" ${BLACK}>BEATS</text>
        <text x="200" y="266" text-anchor="middle" font-size="9" letter-spacing="2" fill="${C.paper}" ${MONO}>PARENTAL ADVISORY</text>
      </g>
    `);
  },

  woofer: () => wrap(`
    <g transform="rotate(4 200 200)">
      <rect x="46" y="46" width="308" height="308" rx="24" fill="${C.ink}"/>
      <g fill="${C.orange}">
        ${[[74, 74], [326, 74], [74, 326], [326, 326]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join("")}
      </g>
      <circle cx="200" cy="200" r="132" fill="none" stroke="${C.orange}" stroke-width="6"/>
      <circle cx="200" cy="200" r="112" fill="#1C1915" stroke="${C.paper}" stroke-width="2" stroke-dasharray="3 6"/>
      <circle cx="200" cy="200" r="86" fill="none" stroke="${C.orange}" stroke-width="3"/>
      <circle cx="200" cy="200" r="48" fill="${C.paper}"/>
      <circle cx="200" cy="200" r="48" fill="url(#woof)" opacity=".25"/>
      <text x="200" y="194" text-anchor="middle" font-size="20" letter-spacing="1" fill="${C.ink}" ${BLACK}>1000</text>
      <text x="200" y="214" text-anchor="middle" font-size="11" letter-spacing="3" fill="${C.ink}" ${MONO}>WATTS</text>
      ${text(200, 356, 12, C.paper, `text-anchor="middle" letter-spacing="6" ${MONO}`, "LOW END THEORY")}
    </g>
    <defs>${halftone("woof", C.ink, 6)}</defs>
  `),

  headphones: () => wrap(`
    <g transform="rotate(-4 200 200)">
      <path d="M92 250v-58c0-62 48-108 108-108s108 46 108 108v58" fill="none" stroke="${C.ink}" stroke-width="34"/>
      <path d="M92 250v-58c0-62 48-108 108-108s108 46 108 108v58" fill="none" stroke="${C.orange}" stroke-width="12"/>
      <rect x="52" y="216" width="72" height="116" rx="26" fill="${C.ink}"/>
      <rect x="64" y="228" width="48" height="92" rx="18" fill="${C.orange}"/>
      <rect x="276" y="216" width="72" height="116" rx="26" fill="${C.ink}"/>
      <rect x="288" y="228" width="48" height="92" rx="18" fill="${C.orange}"/>
      <path d="M200 84v-22" stroke="${C.ink}" stroke-width="8"/>
      <g transform="translate(126 348)">
        <rect width="148" height="30" rx="3" fill="${C.ink}"/>
        ${text(74, 21, 16, C.paper, `text-anchor="middle" letter-spacing="3" ${BLACK}`, "NO SLEEP")}
      </g>
    </g>
  `),

  token: () => wrap(`
    <g transform="rotate(-8 200 200)">
      <circle cx="200" cy="196" r="156" fill="${C.gold}" stroke="${C.ink}" stroke-width="11"/>
      <circle cx="200" cy="196" r="136" fill="none" stroke="${C.ink}" stroke-width="3"/>
      <circle cx="200" cy="196" r="96" fill="none" stroke="${C.ink}" stroke-width="10" stroke-dasharray="2 9"/>
      ${text(200, 132, 16, C.ink, `text-anchor="middle" letter-spacing="3" ${BLACK}`, "NEW YORK CITY")}
      ${text(200, 272, 12, C.ink, `text-anchor="middle" letter-spacing="2" ${MONO}`, "GOOD FOR ONE TRACK")}
      <g transform="translate(200 208)">
        <circle r="56" fill="${C.ink}"/>
        <path d="M-16 -28h36c10 0 16 8 16 18s-6 18-16 18h-18l24 22h-24l-24-22v-36z" fill="${C.gold}"/>
      </g>
      ${text(200, 320, 11, C.ink, `text-anchor="middle" letter-spacing="4" ${MONO}`, "NO TRANSFER · 1994")}
    </g>
  `),

  adapter: () => wrap(`
    <g transform="rotate(12 200 200)">
      <circle cx="200" cy="200" r="158" fill="${C.yellow}" stroke="${C.ink}" stroke-width="11"/>
      <circle cx="200" cy="200" r="130" fill="none" stroke="${C.ink}" stroke-width="3"/>
      ${[0, 120, 240].map((a) => `<rect x="188" y="42" width="24" height="86" fill="${C.paper}" stroke="${C.ink}" stroke-width="7" transform="rotate(${a} 200 200)"/>`).join("")}
      <circle cx="200" cy="200" r="26" fill="${C.ink}"/>
      <circle cx="200" cy="200" r="10" fill="${C.paper}"/>
      ${text(200, 330, 13, C.ink, `text-anchor="middle" letter-spacing="5" ${MONO}`, "45 ADAPTER")}
      ${text(200, 108, 11, C.ink, `text-anchor="middle" letter-spacing="3" ${MONO}`, "SPINDLE READY")}
    </g>
  `),

  "up-all-night": () => wrap(`
    <defs>
      <mask id="moon">
        <rect width="400" height="400" fill="#fff"/>
        <circle cx="238" cy="150" r="72" fill="#000"/>
      </mask>
      <pattern id="sky" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.2" fill="${C.paper}" opacity=".6"/>
      </pattern>
    </defs>
    <g transform="rotate(-3 200 200)">
      <rect x="40" y="70" width="320" height="260" rx="18" fill="${C.purple}"/>
      <rect x="40" y="70" width="320" height="260" rx="18" fill="url(#sky)"/>
      <circle cx="172" cy="168" r="72" fill="${C.yellow}" mask="url(#moon)"/>
      <g fill="${C.paper}">
        <path d="M292 112l6 16 16 6-16 6-6 16-6-16-16-6 16-6z"/>
        <path d="M312 208l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/>
        <path d="M112 96l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/>
      </g>
      ${text(200, 268, 38, C.paper, `text-anchor="middle" letter-spacing="1" ${BLACK}`, "UP ALL NIGHT")}
      ${text(200, 296, 12, C.yellow, `text-anchor="middle" letter-spacing="4" ${MONO}`, "MAKE IT · MIX IT · SHIP IT")}
    </g>
  `),

  peel: () => wrap(`
    <g transform="rotate(-6 200 200)">
      <rect x="62" y="104" width="276" height="216" rx="6" fill="${C.orange}" stroke="${C.ink}" stroke-width="10"/>
      <path d="M282 104h56v56z" fill="${C.paper}" stroke="${C.ink}" stroke-width="10"/>
      <path d="M282 104c34 2 58 22 56 56" fill="${C.ink}" opacity=".18"/>
      <rect x="78" y="120" width="238" height="184" fill="none" stroke="${C.ink}" stroke-width="2" stroke-dasharray="5 6"/>
      ${text(186, 190, 46, C.ink, `text-anchor="middle" ${BLACK}`, "PEEL")}
      ${text(186, 240, 46, C.paper, `text-anchor="middle" ${BLACK}`, "&amp; STICK")}
      <path d="M100 276h100" stroke="${C.ink}" stroke-width="7"/>
      <path d="M182 262l26 14-26 14z" fill="${C.ink}"/>
      <path d="M96 340c40 18 92 18 132 0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-dasharray="3 7"/>
    </g>
  `),

  fresh: () => wrap(`
    <g transform="translate(200 196) skewX(-10)">
      <text x="8" y="10" text-anchor="middle" font-size="104" fill="${C.cyan}" ${BLACK}>FRESH</text>
      <text x="0" y="0" text-anchor="middle" font-size="104" fill="${C.pink}" stroke="${C.ink}" stroke-width="12" paint-order="stroke" ${BLACK}>FRESH</text>
      <text x="0" y="0" text-anchor="middle" font-size="104" fill="none" stroke="${C.paper}" stroke-width="2" ${BLACK}>FRESH</text>
    </g>
    ${text(200, 288, 13, C.ink, `text-anchor="middle" letter-spacing="9" ${MONO}`, "SPRAY IT · DON'T SAY IT")}
    ${text(200, 334, 24, C.ink, `text-anchor="middle" letter-spacing="2" ${BLACK}`, "1994")}
  `),

  badge: () => wrap(`
    <defs>
      <path id="ring" d="M200,200 m-140,0 a140,140 0 1,1 280,0 a140,140 0 1,1 -280,0"/>
      <path id="ringb" d="M200,200 m-124,0 a124,124 0 1,0 248,0 a124,124 0 1,0 -248,0"/>
    </defs>
    <g transform="rotate(-7 200 200)">
      <circle cx="200" cy="200" r="166" fill="${C.paper}" stroke="${C.ink}" stroke-width="10"/>
      <circle cx="200" cy="200" r="152" fill="none" stroke="${C.ink}" stroke-width="2"/>
      <text font-size="23" fill="${C.ink}" letter-spacing="7" ${BLACK}><textPath href="#ring" startOffset="0%">MAKEMERCH · CUSTOM STICKERS · MADE IN CALGARY ·</textPath></text>
      <text font-size="15" fill="${C.orange}" letter-spacing="5" ${MONO}><textPath href="#ringb" startOffset="0%">PEEL · PLACE · REPEAT · PEEL · PLACE · REPEAT ·</textPath></text>
      <g>
        <path d="M200 96l26 64 68 4-52 44 18 66-60-38-60 38 18-66-52-44 68-4z" fill="${C.orange}" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/>
        ${text(200, 210, 34, C.ink, `text-anchor="middle" ${BLACK}`, ".COM")}
      </g>
      ${text(200, 286, 15, C.ink, `text-anchor="middle" letter-spacing="4" ${MONO}`, "EST. 1994")}
    </g>
  `),

  crew: () => wrap(`
    <g transform="rotate(-4 200 200)">
      <rect x="54" y="92" width="292" height="222" rx="10" fill="${C.ink}"/>
      <rect x="66" y="104" width="268" height="198" rx="4" fill="none" stroke="${C.paper}" stroke-width="3" stroke-dasharray="6 6"/>
      <g fill="${C.yellow}">
        <path d="M108 142l9 24 25 9-25 9-9 24-9-24-25-9 25-9z"/>
        <path d="M292 142l9 24 25 9-25 9-9 24-9-24-25-9 25-9z"/>
      </g>
      ${text(200, 208, 78, C.paper, `text-anchor="middle" letter-spacing="2" ${BLACK}`, "CREW")}
      ${text(200, 242, 14, C.orange, `text-anchor="middle" letter-spacing="6" ${MONO}`, "RUN WITH US")}
      <path d="M110 264h180" stroke="${C.paper}" stroke-width="2"/>
      ${text(200, 288, 11, C.paper, `text-anchor="middle" letter-spacing="3" ${MONO}`, "YOUR NAME · YOUR SET · YOUR CITY")}
    </g>
  `),

  "vinyl-record": () => wrap(`
    <g transform="rotate(-4 200 200)">
      <circle cx="200" cy="196" r="172" fill="${C.ink}"/>
      <g fill="none" stroke="#2E2A26" stroke-width="2.5">
        ${[156, 146, 136, 126, 116, 106].map((r) => `<circle cx="200" cy="196" r="${r}"/>`).join("")}
      </g>
      <circle cx="200" cy="196" r="84" fill="${C.paper}" stroke="${C.ink}" stroke-width="6"/>
      <circle cx="200" cy="196" r="70" fill="${C.yellow}" stroke="none"/>
      <circle cx="200" cy="196" r="70" fill="none" stroke="${C.ink}" stroke-width="4"/>
      <circle cx="200" cy="196" r="10" fill="${C.ink}"/>
      ${text(200, 178, 11, C.ink, `text-anchor="middle" letter-spacing="3" ${MONO}`, "MAKEMERCH")}
      ${text(200, 200, 20, C.ink, `text-anchor="middle" ${BLACK}`, "YOUR DESIGN")}
      <text x="200" y="346" font-size="11" fill="${C.ink}" text-anchor="middle" letter-spacing="5" ${MONO}>S/N 0330 · HOT VINYL</text>
    </g>
  `),

  "spray-can": () => wrap(`
    <g transform="rotate(3 200 200)">
      <ellipse cx="200" cy="356" rx="130" ry="18" fill="${C.ink}" opacity="0.18"/>
      <path d="M156 74h88l-8 14h-72z" fill="${C.ink}"/>
      <rect x="150" y="88" width="100" height="26" rx="5" fill="${C.gold}" stroke="${C.ink}" stroke-width="4"/>
      <path d="M132 114h136l-6 200a14 14 0 0 1 -14 13h-96a14 14 0 0 1 -14 -13z" fill="${C.ink}"/>
      <rect x="140" y="128" width="120" height="170" rx="10" fill="${C.paper}" stroke="${C.ink}" stroke-width="5"/>
      <rect x="140" y="128" width="120" height="34" rx="10" fill="${C.orange}"/>
      <rect x="140" y="128" width="120" height="14" fill="${C.orange}"/>
      ${text(200, 152, 10, C.ink, `text-anchor="middle" letter-spacing="5" ${MONO}`, "MAKEMERCH")}
      ${text(200, 210, 26, C.ink, `text-anchor="middle" letter-spacing="1" ${BLACK}`, "YOUR")}
      ${text(200, 244, 26, C.orange, `text-anchor="middle" letter-spacing="1" ${BLACK}`, "DESIGN")}
      <g fill="${C.cyan}"><circle cx="74" cy="260" r="5" opacity="0.8"/><circle cx="322" cy="230" r="4" opacity="0.8"/><circle cx="102" cy="190" r="3" opacity="0.8"/><circle cx="300" cy="300" r="5" opacity="0.8"/></g>
      <circle cx="82" cy="168" r="6" fill="${C.pink}" opacity="0.9"/>
      <g stroke="${C.ink}" stroke-width="4"><path d="M164 322v14M236 322v14"/></g>
    </g>
  `),

  "boom-box": () => wrap(`
    <g transform="rotate(-2 200 200)">
      <rect x="34" y="122" width="332" height="184" rx="22" fill="${C.ink}"/>
      <rect x="34" y="122" width="332" height="184" rx="22" fill="none" stroke="${C.orange}" stroke-width="4"/>
      <path d="M82 96V122M318 96V122" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/>
      <path d="M322 70l-30 26" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="96" cy="190" r="42" fill="${C.ink}" stroke="${C.yellow}" stroke-width="6"/>
      <circle cx="96" cy="190" r="24" fill="none" stroke="#4A443C" stroke-width="3"/>
      <circle cx="96" cy="190" r="12" fill="${C.paper}"/>
      <circle cx="304" cy="190" r="42" fill="${C.ink}" stroke="${C.yellow}" stroke-width="6"/>
      <circle cx="304" cy="190" r="24" fill="none" stroke="#4A443C" stroke-width="3"/>
      <circle cx="304" cy="190" r="12" fill="${C.paper}"/>
      <rect x="150" y="150" width="100" height="72" rx="6" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>
      ${text(200, 180, 13, C.ink, `text-anchor="middle" ${MONO}`, "YOUR")}
      ${text(200, 205, 13, C.orange, `text-anchor="middle" ${MONO}`, "DESIGN")}
      <path d="M150 238h100" stroke="${C.ink}" stroke-width="4"/>
      <g fill="${C.yellow}">
        <rect x="160" y="248" width="8" height="18" rx="2"/><rect x="176" y="254" width="8" height="12" rx="2"/>
        <rect x="192" y="244" width="8" height="24" rx="2"/><rect x="208" y="250" width="8" height="16" rx="2"/>
        <rect x="224" y="256" width="8" height="10" rx="2"/>
      </g>
      <path d="M132 284h132" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>
      <g stroke="${C.paper}" stroke-width="5" fill="${C.ink}"><circle cx="160" cy="284" r="10" stroke="${C.paper}"/><circle cx="240" cy="284" r="10" stroke="${C.paper}"/></g>
    </g>
  `),

  "drum-machine": () => wrap(`
    <g transform="rotate(2 200 200)">
      <rect x="58" y="118" width="284" height="168" rx="20" fill="${C.ink}"/>
      <rect x="58" y="118" width="284" height="168" rx="20" fill="none" stroke="${C.orange}" stroke-width="4"/>
      <rect x="84" y="136" width="232" height="56" rx="6" fill="#1E1B17" stroke="${C.ink}" stroke-width="4"/>
      ${text(200, 158, 8, C.cyan, `text-anchor="middle" letter-spacing="5" ${MONO}`, "MAKEMERCH RHYTHM")}
      ${text(200, 178, 12, C.cyan, `text-anchor="middle" ${MONO}`, "YOUR")}
      ${text(200, 194, 9, C.orange, `text-anchor="middle" ${MONO}`, "DESIGN")}
      <g fill="${C.paper}" stroke="${C.ink}" stroke-width="4">
        <circle cx="112" cy="230" r="16"/><circle cx="178" cy="230" r="16"/><circle cx="244" cy="230" r="16"/><circle cx="310" cy="230" r="16"/>
      </g>
      <g fill="${C.yellow}">
        <rect x="96" y="262" width="36" height="8" rx="3"/><rect x="162" y="262" width="36" height="8" rx="3"/>
        <rect x="228" y="262" width="36" height="8" rx="3"/><rect x="294" y="262" width="28" height="8" rx="3"/>
      </g>
      <path d="M102 284h196" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>
    </g>
  `),
};


const names = Object.keys(designs);
for (const name of names) {
  const svg = designs[name]();
  writeFileSync(join(OUT, name + ".svg"), svg);
}

// Site favicon / touch mark
writeFileSync(
  join(process.cwd(), "public", "favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="12" fill="#12100E"/>
    <path d="M32 12l5.6 13.4L52 27l-11 9.6L44.6 51 32 43.2 19.4 51 23 36.6 12 27l14.4-1.6z" fill="#FFD23F"/>
  </svg>`
);

console.log(`wrote ${names.length} sticker designs`);
