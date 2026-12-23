#!/usr/bin/env node
/*
 * Gera o conteúdo completo das 24 lojas do G+ (textos, produtos, serviços, cupons) e as imagens próprias.
 *
 *   node tools/lojas/build.mjs            só os dados (JSON) e o CREDITOS-lojas.md
 *   node tools/lojas/build.mjs --images   também redesenha as imagens em public/assets/img/lojas/<loja>/
 *   node tools/lojas/build.mjs --images --only=breton
 *
 * Requisitos para --images: Playwright (Chromium) e as fontes de @fontsource (playfair-display, cormorant-garamond,
 * montserrat) numa pasta; informe com FONTS_DIR=/caminho/node_modules/@fontsource e CHROMIUM_PATH se preciso.
 *
 * Saídas:
 *   server/seed-data/lojas-conteudo.json   conteúdo lido por `npm run seed:lojas` (banco)
 *   server/seed-data/stores.json e src/data/demo/stores.json                       cadastro das lojas (modo sem API)
 *   server/seed-data/initialState.json e src/data/demo/initialState.json           produtos e cupons
 *   CREDITOS-lojas.md                      origem de cada imagem
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KINDS, STORES } from './content.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const withImages = args.includes('--images');
const only = args.find((a) => a.startsWith('--only='))?.slice(7);

const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const writeJson = (p, v) => writeFileSync(join(root, p), `${JSON.stringify(v, null, 1)}\n`);

const legacyStores = readJson('server/seed-data/stores.json');
const legacyStoreById = new Map(legacyStores.map((s) => [s.id, s]));
const initial = readJson('server/seed-data/initialState.json');
const legacyProducts = initial.products.filter((p) => /^(ST|SKU)-\d+$/.test(p.id));

export const CONTENT_VERSION = 'lojas-v1';
const NOTE = 'Conteúdo demonstrativo coerente com o ramo da loja; confirmar textos, produtos, horários e contatos com o cliente.';

const pad = (n) => String(n).padStart(2, '0');
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const phoneOf = (i, n) => `(91) 90000-${pad(i + 1)}${pad(n)}`;

/* ---------- monta os registros ---------- */
const stores = [];
const products = [];
const coupons = [];
const credits = [];

