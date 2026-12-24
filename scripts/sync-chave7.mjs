// Puxa os imóveis do site da Grande Conquista na Chave7 e grava data/imoveis.json
// mais as fotos de capa otimizadas em public/img/imoveis/.
// A Chave7 continua sendo a fonte: o Paulo cadastra lá, este script copia pro site.
// Uso: node scripts/sync-chave7.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const cfg = JSON.parse(await fs.readFile(path.join(ROOT, 'data/business.json'), 'utf8'));
const BASE = cfg.catalogo.base; // ex.: https://grandeconquista.com/grandeconquista
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; GrandeConquistaSite/1.0)', 'accept-language': 'pt-BR' };
const IMG_DIR = path.join(ROOT, 'public/img/imoveis');
const VITRINE_TAM = 12;

async function get(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} em ${url}`);
  return r.text();
}

// O site da Chave7 é Next.js: os dados vêm em pedaços self.__next_f.push([1,"..."])
function flight(html) {
  const out = [];
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(html))) out.push(JSON.parse('"' + m[1] + '"'));
  return out.join('');
}

// Lê um objeto/array JSON a partir da posição i (respeitando strings)
function grab(txt, i) {
  const open = txt[i], close = open === '{' ? '}' : ']';
  let depth = 0, str = false;
  for (let j = i; j < txt.length; j++) {
    const c = txt[j];
    if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return txt.slice(i, j + 1);
  }
  return null;
}

function props(txt) {
  const found = new Map();
  const re = /\{"id":"[0-9a-f-]{36}","externalId":"c7-\d+"/g;
  let m;
  while ((m = re.exec(txt))) {
    const raw = grab(txt, m.index);
    if (!raw) continue;
    try {
      const p = JSON.parse(raw.replace(/"\$D([^"]+)"/g, '"$1"'));
      if (!found.has(p.externalId)) found.set(p.externalId, p);
    } catch { /* objeto com referência do Next: ignora */ }
  }
  return [...found.values()];
}

function total(txt) {
  const m = txt.match(/"total":(\d+)/);
  return m ? Number(m[1]) : null;
}

function nome(p) {
  const q = p.bedrooms ? ` com ${p.bedrooms} ${p.bedrooms === 1 ? 'quarto' : 'quartos'}` : '';
  if (p.type === 'Terreno') return p.area ? `Terreno de ${p.area} m²` : 'Terreno';
  return `${p.type}${q}`;
}

function limpa(p, destaque = false) {
  const fotos = (p.images || []).sort((a, b) => a.position - b.position).map((i) => i.url);
  return {
    codigo: p.externalId.toUpperCase(),
    slug: p.slug,
    url: `${BASE}/imovel/${p.slug}`,
    tipo: p.type,
    nome: nome(p),
    bairro: p.district,
    cidade: p.city,
    preco: p.price || null,
    condominio: p.condominiumPrice || null,
    quartos: p.bedrooms || null,
    suites: p.suites || null,
    banheiros: p.bathrooms || null,
    vagas: p.parkingSpaces || null,
    areaTerreno: p.area || null,
    areaConstruida: p.builtArea || null,
    financiamento: /aceita financiamento/i.test(p.description || ''),
    destaque,
    atualizado: p.updatedAt,
    fotoOrigem: fotos[0] || null,
    fotosOrigem: fotos.slice(0, 4),
  };
}

async function capa(item) {
  if (!item.fotosOrigem?.length) return null;
  const nomeArq = item.codigo.toLowerCase();
  const alvo = path.join(IMG_DIR, `${nomeArq}-720.webp`);
  try { await fs.access(alvo); return `img/imoveis/${nomeArq}`; } catch {}
  for (const url of item.fotosOrigem) {
    try {
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      const img = sharp(buf).rotate();
      await img.clone().resize({ width: 720, height: 900, fit: 'cover' }).webp({ quality: 78 }).toFile(alvo);
      await img.clone().resize({ width: 1200, height: 1500, fit: 'cover' }).webp({ quality: 80 }).toFile(path.join(IMG_DIR, `${nomeArq}-1200.webp`));
      return `img/imoveis/${nomeArq}`;
    } catch { /* formato que o sharp não lê (ex.: HEIC): tenta a próxima foto */ }
  }
  return null;
}

async function main() {
  await fs.mkdir(IMG_DIR, { recursive: true });
  const home = flight(await get(BASE.replace(/\/grandeconquista$/, '/')));
  const hiTxt = home.slice(home.indexOf('"highlights":['));
  const destaques = props(grab(hiTxt, hiTxt.indexOf('[')) || '').filter((p) => p.status === 'available');

  const pool = new Map();
  let totalGeral = null;
  for (const tipo of ['Casa', 'Apartamento', 'Terreno']) {
    const t = flight(await get(`${BASE}/imoveis?tipo=${tipo}`));
    for (const p of props(t)) if (p.status === 'available' && p.published) pool.set(p.externalId, p);
  }
  totalGeral = total(flight(await get(`${BASE}/imoveis`)));

  // Contagem por bairro (filtro "bairro" do catálogo)
  const bairros = [];
  for (const b of cfg.bairros) {
    const n = total(flight(await get(`${BASE}/imoveis?bairro=${encodeURIComponent(b.nome)}`)));
    bairros.push({ ...b, total: n });
  }

  // Vitrine: destaques do painel primeiro, depois códigos escolhidos, depois mistura automática
  let escolhidos = [];
  try { escolhidos = JSON.parse(await fs.readFile(path.join(ROOT, 'data/vitrine.json'), 'utf8')).codigos || []; } catch {}
  const vitrine = [];
  const usado = new Set();
  const add = (p, d) => { if (!p || usado.has(p.externalId) || !(p.images || []).length) return; usado.add(p.externalId); vitrine.push(limpa(p, d)); };
  destaques.forEach((p) => add(p, true));
  escolhidos.forEach((c) => add(pool.get(c.toLowerCase()), false));
  const porTipo = { Casa: [], Apartamento: [], Terreno: [] };
  for (const p of pool.values()) porTipo[p.type]?.push(p);
  const ordem = ['Casa', 'Apartamento', 'Casa', 'Terreno', 'Apartamento', 'Casa'];
  let k = 0, guarda = 0;
  while (vitrine.length < VITRINE_TAM && guarda++ < 200) {
    const lista = porTipo[ordem[k++ % ordem.length]];
    const bairrosNaVitrine = new Set(vitrine.map((v) => v.bairro));
    const i = lista.findIndex((p) => !usado.has(p.externalId) && p.price && !bairrosNaVitrine.has(p.district));
    const j = i >= 0 ? i : lista.findIndex((p) => !usado.has(p.externalId) && p.price);
    if (j >= 0) add(lista.splice(j, 1)[0], false);
  }

  const catalogo = [...pool.values()].map((p) => limpa(p, destaques.some((d) => d.externalId === p.externalId)));
  for (const it of [...vitrine, ...catalogo]) it.foto = await capa(it);

  // Apaga fotos de imóveis que saíram
  const vivos = new Set([...vitrine, ...catalogo].map((i) => i.codigo.toLowerCase()));
  for (const f of await fs.readdir(IMG_DIR)) if (!vivos.has(f.replace(/-(720|1200)\.webp$/, ''))) await fs.unlink(path.join(IMG_DIR, f));

  const out = {
    atualizadoEm: new Date().toISOString(),
    fonte: BASE,
    totalCatalogo: totalGeral,
    vitrine: vitrine.filter((c) => c.foto).map(({ fotoOrigem, fotosOrigem, ...r }) => r),
    catalogo: catalogo.filter((c) => c.foto).map(({ fotoOrigem, fotosOrigem, ...r }) => r),
    bairros,
  };
  await fs.writeFile(path.join(ROOT, 'data/imoveis.json'), JSON.stringify(out, null, 2));
  console.log(`ok: ${out.vitrine.length} na vitrine, ${out.catalogo.length} no catálogo local, ${totalGeral} na Chave7`);
}

main().catch((e) => { console.error('Falhou a sincronização:', e.message); process.exit(1); });
