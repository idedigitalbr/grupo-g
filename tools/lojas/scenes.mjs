import { ART, Ctx, mix, shade } from './art.mjs';

/* Cenas (fachada, ambientes e detalhes), logos e imagens de produto das lojas. Tudo desenhado aqui, sem fotos de terceiros. */

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

const place = (c, art, x, base, s, extra = '') => `<g transform="translate(${x - 120 * s} ${base - 168 * s}) scale(${s})" ${extra}>${ART[art](c)}</g>`;
const hang = (c, art, x, top, s, extra = '') => `<g transform="translate(${x - 120 * s} ${top}) scale(${s})" ${extra}>${ART[art](c)}</g>`;

const FILTER = '<filter id="blur6" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter><filter id="blur40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>';

const wrap = (c, W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${FILTER}${c.defs.join('')}</defs>${body}</svg>`;

/* fundo de ambiente: parede, janela de luz, piso e rodapé */
function room(c, W, H, floorY, tone = 0) {
  const wall = tone ? shade(c.p.bg, -0.06) : c.p.bg;
  const floor = mix(c.p.a, '#8a6a4a', 0.45);
  return `<rect width="${W}" height="${H}" fill="${c.lin(shade(wall, 0.06), shade(wall, -0.1))}"/>
  <ellipse cx="${W * 0.78}" cy="${floorY * 0.4}" rx="${W * 0.28}" ry="${floorY * 0.5}" fill="#fff" opacity=".28" filter="url(#blur40)"/>
  <rect y="${floorY}" width="${W}" height="${H - floorY}" fill="${c.lin(shade(floor, 0.1), shade(floor, -0.3))}"/>
  <rect y="${floorY - 10}" width="${W}" height="14" fill="${shade(wall, -0.18)}"/>
  <path d="M0 ${floorY + 40}h${W}M0 ${floorY + 110}h${W}" stroke="#000" stroke-opacity=".06" stroke-width="2"/>`;
}

/* composição de cada tipo de loja: [objeto, x(0..1), base(0..1 do piso) ou 'w' parede, escala] */
const LAYOUTS = {
  moveis: { a: [['sofa', 0.4, 0.5, 3.1], ['floorlamp', 0.8, 0.45, 2.7], ['rug', 0.4, 0.78, 3.6, 'floor']], b: [['armchair', 0.35, 0.55, 3.6], ['table', 0.72, 0.5, 3.4]] },
  planejados: { a: [['kitchen', 0.5, 0.4, 3.6], ['pendant', 0.3, 'w', 1.5, 0.0], ['pendant', 0.7, 'w', 1.5, 0.0]], b: [['wardrobe', 0.36, 0.5, 3.4], ['shelf', 0.74, 0.5, 3.4]] },
  pedras: { a: [['slab', 0.35, 0.5, 3.8], ['slab', 0.7, 0.5, 3.2]], b: [['basin', 0.5, 0.5, 4.0]] },
  vidros: { a: [['glass', 0.3, 0.5, 3.6], ['mirror', 0.62, 0.5, 3.4], ['glass', 0.82, 0.5, 2.8]], b: [['glass', 0.4, 0.5, 4.2], ['window', 0.78, 'w', 2.6, 90]] },
  revest: { a: [['tiles', 0.32, 0.5, 3.6], ['tiles', 0.62, 0.5, 3.6], ['slab', 0.84, 0.5, 2.8]], b: [['tiles', 0.5, 0.5, 5.0]] },
  gesso: { a: [['ceiling', 0.5, 'w', 5.6, -10], ['sofa', 0.5, 0.62, 2.6]], b: [['ceiling', 0.3, 'w', 3.8, 70], ['ceiling', 0.75, 'w', 3.4, 90]] },
  tecidos: { a: [['curtain', 0.35, 'w', 3.5, 30], ['roll', 0.74, 0.5, 3.4]], b: [['blind', 0.3, 'w', 3.6, 40], ['cushion', 0.72, 0.55, 4.0]] },
  arquitetura: { a: [['blueprint', 0.34, 0.55, 3.8], ['table', 0.7, 0.5, 3.2], ['plant', 0.9, 0.5, 2.4]], b: [['blueprint', 0.5, 0.55, 5.0]] },
  iluminacao: { a: [['pendant', 0.25, 'w', 2.0, 0], ['pendant', 0.5, 'w', 2.6, 0], ['pendant', 0.75, 'w', 2.0, 0], ['tablelamp', 0.5, 0.55, 3.0]], b: [['floorlamp', 0.3, 0.5, 3.6], ['sconce', 0.62, 'w', 3.0, 150], ['tablelamp', 0.82, 0.55, 3.0]] },
  automacao: { a: [['device', 0.32, 0.5, 3.6], ['led', 0.7, 'w', 2.8, 60]], b: [['device', 0.5, 0.5, 4.8]] },
  paisagismo: { a: [['vgarden', 0.3, 'w', 3.6, 40], ['plant', 0.66, 0.5, 3.6], ['plant', 0.86, 0.45, 2.6]], b: [['plant', 0.4, 0.5, 4.4], ['deck', 0.78, 0.6, 3.4]] },
  colchoes: { a: [['bed', 0.45, 0.55, 3.4], ['tablelamp', 0.86, 0.5, 2.6]], b: [['mattress', 0.4, 0.55, 3.6], ['cushion', 0.82, 0.55, 3.0]] },
  tintas: { a: [['can', 0.35, 0.55, 3.6], ['palette', 0.74, 0.5, 3.6]], b: [['roller', 0.35, 0.55, 3.8], ['can', 0.75, 0.55, 3.0]] },
  portas: { a: [['door', 0.26, 0.5, 3.4], ['door', 0.5, 0.5, 3.4], ['door', 0.74, 0.5, 3.4]], b: [['door', 0.5, 0.5, 4.6]] },
  esquadrias: { a: [['window', 0.28, 'w', 3.0, 60], ['window', 0.55, 'w', 3.0, 60], ['glass', 0.82, 0.5, 3.0]], b: [['window', 0.5, 'w', 4.6, 20]] },
  materiais: { a: [['material', 0.3, 0.55, 3.6], ['bag', 0.62, 0.5, 3.2], ['pipes', 0.84, 0.5, 2.8]], b: [['tools', 0.4, 0.55, 3.8], ['bag', 0.8, 0.5, 3.2]] },
  decoracao: { a: [['sideboard', 0.4, 0.5, 3.0], ['frames', 0.4, 'w', 3.0, 80], ['vase', 0.78, 0.5, 3.0]], b: [['vase', 0.34, 0.55, 4.2], ['candles', 0.7, 0.55, 3.8]] },
};

function items(c, kind, which, W, floorY) {
  const spec = [...LAYOUTS[kind][which]].sort((a, b) => (a[0] === 'rug' ? -1 : 0) - (b[0] === 'rug' ? -1 : 0));
  return spec.map(([art, fx, fy, s, extra]) => {
    const x = fx * W;
    if (fy === 'w') return hang(c, art, x, extra ?? 40, s);
    const base = floorY + (fy ?? 0.5) * (900 - floorY) * 0.9 - 10;
    if (extra === 'floor') return place(c, art, x, base, s);
    return place(c, art, x, base, s);
  }).join('');
}

export function sceneInterior(palette, kind, which, W = 1600, H = 900, tone = 0) {
  const c = new Ctx(palette);
  const floorY = Math.round(H * 0.72);
  const body = room(c, W, H, floorY, tone) + items(c, kind, which, W, floorY) + `<rect width="${W}" height="${H}" fill="${c.rad('#00000000', '#00000030', 0.5, 0.45, 0.8)}"/>`;
  return wrap(c, W, H, body);
}

/* fachada: prédio, vitrine com peças do ramo da loja, letreiro com o nome */
export function sceneStorefront(palette, kind, name, subtitle, fontStack, W = 1600, H = 900) {
  const c = new Ctx(palette);
  const sky = c.lin('#2a3350', '#f2b17a');
  const body = c.lin(shade(palette.p, 0.05), shade(palette.p, -0.25));
  const bx = 170; const bw = W - 340; const by = 250; const bh = H - 250 - 150;
  const winX = bx + 70; const winW = bw - 140; const winY = by + 190; const winH = bh - 190 - 36;
  const inner = (() => {
    const cc = new Ctx(palette); // objetos da vitrine desenhados em escala pequena
    const spec = [...LAYOUTS[kind].a, ...LAYOUTS[kind].b].filter((it) => it[0] !== 'rug' && it[2] !== 'w').slice(0, 3);
    let s = '';
    spec.forEach(([art, fx, fy, sc, extra], i) => {
      const x = winX + (0.17 + i * 0.33) * winW;
      const scale = Math.min(1.75, sc * 0.5);
      s += fy === 'w' ? hang(cc, art, x, winY + 14 + (typeof extra === 'number' ? Math.min(extra, 40) : 10), scale * 0.8) : place(cc, art, x, winY + winH - 8, scale);
    });
    c.defs.push(...cc.defs);
    return s;
  })();
  const font = fontStack;
  const signW = Math.min(bw - 120, 40 + name.length * 46);
  const signX = W / 2 - signW / 2;
  const grad = c.lin(shade(palette.p, 0.18), shade(palette.p, -0.35));
  const svg = `<rect width="${W}" height="${H}" fill="${sky}"/>
  <ellipse cx="${W * 0.2}" cy="${H * 0.55}" rx="420" ry="220" fill="#ffd9a0" opacity=".35" filter="url(#blur40)"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 210 - 40}" y="${120 + (i % 3) * 36}" width="170" height="${H}" fill="#1b2238" opacity=".5"/>`).join('')}
  <rect y="${H - 150}" width="${W}" height="150" fill="${c.lin('#4a4a50', '#2a2a30')}"/>
  <rect y="${H - 150}" width="${W}" height="14" fill="#6b6b73"/>
  <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="${body}"/>
  <rect x="${bx}" y="${by}" width="${bw}" height="14" fill="${shade(palette.p, 0.25)}"/>
  <rect x="${signX}" y="${by + 40}" width="${signW}" height="104" rx="14" fill="${grad}" stroke="${palette.a}" stroke-width="4"/>
  <text x="${W / 2}" y="${by + 106}" text-anchor="middle" font-family="${font}" font-size="${Math.min(64, (signW - 40) / (name.length * 0.62))}" font-weight="700" fill="#fff8ec" letter-spacing="1">${esc(name)}</text>
  <text x="${W / 2}" y="${by + 132}" text-anchor="middle" font-family="Montserrat, sans-serif" font-size="17" font-weight="600" fill="${palette.a}" letter-spacing="6">${esc(subtitle.toUpperCase())}</text>
  <rect x="${winX - 10}" y="${winY - 10}" width="${winW + 20}" height="${winH + 20}" rx="8" fill="${shade(palette.p, -0.4)}"/>
  <rect x="${winX}" y="${winY}" width="${winW}" height="${winH}" fill="${c.lin('#ffe9b8', '#e9b872')}"/>
  <rect x="${winX}" y="${winY + winH - 60}" width="${winW}" height="60" fill="${c.lin('#b98f5f', '#7e5a37')}"/>
  <clipPath id="winclip"><rect x="${winX}" y="${winY}" width="${winW}" height="${winH}"/></clipPath><g clip-path="url(#winclip)">${inner}</g>
  <path d="M${winX + 30} ${winY}l140 ${winH}M${winX + 140} ${winY}l180 ${winH}" stroke="#fff" stroke-opacity=".16" stroke-width="30"/>
  ${[0.33, 0.66].map((f) => `<rect x="${winX + winW * f - 4}" y="${winY}" width="8" height="${winH}" fill="${shade(palette.p, -0.4)}"/>`).join('')}
  <path d="M${bx + 10} ${by + 170}h${bw - 20}l-24 -26h${-(bw - 68)}z" fill="${palette.a}" opacity=".95"/>
  <rect x="${bx + 10}" y="${by + 168}" width="${bw - 20}" height="8" fill="${shade(palette.a, -0.25)}"/>
  <ellipse cx="${W / 2}" cy="${H - 20}" rx="${bw / 2}" ry="40" fill="${c.rad('#ffd48a99', '#ffd48a00')}"/>
  ${place(c, 'plant', bx - 50, H - 120, 1.15)}${place(c, 'plant', bx + bw + 50, H - 120, 1.15)}
  <rect width="${W}" height="${H}" fill="${c.rad('#00000000', '#00000040', 0.5, 0.5, 0.78)}"/>`;
  return wrap(c, W, H, svg);
}

/* imagem de produto: objeto sobre fundo suave da paleta da loja */
export function sceneProduct(palette, art, variant = 0, W = 800, H = 600) {
  const c = new Ctx(palette);
  const bgA = mix(palette.bg, palette.a, [0, 0.16, 0.08, 0.24][variant % 4]);
  const fn = ART[art] ? art : 'vase';
  const s = fn === 'sofa' || fn === 'bed' || fn === 'mattress' || fn === 'kitchen' ? 3.1 : fn === 'wardrobe' || fn === 'shelf' || fn === 'door' || fn === 'window' ? 2.9 : 3.3;
  const body = `<rect width="${W}" height="${H}" fill="${c.lin(shade(bgA, 0.1), shade(bgA, -0.08), 'd')}"/>
  <ellipse cx="${W * 0.5}" cy="${H * 0.47}" rx="${W * 0.34}" ry="${H * 0.36}" fill="#fff" opacity=".4" filter="url(#blur40)"/>
  <ellipse cx="${W / 2}" cy="${H * 0.86}" rx="${W * 0.42}" ry="26" fill="#000" opacity=".1" filter="url(#blur6)"/>
  <g transform="${variant % 3 === 1 ? `translate(${W} 0) scale(-1 1)` : ''}">${place(c, fn, W / 2 + (variant % 3 === 2 ? 30 : 0), H * 0.86, s * (variant % 4 === 3 ? 0.92 : 1))}</g>
  <rect width="${W}" height="${H}" fill="${c.rad('#00000000', '#00000018', 0.5, 0.5, 0.85)}"/>`;
  return wrap(c, W, H, body);
}

/* logo quadrado com fundo próprio (funciona sobre claro e escuro) */
export function logoSvg(palette, name, subtitle, variant, fonts, S = 600) {
  const c = new Ctx(palette);
  const words = name.split(/\s+/).filter((w) => !['de', 'da', 'do', 'e', '&'].includes(w.toLowerCase()));
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2)).toUpperCase();
  const dark = variant % 2 === 0;
  const bg = dark ? shade(palette.p, -0.45) : palette.bg;
  const fg = dark ? '#fff8ec' : shade(palette.p, -0.25);
  const ac = dark ? palette.a : palette.p;
  const serif = fonts.serif; const sans = fonts.sans;
  // nome em até duas linhas
  const lines = (() => {
    if (name.length <= 12) return [name];
    const mid = Math.round(words.length / 2);
    return words.length > 1 ? [words.slice(0, mid).join(' '), words.slice(mid).join(' ')] : [name];
  })();
  const fs = Math.min(64, 440 / Math.max(...lines.map((l) => l.length)) * 1.45);
  const mark = (() => {
    const cx = S / 2; const cy = S * 0.36;
    switch (variant % 6) {
      case 0: return `<circle cx="${cx}" cy="${cy}" r="92" fill="none" stroke="${ac}" stroke-width="5"/><text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="${serif}" font-size="88" font-weight="700" fill="${fg}">${esc(initials)}</text>`;
      case 1: return `<rect x="${cx - 84}" y="${cy - 84}" width="168" height="168" rx="22" fill="${ac}"/><text x="${cx}" y="${cy + 28}" text-anchor="middle" font-family="${sans}" font-size="80" font-weight="800" fill="${bg}">${esc(initials)}</text>`;
      case 2: return `<path d="M${cx - 80} ${cy + 86}V${cy - 10}a80 80 0 0 1 160 0V${cy + 86}z" fill="none" stroke="${ac}" stroke-width="6"/><text x="${cx}" y="${cy + 34}" text-anchor="middle" font-family="${serif}" font-size="84" font-weight="700" fill="${fg}">${esc(initials)}</text>`;
      case 3: return `<polygon points="${cx},${cy - 98} ${cx + 85},${cy - 49} ${cx + 85},${cy + 49} ${cx},${cy + 98} ${cx - 85},${cy + 49} ${cx - 85},${cy - 49}" fill="${ac}"/><text x="${cx}" y="${cy + 28}" text-anchor="middle" font-family="${sans}" font-size="76" font-weight="800" fill="${bg}">${esc(initials)}</text>`;
      case 4: return `<circle cx="${cx}" cy="${cy}" r="88" fill="${ac}"/><circle cx="${cx}" cy="${cy}" r="72" fill="none" stroke="${bg}" stroke-width="3" stroke-opacity=".7"/><text x="${cx}" y="${cy + 28}" text-anchor="middle" font-family="${serif}" font-size="80" font-weight="700" fill="${bg}">${esc(initials)}</text>`;
      default: return `<rect x="${cx - 100}" y="${cy - 62}" width="200" height="124" rx="62" fill="none" stroke="${ac}" stroke-width="6"/><text x="${cx}" y="${cy + 28}" text-anchor="middle" font-family="${sans}" font-size="76" font-weight="800" fill="${fg}">${esc(initials)}</text>`;
    }
  })();
  const nameY = S * 0.64;
  const text = lines.map((l, i) => `<text x="${S / 2}" y="${nameY + i * (fs + 8)}" text-anchor="middle" font-family="${variant % 3 === 1 ? sans : serif}" font-size="${fs}" font-weight="${variant % 3 === 1 ? 800 : 700}" fill="${fg}" letter-spacing="${variant % 3 === 1 ? 2 : 0.5}">${esc(variant % 3 === 1 ? l.toUpperCase() : l)}</text>`).join('');
  const subY = nameY + lines.length * (fs + 8) + 18;
  const svg = `<rect width="${S}" height="${S}" fill="${bg}"/><rect x="18" y="18" width="${S - 36}" height="${S - 36}" rx="14" fill="none" stroke="${ac}" stroke-opacity=".45" stroke-width="2"/>${mark}${text}<rect x="${S / 2 - 34}" y="${subY - 14}" width="68" height="3" fill="${ac}"/><text x="${S / 2}" y="${subY + 22}" text-anchor="middle" font-family="${sans}" font-size="19" font-weight="600" fill="${ac}" letter-spacing="5">${esc(subtitle.toUpperCase())}</text>`;
  return wrap(c, S, S, svg);
}