STORES.forEach((def, index) => {
  const legacy = legacyStoreById.get(def.id);
  if (!legacy) throw new Error(`Loja ${def.id} não está no cadastro atual.`);
  const kind = KINDS[def.kind];
  const name = legacy.name;
  const label = def.label ?? kind.label;
  const segment = def.segment ?? (legacy.segment && legacy.segment !== 'A confirmar' && !/a confirmar/i.test(legacy.segment) ? legacy.segment : label);
  const dir = `assets/img/lojas/${def.id}`;
  const slug = def.id;

  const about = [
    `${name} é uma loja de ${lower(label)} em Belém (PA) e integra a rede Grupo G+. ${kind.pitch} ${def.focus}`,
    `${kind.process} Pelo G+, arquitetos e clientes encontram os produtos e serviços da loja, pedem orçamento e acompanham o atendimento em um só lugar.`,
  ];

  const store = {
    ...legacy,
    segment,
    img: `${dir}/capa.webp`,
    city: legacy.city,
    status: 'Perfil ativo no G+',
    description: `${name} é uma loja de ${lower(label)} em Belém (PA). ${kind.pitch}`,
    tagline: def.tag,
    about,
    mission: kind.mission,
    vision: kind.vision,
    values: kind.values,
    perks: kind.perks,
    logo: `${dir}/logo.webp`,
    gallery: [`${dir}/capa.webp`, `${dir}/galeria-1.webp`, `${dir}/galeria-2.webp`],
    address: `Bairro ${def.hood}, Belém – PA`,
    phone: phoneOf(index, 0),
    whatsapp: phoneOf(index, 1),
    contactEmail: `contato@${slug}.example`,
    hours: def.hours,
    demoContent: true,
    contentVersion: CONTENT_VERSION,
    contentNote: NOTE,
  };
  stores.push(store);

  /* produtos: os que já existiam (mesmo id) ganham imagem e descrição coerentes; completa até 7 itens publicados + 2 serviços */
  const legacyOwn = legacyProducts.filter((p) => p.store === slug);
  const mine = [];
  const artFor = (n) => (kind.products.find((p) => p[0].toLowerCase() === n.toLowerCase()) ?? [])[1];
  for (const p of legacyOwn) {
    const generic = /Stitch|demonstrativo|consultar/i.test(p.description ?? '') || /^Item /i.test(p.description ?? '');
    mine.push({ ...p, legacy: true, art: artFor(p.name) ?? null, descriptionFix: generic });
  }
  const publishedLegacy = legacyOwn.filter((p) => p.status === 'Publicado').length;
  const existingNames = new Set(legacyOwn.map((p) => p.name.toLowerCase()));
  let seq = 1;
  for (const [pname, art, desc, cat] of kind.products) {
    if (existingNames.has(pname.toLowerCase())) continue;
    if (publishedLegacy + mine.filter((m) => !m.legacy && m.status === 'Publicado' && m.category !== 'Serviço').length >= 7) break;
    mine.push({ id: `${slug}-${pad(seq)}`, name: pname, category: cat ?? kind.category, store: slug, art, description: desc, status: 'Publicado', demo: true });
    seq += 1;
  }
  kind.services.forEach(([sname, sdesc]) => {
    mine.push({ id: `${slug}-s${seq}`, name: sname, category: 'Serviço', store: slug, art: 'blueprint', description: sdesc, status: 'Publicado', demo: true });
    seq += 1;
  });
  for (const m of mine) {
    const art = m.art ?? null;
    const rec = {
      id: m.id, name: m.name, category: m.category, store: slug,
      img: `${dir}/produtos/${m.id}.webp`,
      description: m.descriptionFix ? `${m.name}: ${m.category.toLowerCase()} com atendimento pela loja ${name}. Consulte a loja para medidas, acabamentos e prazos.` : m.description,
      status: m.status, demo: true, contentVersion: CONTENT_VERSION,
    };
    products.push({ ...rec, _art: art });
  }

  /* cupons de exemplo da loja */
  coupons.push(
    { id: `CUP-${slug}-1`, code: `G${pad(index + 1)}BEMVINDO`, name: 'Boas-vindas G+', store: slug, rule: 'Condição de boas-vindas para quem chega pelo Grupo G+. Consulte a loja para as regras.', validity: '31/03/2027', status: 'Ativo', uses: 0, demo: true, contentVersion: CONTENT_VERSION },
    { id: `CUP-${slug}-2`, code: `G${pad(index + 1)}PROJETO`, name: `${kind.services[0][0]} com condição G+`, store: slug, rule: 'Benefício para projetos indicados por arquitetos da rede G+. Consulte a loja para as regras.', validity: '30/04/2027', status: 'Ativo', uses: 0, demo: true, contentVersion: CONTENT_VERSION },
  );

  credits.push({ slug, name, dir, kind: def.kind });
});

/* ---------- gravação dos dados ---------- */
const cleanProducts = products.map(({ _art, ...rest }) => rest);
writeJson('server/seed-data/lojas-conteudo.json', {
  version: CONTENT_VERSION,
  note: NOTE,
  stores: Object.fromEntries(stores.map((s) => [s.id, s])),
  products: cleanProducts,
  coupons,
});

/* o cadastro das lojas e o estado inicial (modo sem API) também passam a ter o conteúdo completo */
const mergedStores = legacyStores.map((s) => stores.find((n) => n.id === s.id) ?? s);
writeJson('server/seed-data/stores.json', mergedStores);
writeJson('src/data/demo/stores.json', mergedStores);

const touched = new Set(STORES.map((s) => s.id));
const mergeCollection = (list, fresh) => {
  const ids = new Set(fresh.map((f) => f.id));
  const out = list.map((item) => fresh.find((f) => f.id === item.id) ?? item);
  for (const f of fresh) if (!list.some((i) => i.id === f.id)) out.push(f);
  void ids;
  return out;
};
for (const file of ['server/seed-data/initialState.json', 'src/data/demo/initialState.json']) {
  const state = readJson(file);
  state.products = mergeCollection(state.products, cleanProducts);
  state.coupons = mergeCollection(state.coupons ?? [], coupons);
  writeJson(file, state);
}
void touched;

