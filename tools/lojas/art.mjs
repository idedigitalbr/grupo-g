/*
 * Ilustrações próprias das lojas (vetoriais, sem fotos nem marcas de terceiros).
 * Cada "objeto" é desenhado numa caixa de 240 x 180 com o chão em y = 168 e devolvido como fragmento de SVG.
 * As cenas combinam objetos sobre um fundo de ambiente; as cores vêm da paleta de cada loja.
 */

export const hex = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgb = (r, g, b) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const x = hex(a); const y = hex(b); return rgb(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
export const shade = (h, t) => (t >= 0 ? mix(h, '#ffffff', t) : mix(h, '#000000', -t));

let counter = 0;
export class Ctx {
  constructor(palette) {
    this.p = palette;
    this.defs = [];
    this.n = counter += 1000;
  }
  lin(c1, c2, dir = 'v') {
    const i = `g${this.n++}`;
    const [x2, y2] = dir === 'v' ? [0, 1] : dir === 'h' ? [1, 0] : [1, 1];
    this.defs.push(`<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`);
    return `url(#${i})`;
  }
  rad(c1, c2, cx = 0.5, cy = 0.5, r = 0.7) {
    const i = `g${this.n++}`;
    this.defs.push(`<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`);
    return `url(#${i})`;
  }
}

const WOOD = ['#c9955f', '#a8743f', '#8a5a30'];
const shadow = (w = 180, y = 168) => `<ellipse cx="120" cy="${y}" rx="${w / 2}" ry="8" fill="#000" opacity=".22" filter="url(#blur6)"/>`;
const wood = (c, i = 0) => c.lin(WOOD[i % 3], shade(WOOD[i % 3], -0.2));

/* ---------- objetos ---------- */

const O = {};

O.armchair = (c) => {
  const f = c.lin(shade(c.p.a, 0.1), shade(c.p.a, -0.18));
  return `${shadow(170)}
  <rect x="62" y="150" width="8" height="20" rx="3" fill="${WOOD[2]}"/><rect x="170" y="150" width="8" height="20" rx="3" fill="${WOOD[2]}"/>
  <rect x="58" y="40" width="124" height="86" rx="34" fill="${f}"/>
  <rect x="40" y="82" width="36" height="70" rx="16" fill="${shade(c.p.a, -0.08)}"/><rect x="164" y="82" width="36" height="70" rx="16" fill="${shade(c.p.a, -0.08)}"/>
  <rect x="62" y="104" width="116" height="48" rx="16" fill="${c.lin(shade(c.p.a, 0.18), shade(c.p.a, -0.02))}"/>
  <path d="M82 60q38-14 76 0" stroke="#fff" stroke-opacity=".18" stroke-width="6" fill="none" stroke-linecap="round"/>`;
};

O.sofa = (c) => {
  const f = c.lin(shade(c.p.a, 0.08), shade(c.p.a, -0.2));
  return `${shadow(230)}
  <rect x="26" y="152" width="9" height="18" rx="3" fill="${WOOD[2]}"/><rect x="205" y="152" width="9" height="18" rx="3" fill="${WOOD[2]}"/>
  <rect x="22" y="56" width="196" height="70" rx="24" fill="${f}"/>
  <rect x="6" y="84" width="40" height="72" rx="18" fill="${shade(c.p.a, -0.1)}"/><rect x="194" y="84" width="40" height="72" rx="18" fill="${shade(c.p.a, -0.1)}"/>
  <rect x="38" y="104" width="82" height="48" rx="14" fill="${c.lin(shade(c.p.a, 0.16), shade(c.p.a, -0.04))}"/><rect x="120" y="104" width="82" height="48" rx="14" fill="${c.lin(shade(c.p.a, 0.16), shade(c.p.a, -0.04))}"/>
  <rect x="48" y="66" width="62" height="38" rx="14" fill="${shade(c.p.a, 0.2)}" opacity=".85"/><rect x="130" y="66" width="62" height="38" rx="14" fill="${shade(c.p.a, 0.2)}" opacity=".85"/>
  <rect x="150" y="76" width="34" height="34" rx="9" fill="${c.p.p}" opacity=".9" transform="rotate(-8 167 93)"/>`;
};

O.table = (c) => `${shadow(190)}
  <rect x="38" y="70" width="164" height="12" rx="5" fill="${wood(c, 0)}"/>
  <rect x="38" y="80" width="164" height="4" fill="#000" opacity=".12"/>
  <rect x="58" y="82" width="9" height="86" rx="3" fill="${WOOD[2]}"/><rect x="173" y="82" width="9" height="86" rx="3" fill="${WOOD[2]}"/>
  <rect x="92" y="82" width="7" height="86" rx="3" fill="${WOOD[1]}" opacity=".65"/>
  <ellipse cx="120" cy="66" rx="30" ry="5" fill="${shade(c.p.a, 0.4)}" opacity=".7"/>
  <rect x="106" y="40" width="28" height="26" rx="12" fill="${shade(c.p.a, 0.5)}"/><path d="M114 42q6-18 12 0" stroke="#4d7a4a" stroke-width="3" fill="none"/>`;

O.chair = (c) => `${shadow(100)}
  <rect x="78" y="96" width="84" height="12" rx="6" fill="${c.lin(shade(c.p.a, 0.2), shade(c.p.a, -0.05))}"/>
  <rect x="82" y="108" width="7" height="60" rx="3" fill="${WOOD[2]}"/><rect x="151" y="108" width="7" height="60" rx="3" fill="${WOOD[2]}"/>
  <rect x="88" y="124" width="64" height="5" rx="2" fill="${WOOD[1]}"/>
  <path d="M84 96V34q36-12 72 0V96" fill="none" stroke="${WOOD[0]}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="92" y="46" width="56" height="34" rx="14" fill="${c.lin(shade(c.p.a, 0.2), shade(c.p.a, -0.08))}"/>`;

const cabinet = (c, opts = {}) => {
  const { w = 190, h = 100, doors = 3, legs = true, top = 0, color } = opts;
  const x = (240 - w) / 2;
  const y = 168 - h - (legs ? 16 : 0);
  const body = color ?? WOOD[0];
  const dw = w / doors;
  let s = `${shadow(w + 20)}`;
  if (legs) s += `<rect x="${x + 14}" y="${y + h}" width="8" height="16" rx="3" fill="${WOOD[2]}"/><rect x="${x + w - 22}" y="${y + h}" width="8" height="16" rx="3" fill="${WOOD[2]}"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${c.lin(body, shade(body, -0.22))}"/>`;
  for (let i = 0; i < doors; i += 1) {
    const dx = x + i * dw + 5;
    const tint = i % 2 ? shade(body, 0.06) : shade(body, -0.02);
    s += `<rect x="${dx}" y="${y + 5}" width="${dw - 10}" height="${h - 10}" rx="4" fill="${tint}" stroke="#000" stroke-opacity=".12"/>`;
    s += `<rect x="${dx + (i % 2 ? 8 : dw - 20)}" y="${y + h / 2 - 12}" width="4" height="24" rx="2" fill="${c.p.p}"/>`;
  }
  if (top) s += `<rect x="${x - 6}" y="${y - 7}" width="${w + 12}" height="9" rx="4" fill="${shade(c.p.p, 0.2)}"/>`;
  return s;
};
O.sideboard = (c) => cabinet(c, { w: 200, h: 70, doors: 3, legs: true, top: 1 });
O.wardrobe = (c) => cabinet(c, { w: 170, h: 150, doors: 3, legs: false, color: shade(c.p.a, 0.1) });
O.cabinet = (c) => cabinet(c, { w: 170, h: 96, doors: 2, legs: true, top: 1, color: shade(c.p.a, 0.05) });
O.kitchen = (c) => `${cabinet(c, { w: 210, h: 60, doors: 4, legs: false, top: 1, color: shade(c.p.p, 0.1) })}
  <g transform="translate(0,-82)">${cabinet(c, { w: 210, h: 50, doors: 4, legs: false, color: shade(c.p.a, 0.12) })}</g>`.replace(/<ellipse[^>]*\/>/g, '').replace('<rect x="15"', '<ellipse cx="120" cy="168" rx="115" ry="8" fill="#000" opacity=".2" filter="url(#blur6)"/><rect x="15"');
O.rack = (c) => cabinet(c, { w: 210, h: 44, doors: 3, legs: true, top: 1 });

O.shelf = (c) => {
  let s = `${shadow(170)}<rect x="46" y="16" width="148" height="152" rx="5" fill="${WOOD[1]}"/>`;
  const cols = [c.p.p, c.p.a, shade(c.p.a, 0.35), '#e8dcc6', shade(c.p.p, 0.3)];
  for (let r = 0; r < 4; r += 1) {
    const y = 22 + r * 36;
    s += `<rect x="52" y="${y}" width="136" height="30" rx="2" fill="${shade(WOOD[1], -0.35)}"/>`;
    let x = 56;
    for (let k = 0; k < 7 && x < 180; k += 1) {
      const w = 9 + ((k * 5 + r * 3) % 10);
      const h = 14 + ((k * 7 + r * 5) % 14);
      s += `<rect x="${x}" y="${y + 30 - h}" width="${w}" height="${h}" rx="1.5" fill="${cols[(k + r) % cols.length]}"/>`;
      x += w + 2;
    }
    s += `<rect x="52" y="${y + 30}" width="136" height="4" fill="${WOOD[0]}"/>`;
  }
  return s;
};

O.bed = (c) => `${shadow(230)}
  <rect x="24" y="40" width="192" height="88" rx="10" fill="${c.lin(shade(c.p.a, 0.12), shade(c.p.a, -0.25))}"/>
  <rect x="30" y="118" width="180" height="40" rx="8" fill="${c.lin(WOOD[0], WOOD[2])}"/>
  <rect x="30" y="92" width="180" height="40" rx="14" fill="${c.lin('#f7f1e6', '#dcd2bf')}"/>
  <rect x="30" y="112" width="180" height="22" rx="9" fill="${c.p.p}" opacity=".92"/>
  <rect x="42" y="70" width="64" height="30" rx="13" fill="#fffaf0"/><rect x="134" y="70" width="64" height="30" rx="13" fill="#fffaf0"/>
  <rect x="34" y="156" width="10" height="14" rx="3" fill="${WOOD[2]}"/><rect x="196" y="156" width="10" height="14" rx="3" fill="${WOOD[2]}"/>`;
O.mattress = (c) => `${shadow(220)}
  <rect x="26" y="116" width="188" height="44" rx="12" fill="${c.lin('#fbf7ee', '#d9d0bd')}"/>
  <rect x="26" y="116" width="188" height="12" rx="6" fill="#fff" opacity=".7"/>
  <path d="M40 140h160" stroke="${c.p.a}" stroke-width="3" stroke-dasharray="6 8" opacity=".6"/>
  <rect x="26" y="72" width="188" height="48" rx="14" fill="${c.lin('#fffdf7', '#e2d9c6')}"/>
  <path d="M44 96h152M44 108h152" stroke="${c.p.a}" stroke-opacity=".35" stroke-width="2"/>
  <rect x="34" y="150" width="172" height="12" rx="5" fill="${c.p.p}"/>
  <rect x="150" y="42" width="52" height="32" rx="13" fill="${shade(c.p.a, 0.35)}" transform="rotate(-6 176 58)"/>`;

O.slab = (c) => {
  const a = c.p.a;
  return `${shadow(200)}
  <g transform="skewX(-6)"><rect x="70" y="26" width="110" height="144" rx="3" fill="${c.lin(shade(a, 0.55), shade(a, 0.2), 'd')}"/>
  <path d="M82 40q26 20 12 52t30 60M118 30q-8 38 20 54t10 70" stroke="${shade(a, -0.25)}" stroke-opacity=".5" stroke-width="2" fill="none"/>
  <rect x="48" y="40" width="26" height="130" rx="3" fill="${c.lin(shade(a, 0.45), shade(a, 0.05), 'd')}"/><rect x="176" y="46" width="22" height="124" rx="3" fill="${c.lin(shade(a, 0.35), shade(a, -0.1), 'd')}"/></g>`;
};

O.tiles = (c) => {
  let s = `${shadow(210)}<g transform="skewY(-4)">`;
  const cols = [shade(c.p.a, 0.5), shade(c.p.a, 0.3), shade(c.p.a, 0.62), shade(c.p.a, 0.4)];
  for (let r = 0; r < 4; r += 1) for (let k = 0; k < 5; k += 1) s += `<rect x="${34 + k * 36}" y="${34 + r * 32}" width="34" height="30" rx="2" fill="${cols[(r * 3 + k * 2) % 4]}"/><path d="M${40 + k * 36} ${40 + r * 32}l14 12" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`;
  return `${s}</g>`;
};

O.basin = (c) => `${shadow(170)}
  <rect x="50" y="94" width="140" height="74" rx="8" fill="${c.lin(WOOD[0], WOOD[2])}"/><rect x="58" y="104" width="124" height="26" rx="4" fill="${shade(WOOD[0], 0.1)}" stroke="#000" stroke-opacity=".1"/>
  <rect x="44" y="78" width="152" height="18" rx="9" fill="${c.lin('#ffffff', '#d9dde0')}"/><ellipse cx="120" cy="82" rx="46" ry="6" fill="#aab4bb" opacity=".5"/>
  <path d="M120 78V50q0-12 16-12h12" stroke="${shade(c.p.p, 0.25)}" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="112" y="72" width="16" height="8" rx="3" fill="${shade(c.p.p, 0.25)}"/>`;

O.glass = (c) => `${shadow(190)}
  <rect x="60" y="14" width="120" height="154" rx="3" fill="${c.lin('#e9f5f8', '#a9cfd9')}" opacity=".7" stroke="#fff" stroke-opacity=".9" stroke-width="3"/>
  <path d="M74 34l50 -10M70 90l78-46M70 150l104-100" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/>
  <rect x="55" y="14" width="6" height="154" fill="${shade(c.p.p, 0.2)}"/><rect x="179" y="14" width="6" height="154" fill="${shade(c.p.p, 0.2)}"/>
  <rect x="150" y="84" width="5" height="28" rx="2.5" fill="${shade(c.p.p, 0.45)}"/>`;

O.door = (c) => {
  const w = WOOD[0];
  return `${shadow(150)}<rect x="58" y="12" width="124" height="158" rx="3" fill="${shade(c.p.p, -0.15)}"/>
  <rect x="66" y="18" width="108" height="150" rx="2" fill="${c.lin(w, WOOD[2], 'h')}"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<rect x="${72 + i * 10}" y="20" width="1.6" height="146" fill="#000" opacity=".12"/>`).join('')}
  <rect x="86" y="40" width="68" height="46" rx="2" fill="#000" opacity=".1"/><rect x="86" y="98" width="68" height="56" rx="2" fill="#000" opacity=".1"/>
  <rect x="152" y="92" width="6" height="30" rx="3" fill="${shade(c.p.p, 0.5)}"/><circle cx="155" cy="128" r="4" fill="${shade(c.p.p, 0.5)}"/>`;
};

O.window = (c) => `${shadow(150)}
  <rect x="44" y="20" width="152" height="140" rx="4" fill="${shade(c.p.p, 0.3)}"/>
  <rect x="54" y="30" width="132" height="120" fill="${c.lin('#cfe6f0', '#7fb3c8')}"/><path d="M54 120q40-34 132-8v38H54z" fill="#fff" opacity=".35"/>
  <rect x="116" y="30" width="8" height="120" fill="${shade(c.p.p, 0.3)}"/><rect x="54" y="84" width="132" height="7" fill="${shade(c.p.p, 0.3)}"/>
  <path d="M60 40l30-6M60 70l56-30" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>
  <rect x="38" y="158" width="164" height="10" rx="3" fill="${shade(c.p.p, 0.1)}"/>`;

O.mirror = (c) => `${shadow(140)}
  <ellipse cx="120" cy="88" rx="58" ry="74" fill="${c.p.p}"/><ellipse cx="120" cy="88" rx="51" ry="67" fill="${c.lin('#f4fbff', '#a9c3cc', 'd')}"/>
  <path d="M86 56q16-22 38-26M82 108q-8-22 2-38" stroke="#fff" stroke-opacity=".75" stroke-width="7" fill="none" stroke-linecap="round"/>
  <rect x="104" y="160" width="32" height="8" rx="3" fill="${WOOD[2]}"/>`;

O.ceiling = (c) => `<rect x="14" y="24" width="212" height="130" rx="8" fill="${c.lin(shade(c.p.a, 0.7), shade(c.p.a, 0.5))}"/>
  <rect x="34" y="42" width="172" height="94" rx="6" fill="${c.lin(shade(c.p.a, 0.8), shade(c.p.a, 0.6))}" stroke="${c.rad('#ffe3a3', '#ffcc66')}" stroke-width="8"/>
  <rect x="34" y="42" width="172" height="94" rx="6" fill="none" stroke="#ffd98a" stroke-opacity=".85" stroke-width="3"/>
  <circle cx="86" cy="86" r="8" fill="#fff6dc"/><circle cx="154" cy="86" r="8" fill="#fff6dc"/><circle cx="86" cy="86" r="22" fill="#ffe7a8" opacity=".35"/><circle cx="154" cy="86" r="22" fill="#ffe7a8" opacity=".35"/>`;

O.curtain = (c) => {
  const f = c.p.a;
  let s = `<rect x="22" y="14" width="196" height="6" rx="3" fill="${shade(c.p.p, 0.1)}"/>`;
  for (let i = 0; i < 9; i += 1) s += `<path d="M${30 + i * 10} 20v146q5 6 10 0V20z" fill="${i % 2 ? shade(f, 0.12) : shade(f, -0.04)}"/><path d="M${150 + i * 7.6} 20v146q4 6 8 0V20z" fill="${i % 2 ? shade(f, 0.12) : shade(f, -0.04)}"/>`;
  s += `<rect x="116" y="20" width="26" height="146" fill="#dff0f5" opacity=".55"/>`;
  return s;
};

O.blind = (c) => {
  let s = `<rect x="40" y="14" width="160" height="10" rx="4" fill="${shade(c.p.p, 0.1)}"/>`;
  for (let i = 0; i < 11; i += 1) s += `<rect x="46" y="${26 + i * 12.6}" width="148" height="11" rx="2" fill="${i % 2 ? shade(c.p.a, 0.3) : shade(c.p.a, 0.18)}"/>`;
  return `${s}<circle cx="190" cy="150" r="5" fill="${c.p.p}"/><path d="M190 120v26" stroke="${c.p.p}" stroke-width="2"/>`;
};

O.roll = (c) => {
  let s = `${shadow(190)}`;
  [[56, '#fff', 0], [100, '', 1], [144, '', 2]].forEach(([x, , i]) => {
    const col = [shade(c.p.a, 0.2), c.p.p, shade(c.p.a, 0.45)][i];
    s += `<rect x="${x}" y="30" width="38" height="132" rx="19" fill="${c.lin(shade(col, 0.2), shade(col, -0.2), 'h')}"/><ellipse cx="${x + 19}" cy="32" rx="19" ry="7" fill="${shade(col, 0.4)}"/><ellipse cx="${x + 19}" cy="32" rx="6" ry="2.5" fill="#00000030"/>`;
    s += `<path d="M${x + 6} 56v96M${x + 14} 56v96" stroke="#fff" stroke-opacity=".15" stroke-width="3"/>`;
  });
  return s;
};

O.cushion = (c) => `${shadow(150)}
  <rect x="44" y="76" width="92" height="82" rx="20" fill="${c.lin(shade(c.p.a, 0.2), shade(c.p.a, -0.1))}" transform="rotate(-8 90 117)"/>
  <rect x="104" y="58" width="92" height="92" rx="22" fill="${c.lin(shade(c.p.p, 0.25), shade(c.p.p, -0.08))}" transform="rotate(7 150 104)"/>
  <path d="M120 80l56 10M124 110l52 8" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>`;

O.blueprint = (c) => `${shadow(200)}
  <rect x="26" y="26" width="188" height="130" rx="4" fill="#1f4c6b"/><g stroke="#cfe8f5" stroke-opacity=".75" stroke-width="2" fill="none">
  <rect x="44" y="44" width="152" height="94"/><path d="M44 84h70v54M114 84h82M150 44v40M80 138v-30"/><path d="M100 96a14 14 0 0 1 14-14" stroke-width="1.4"/></g>
  <g stroke="#cfe8f5" stroke-opacity=".35"><path d="M26 56h188M26 96h188M26 126h188"/></g>
  <rect x="160" y="112" width="40" height="24" rx="2" fill="none" stroke="#cfe8f5" stroke-opacity=".7"/>
  <path d="M170 150l40-34 8 8-40 34-12 4z" fill="#f6c453"/><path d="M170 150l4-10 8 6z" fill="#fde9b0"/>`;

O.pendant = (c) => `<path d="M120 0V72" stroke="#222" stroke-width="2.5"/>
  <path d="M70 118q0-46 50-46t50 46z" fill="${c.lin(shade(c.p.p, 0.3), shade(c.p.p, -0.15), 'h')}"/>
  <ellipse cx="120" cy="118" rx="50" ry="8" fill="#ffe9ad"/><ellipse cx="120" cy="150" rx="86" ry="38" fill="${c.rad('#ffe8a8', '#ffe8a800')}" opacity=".7"/>
  <path d="M84 100q8-18 36-22" stroke="#fff" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>`;

O.sconce = (c) => `<rect x="108" y="40" width="24" height="86" rx="8" fill="${c.lin(shade(c.p.p, 0.25), shade(c.p.p, -0.1), 'h')}"/>
  <ellipse cx="120" cy="60" rx="70" ry="50" fill="${c.rad('#ffe7a3', '#ffe7a300')}" opacity=".75"/>
  <rect x="112" y="50" width="16" height="64" rx="8" fill="#fff3cf"/><rect x="100" y="124" width="40" height="10" rx="4" fill="${shade(c.p.p, 0.4)}"/>`;
O.tablelamp = (c) => `${shadow(100)}<rect x="104" y="84" width="32" height="78" rx="14" fill="${c.lin(shade(c.p.a, 0.15), shade(c.p.a, -0.2), 'h')}"/><rect x="92" y="160" width="56" height="8" rx="4" fill="${shade(c.p.p, 0.2)}"/>
  <path d="M82 84l14-56h48l14 56z" fill="${c.lin('#fff3d6', '#f2d9a0', 'h')}"/><ellipse cx="120" cy="30" rx="74" ry="46" fill="${c.rad('#ffe7a3', '#ffe7a300')}" opacity=".55"/>`;
O.floorlamp = (c) => `${shadow(80)}<rect x="116" y="64" width="8" height="100" rx="3" fill="${shade(c.p.p, 0.3)}"/><ellipse cx="120" cy="166" rx="30" ry="6" fill="${shade(c.p.p, 0.3)}"/>
  <path d="M84 70l16-52h40l16 52z" fill="${c.lin('#fff3d6', '#efd29a', 'h')}"/><ellipse cx="120" cy="40" rx="86" ry="52" fill="${c.rad('#ffe7a3', '#ffe7a300')}" opacity=".55"/>`;
O.led = (c) => `<rect x="20" y="40" width="200" height="14" rx="7" fill="#1d1d1f"/><rect x="24" y="46" width="192" height="6" rx="3" fill="#fff4cf"/>
  <path d="M24 56h192l20 100H4z" fill="${c.rad('#ffe7a380', '#ffe7a300', 0.5, 0, 0.9)}"/>
  ${[0, 1, 2, 3].map((i) => `<circle cx="${52 + i * 45}" cy="${112 - (i % 2) * 6}" r="${8 + (i % 2) * 3}" fill="${c.p.a}" opacity=".8"/>`).join('')}
  <rect x="30" y="140" width="180" height="22" rx="6" fill="${c.p.p}" opacity=".5"/>`;

O.device = (c) => `${shadow(130)}
  <rect x="62" y="22" width="116" height="140" rx="16" fill="${c.lin('#2b2f36', '#12151a')}"/>
  <rect x="72" y="32" width="96" height="62" rx="9" fill="${c.lin(shade(c.p.a, -0.1), shade(c.p.p, 0.1), 'd')}"/>
  <circle cx="92" cy="58" r="7" fill="#fff" opacity=".9"/><rect x="108" y="48" width="50" height="6" rx="3" fill="#fff" opacity=".8"/><rect x="108" y="62" width="34" height="5" rx="2.5" fill="#fff" opacity=".5"/>
  ${[0, 1, 2].map((i) => `<rect x="${74 + i * 32}" y="106" width="28" height="22" rx="7" fill="${i === 1 ? c.p.a : '#3a404a'}"/>`).join('')}
  <rect x="74" y="136" width="92" height="14" rx="7" fill="#3a404a"/><circle cx="84" cy="143" r="4" fill="${c.p.a}"/>`;

O.plant = (c) => `${shadow(120)}
  <path d="M120 112C84 96 66 62 76 26c34 12 50 46 44 86z" fill="#4f8a55"/><path d="M120 112c4-44 24-72 54-80 6 36-14 64-54 80z" fill="#3f7a49"/>
  <path d="M120 112C100 88 104 52 126 22c14 30 6 64-6 90z" fill="#5fa465"/><path d="M120 112C90 112 62 98 50 76c30-6 56 6 70 36z" fill="#468651"/><path d="M120 112c34-4 62-18 74-40-30-8-56 4-74 40z" fill="#549a5d"/>
  <path d="M82 118h76l-9 48q-1 6-7 6H98q-6 0-7-6z" fill="${c.lin(shade(c.p.a, 0.1), shade(c.p.a, -0.2), 'h')}"/><rect x="78" y="112" width="84" height="12" rx="5" fill="${shade(c.p.a, 0.2)}"/>`;
O.vgarden = (c) => {
  let s = `<rect x="30" y="16" width="180" height="152" rx="8" fill="${WOOD[2]}"/>`;
  for (let r = 0; r < 5; r += 1) for (let k = 0; k < 7; k += 1) {
    const g = ['#3f7a49', '#4f8a55', '#5fa465', '#2f6a3b'][(r * 2 + k * 3) % 4];
    s += `<circle cx="${46 + k * 25}" cy="${32 + r * 28}" r="${13 + ((r + k) % 3) * 2}" fill="${g}"/>`;
  }
  return s;
};
O.deck = (c) => {
  let s = `<g transform="skewX(-14)">`;
  for (let i = 0; i < 7; i += 1) s += `<rect x="70" y="${34 + i * 19}" width="150" height="16" rx="2" fill="${c.lin(WOOD[i % 2], WOOD[2], 'h')}"/>`;
  return `${s}</g>`;
};

O.can = (c) => {
  const col = (x, k) => {
    const cc = [c.p.p, c.p.a, shade(c.p.a, 0.4)][k];
    return `<rect x="${x}" y="${70 - k * 8}" width="64" height="${96 + k * 8}" rx="9" fill="${c.lin(shade(cc, 0.12), shade(cc, -0.18), 'h')}"/><rect x="${x - 2}" y="${70 - k * 8}" width="68" height="12" rx="5" fill="#cfd3d6"/><rect x="${x + 10}" y="${102 - k * 8}" width="44" height="34" rx="4" fill="#fffdf6"/><rect x="${x + 16}" y="${110 - k * 8}" width="32" height="6" rx="2" fill="${cc}"/><rect x="${x + 16}" y="${121 - k * 8}" width="24" height="4" rx="2" fill="${cc}" opacity=".6"/>`;
  };
  return `${shadow(200)}${col(26, 0)}${col(88, 1)}${col(150, 2)}`;
};
O.palette = (c) => {
  let s = `${shadow(190)}`;
  const cols = [c.p.p, c.p.a, shade(c.p.a, 0.35), shade(c.p.p, 0.4), '#e9d9b8', shade(c.p.a, -0.2)];
  cols.forEach((col, i) => { s += `<g transform="rotate(${-26 + i * 10} 120 160)"><rect x="106" y="22" width="28" height="140" rx="6" fill="${col}"/><rect x="106" y="22" width="28" height="30" rx="6" fill="#fff" opacity=".18"/></g>`; });
  return `${s}<circle cx="120" cy="160" r="9" fill="#e7e2d6"/>`;
};
O.roller = (c) => `${shadow(150)}<rect x="46" y="36" width="130" height="34" rx="10" fill="${c.lin(c.p.a, shade(c.p.a, -0.25))}"/><rect x="40" y="38" width="12" height="30" rx="4" fill="#cfd3d6"/>
  <path d="M176 53h22v34H128v22" stroke="#9aa0a6" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="118" y="108" width="20" height="58" rx="8" fill="${WOOD[0]}"/>`;

O.material = (c) => `${shadow(200)}
  ${[0, 1, 2].map((r) => [0, 1, 2].map((k) => (r === 2 && k === 2 ? '' : `<rect x="${44 + k * 50 + (r % 2) * 18}" y="${120 - r * 34}" width="48" height="30" rx="3" fill="${c.lin(shade('#c9704a', r * 0.05), '#a8553a', 'h')}"/><rect x="${52 + k * 50 + (r % 2) * 18}" y="${126 - r * 34}" width="10" height="8" rx="2" fill="#7e3d28" opacity=".5"/>`)).join('')).join('')}
  <rect x="150" y="30" width="44" height="46" rx="5" fill="${c.p.p}"/><rect x="156" y="40" width="32" height="20" rx="3" fill="#fff" opacity=".85"/>`;
O.bag = (c) => `${shadow(150)}<path d="M72 44q48-16 96 0l8 118q-56 12-112 0z" fill="${c.lin(shade(c.p.p, 0.1), shade(c.p.p, -0.15), 'h')}"/><rect x="88" y="76" width="64" height="48" rx="6" fill="#fff" opacity=".92"/><rect x="98" y="88" width="44" height="7" rx="3" fill="${c.p.p}"/><rect x="98" y="102" width="30" height="5" rx="2.5" fill="${c.p.p}" opacity=".5"/>`;
O.pipes = (c) => `${shadow(190)}${[0, 1, 2, 3].map((i) => `<rect x="30" y="${44 + i * 26}" width="${150 + (i % 2) * 24}" height="20" rx="10" fill="${c.lin('#f5f1e8', '#c7c0ae')}"/><rect x="${24 + (i % 2) * 24 + 150}" y="${40 + i * 26}" width="16" height="28" rx="4" fill="${c.p.a}"/>`).join('')}`;
O.tools = (c) => `${shadow(190)}<rect x="40" y="96" width="160" height="66" rx="8" fill="${c.p.p}"/><rect x="40" y="96" width="160" height="14" rx="6" fill="${shade(c.p.p, 0.2)}"/><path d="M96 96q0-18 24-18t24 18" stroke="#222" stroke-width="7" fill="none"/><rect x="108" y="116" width="24" height="12" rx="3" fill="${shade(c.p.a, 0.2)}"/>
  <rect x="58" y="38" width="12" height="62" rx="4" fill="${WOOD[0]}" transform="rotate(-18 64 70)"/><rect x="44" y="26" width="40" height="18" rx="4" fill="#8f979e" transform="rotate(-18 64 35)"/><rect x="156" y="30" width="12" height="68" rx="5" fill="#d9a441" transform="rotate(14 162 64)"/>`;

O.vase = (c) => `${shadow(160)}
  <path d="M92 164q-24-34-8-76 6-16 16-24h40q10 8 16 24 16 42-8 76z" fill="${c.lin(shade(c.p.a, 0.2), shade(c.p.a, -0.2), 'h')}"/>
  <path d="M112 64c-6-24-2-44 8-56M128 64c10-20 22-30 34-32" stroke="#4f8a55" stroke-width="3" fill="none"/><ellipse cx="116" cy="12" rx="9" ry="14" fill="${c.p.p}" transform="rotate(-10 116 12)"/><ellipse cx="164" cy="30" rx="8" ry="12" fill="${shade(c.p.p, 0.2)}" transform="rotate(30 164 30)"/>
  <path d="M96 100q24 10 48 0" stroke="#fff" stroke-opacity=".3" stroke-width="4" fill="none"/>`;
O.frames = (c) => `<rect x="30" y="22" width="92" height="116" rx="4" fill="${WOOD[1]}"/><rect x="40" y="32" width="72" height="96" fill="${c.lin(shade(c.p.a, 0.5), shade(c.p.a, 0.15), 'd')}"/><circle cx="76" cy="66" r="18" fill="${c.p.p}" opacity=".85"/><path d="M40 128l28-30 22 20 22-22v32z" fill="${shade(c.p.a, -0.1)}"/>
  <rect x="136" y="46" width="76" height="76" rx="4" fill="${c.p.p}"/><rect x="144" y="54" width="60" height="60" fill="${shade(c.p.a, 0.55)}"/><path d="M144 114l22-34 16 18 22-26v42z" fill="${shade(c.p.a, 0.1)}"/>`;
O.candles = (c) => `${shadow(160)}${[[70, 74], [112, 58], [150, 84]].map(([x, h], i) => `<rect x="${x}" y="${168 - h}" width="30" height="${h}" rx="8" fill="${c.lin(i === 1 ? shade(c.p.a, 0.4) : '#f6efe0', i === 1 ? shade(c.p.a, 0.1) : '#d8cdb4', 'h')}"/><ellipse cx="${x + 15}" cy="${168 - h - 8}" rx="5" ry="9" fill="#ffb64a"/><ellipse cx="${x + 15}" cy="${168 - h - 6}" rx="2.4" ry="5" fill="#fff3c4"/>`).join('')}`;
O.rug = (c) => `<ellipse cx="120" cy="120" rx="108" ry="40" fill="${c.lin(shade(c.p.a, 0.1), shade(c.p.a, -0.18))}"/><ellipse cx="120" cy="120" rx="84" ry="29" fill="none" stroke="${shade(c.p.a, 0.5)}" stroke-width="4"/><ellipse cx="120" cy="120" rx="56" ry="18" fill="${c.p.p}" opacity=".7"/><ellipse cx="120" cy="120" rx="22" ry="7" fill="${shade(c.p.a, 0.5)}"/>`;
O.wine = (c) => cabinet(c, { w: 150, h: 130, doors: 1, legs: false, color: shade(c.p.p, 0.05) }).replace(/<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" rx="4" fill="[^"]+" stroke="#000" stroke-opacity=".12"\/>/, '<rect x="50" y="42" width="140" height="116" rx="4" fill="#1c1f26"/>' + [0, 1, 2, 3].map((i) => `<rect x="60" y="${54 + i * 26}" width="120" height="9" rx="4.5" fill="#6d2037"/>`).join(''));

export const ART = O;

/* palavra-chave do nome do produto -> desenho (para produtos que já existiam no cadastro) */
const KEYWORDS = [
  [/cadeira|banqueta/i, 'chair'], [/poltrona/i, 'armchair'], [/sof[aá]|estofado/i, 'sofa'], [/mesa|bancada em|home office/i, 'table'], [/colch/i, 'mattress'], [/cama|cabeceira|box/i, 'bed'],
  [/estante/i, 'shelf'], [/rack|aparador/i, 'sideboard'], [/closet|guarda-roupa|arm[aá]rio de quarto/i, 'wardrobe'], [/cozinha/i, 'kitchen'], [/arm[aá]rio|balc[aã]o|lavanderia/i, 'cabinet'],
  [/m[aá]rmore|quartzo|granito|pedra|bancada/i, 'slab'], [/porcelanato|piso|revestimento|mosaico|cer[aâ]mica|azulejo/i, 'tiles'], [/cuba|pia|lavat[oó]rio|torneira|metais|banheiro/i, 'basin'],
  [/vidro|guarda-corpo|divis[oó]ria/i, 'glass'], [/porta|fechadura/i, 'door'], [/janela|esquadria|fachada/i, 'window'], [/espelho/i, 'mirror'], [/gesso|forro|sanca|drywall/i, 'ceiling'],
  [/cortina/i, 'curtain'], [/persiana/i, 'blind'], [/tecido|papel de parede|tapeçaria/i, 'roll'], [/almofada|travesseiro/i, 'cushion'], [/projeto|planta|obra|consultoria|aprova/i, 'blueprint'],
  [/pendente|lustre|plaf/i, 'pendant'], [/arandela|luz indireta/i, 'sconce'], [/lumin[aá]ria de mesa|abajur/i, 'tablelamp'], [/lumin[aá]ria de piso/i, 'floorlamp'], [/lumin|led|ilumina/i, 'led'],
  [/autom|c[aâ]mera|sensor|smart|som ambiente/i, 'device'], [/jardim vertical/i, 'vgarden'], [/planta|vaso|jardim|paisag/i, 'plant'], [/deck|pergolado/i, 'deck'], [/tinta|verniz|esmalte|selador|massa/i, 'can'], [/cor |colorimetria|paleta/i, 'palette'],
  [/pintura|rolo/i, 'roller'], [/tijolo|cimento|areia|telha/i, 'material'], [/argamassa|saco/i, 'bag'], [/tubo|conex/i, 'pipes'], [/ferrament|ferramenta/i, 'tools'], [/vaso|objeto|decor/i, 'vase'], [/quadro|moldura/i, 'frames'], [/vela|arom/i, 'candles'], [/tapete/i, 'rug'], [/adega/i, 'wine'],
];
export const artFor = (name) => (KEYWORDS.find(([re]) => re.test(name)) ?? [0, 'vase'])[1];