/* ---------- créditos ---------- */
const lines = [
  '# Créditos das imagens das lojas',
  '',
  'Todas as imagens de `public/assets/img/lojas/` (logos, fachadas, galerias e imagens de produtos e serviços) são **ilustrações vetoriais próprias do G+**,',
  'desenhadas por `tools/lojas/` (SVG renderizado em WebP). Não há fotos, logos nem marcas de terceiros. Nenhuma delas é a marca ou o espaço real da loja.',
  '',
  '- Autoria: equipe G+ (geradas por script, reprodutíveis com `node tools/lojas/build.mjs --images`).',
  '- Licença: uso livre dentro da plataforma G+; sem restrição de terceiros. Fontes dos logos: Playfair Display, Cormorant Garamond e Montserrat (licença SIL OFL 1.1, via @fontsource).',
  '- Natureza: **conteúdo demonstrativo**. Trocar pelas fotos e logos oficiais assim que o cliente enviar (a loja também pode trocar pelo painel "Minha vitrine").',
  '',
  '## Dados demonstrativos a confirmar com o cliente',
  '',
  '- Textos institucionais, missão, visão, valores, produtos, serviços, cupons e horários de cada loja: modelos coerentes com o ramo, não são informações oficiais.',
  '- Bairro, telefone, WhatsApp e e-mail: de exemplo. Os telefones usam o prefixo 90000 (que não existe) e os e-mails usam o domínio reservado `.example`.',
  '- Mantidos do cadastro do cliente: nome, Instagram, cidade e responsável.',
  '- Cada registro gravado leva `demoContent: true` e `contentVersion` no banco, para localizar tudo o que ainda precisa de confirmação.',
  '',
  '## Arquivos por loja',
  '',
  '| Loja | Pasta | Arquivos |',
  '| --- | --- | --- |',
  ...credits.map((c) => `| ${c.name} | \`public/${c.dir}/\` | logo.webp, capa.webp, galeria-1.webp, galeria-2.webp, produtos/*.webp (${products.filter((p) => p.store === c.slug).length}) |`),
  '',
];
writeFileSync(join(root, 'CREDITOS-lojas.md'), lines.join('\n'));

console.log(`Dados: ${stores.length} lojas, ${products.length} produtos/serviços, ${coupons.length} cupons.`);

/* ---------- imagens ---------- */
if (withImages) {
  const { openRenderer } = await import('./renderer.mjs');
  const { sceneInterior, sceneStorefront, sceneProduct, logoSvg } = await import('./scenes.mjs');
  const r = await openRenderer();
  const FONTS = [
    { serif: "'Playfair Display', serif", sans: 'Montserrat, sans-serif' },
    { serif: "'Cormorant Garamond', serif", sans: 'Montserrat, sans-serif' },
    { serif: 'Montserrat, sans-serif', sans: 'Montserrat, sans-serif' },
  ];
  let count = 0;
  for (const [index, def] of STORES.entries()) {
    if (only && def.id !== only) continue;
    const kind = KINDS[def.kind];
    const [bg, p, a] = def.pal;
    const palette = { bg, p, a };
    const name = legacyStoreById.get(def.id).name;
    const label = def.label ?? kind.label;
    const fonts = FONTS[index % 3];
    const out = join(root, 'public/assets/img/lojas', def.id);
    mkdirSync(join(out, 'produtos'), { recursive: true });
    const save = (file, buf) => { writeFileSync(join(out, file), buf); count += 1; };
    save('capa.webp', await r.render(sceneStorefront(palette, kind.scene, name, label, fonts.serif), 1600, 900, 0.74, 1440));
    save('galeria-1.webp', await r.render(sceneInterior(palette, kind.scene, 'a'), 1600, 900, 0.74, 1200));
    save('galeria-2.webp', await r.render(sceneInterior(palette, kind.scene, 'b', 1600, 900, 1), 1600, 900, 0.74, 1200));
    save('logo.webp', await r.render(logoSvg(palette, name, label, index, fonts), 600, 600, 0.88, 480));
    for (const [i, prod] of products.filter((x) => x.store === def.id).entries()) {
      const art = prod._art ?? (await import('./art.mjs')).artFor(prod.name);
      save(`produtos/${prod.id}.webp`, await r.render(sceneProduct(palette, art, i), 800, 600, 0.76, 560));
    }
    console.log(`  ${def.id}: ok`);
  }
  await r.close();
  console.log(`Imagens: ${count} arquivos.`);
}
