// Gera o site estático em dist/ a partir de data/ e src/.
// Caminhos relativos: funciona na prévia (/grande-conquista-preview/) e no domínio.
// Uso: node scripts/build.mjs
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { criarBlog } from './blog.mjs';

// Crédito da Uni no rodapé: desligado em 28/12/2026 (site dela fora do ar). Trocar para true quando voltar.
const CREDITO_UNI = false;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const DIST = path.join(ROOT, 'dist');
const biz = JSON.parse(await fs.readFile(path.join(ROOT, 'data/business.json'), 'utf8'));
const im = JSON.parse(await fs.readFile(path.join(ROOT, 'data/imoveis.json'), 'utf8'));

const PREVIEW = !!biz.preview;
const BASE_URL = PREVIEW ? biz.previewUrl : biz.siteUrl; // termina com /
const BASE_PATH = new URL(BASE_URL).pathname; // usado só no 404
const CATALOG = biz.catalogo.base + '/imoveis';
const TOTAL = im.totalCatalogo || 0;
const ANO = new Date().getFullYear();

/* ---------------- utilidades ---------------- */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (msg) => `https://wa.me/${biz.whatsapp}?text=${encodeURIComponent(msg)}`;
const num = (n) => new Intl.NumberFormat('pt-BR').format(n);
const brl = (n) => (n ? 'R$ ' + num(n) : 'Consulte o valor');
const cat = (params = {}) => {
  const u = new URL(CATALOG);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  return u.toString();
};
const ic = (name, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const ext = 'target="_blank" rel="noopener"';
const hash = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);

const MSG = {
  header: 'Olá! Estou no site da Grande Conquista e gostaria de conversar com um corretor.',
  hero: 'Olá! Estou procurando um imóvel em Uberlândia e gostaria de receber orientação da Grande Conquista.',
  ajuda: 'Olá! Estou no site da Grande Conquista e gostaria de ajuda para encontrar um imóvel. Procuro:',
  bairro: (b) => `Olá! Gostaria de receber opções de imóveis no bairro ${b}, em Uberlândia.`,
  bairros: 'Olá! Gostaria de receber opções de imóveis em um bairro específico de Uberlândia.',
  imovel: (p) => `Olá! Vi o imóvel ${p.nome.toLowerCase()} no ${p.bairro}, código ${p.codigo}, no site da Grande Conquista e gostaria de saber mais.`,
  dono: 'Olá! Gostaria de anunciar um imóvel com a Grande Conquista.',
  fin: 'Olá! Gostaria de receber orientação sobre financiamento imobiliário com a Grande Conquista.',
  indica: 'Olá! Vi o programa Indicou, Ganhou, no site da Grande Conquista e gostaria de saber como participar.',
  sobre: 'Olá! Gostaria de conhecer melhor o atendimento da Grande Conquista e conversar com a equipe.',
  faq: 'Olá! Estive no site da Grande Conquista e gostaria de esclarecer uma dúvida.',
  contato: 'Olá! Gostaria de falar com a equipe da Grande Conquista.',
  flutuante: 'Olá! Estou no site da Grande Conquista e gostaria de atendimento.',
  catalogo: 'Olá! Não consegui acessar o catálogo no site da Grande Conquista. Podem me ajudar a encontrar imóveis?',
};

/* ---------------- ícones (sprite) ---------------- */
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
<symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 18V7M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5M7 11.5a1.5 1.5 0 1 0 0-.01"/></symbol>
<symbol id="i-car" viewBox="0 0 24 24"><path d="M5 16h14M6.5 16v2M17.5 16v2M4 16v-3.5L6 8h12l2 4.5V16"/><circle cx="8" cy="13" r=".6"/><circle cx="16" cy="13" r=".6"/></symbol>
<symbol id="i-area" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></symbol>
<symbol id="i-star" viewBox="0 0 24 24"><path class="icon-fill" d="M12 2.8l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.1 6.4 20l1.1-6.2L3 9.4l6.2-.9z"/></symbol>
<symbol id="i-wa" viewBox="0 0 24 24"><path class="icon-fill" d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4L9.5 7.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></symbol>
<symbol id="i-ig" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/></symbol>
<symbol id="i-route" viewBox="0 0 24 24"><path d="M12 3l9 9-9 9-9-9z"/><path d="M9.5 13.5V11h4.5M12.5 9l2 2-2 2"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
</svg>`;

const stars = (n = 5) => `<span class="stars" aria-hidden="true">${Array.from({ length: n }, () => ic('star')).join('')}</span>`;

/* ---------------- imóveis ---------------- */
const unique = new Map();
for (const p of [...im.vitrine, ...im.catalogo]) if (!unique.has(p.codigo)) unique.set(p.codigo, p);
const selecao = [...unique.values()];

function nomeImovel(p) {
  if (p.tipo === 'Casa' && p.condominio) return p.quartos ? `Casa em condomínio com ${p.quartos} ${p.quartos === 1 ? 'quarto' : 'quartos'}` : 'Casa em condomínio';
  return p.nome;
}
function feats(p) {
  const f = [];
  if (p.tipo !== 'Terreno') {
    if (p.quartos) f.push(['bed', `${p.quartos} ${p.quartos === 1 ? 'quarto' : 'quartos'}`]);
    if (p.vagas) f.push(['car', `${p.vagas} ${p.vagas === 1 ? 'vaga' : 'vagas'}`]);
    if (p.areaConstruida) f.push(['area', `${num(p.areaConstruida)} m² construídos`]);
    else if (p.areaTerreno) f.push(['area', `${num(p.areaTerreno)} m²`]);
  } else if (p.areaTerreno) f.push(['area', `${num(p.areaTerreno)} m² de terreno`]);
  return f;
}
function propCard(p, i, total, pre, { index = true, lazy = true, sec = 'imoveis' } = {}) {
  const nome = nomeImovel(p);
  const f = feats(p);
  return `<li class="prop-card" data-tipo="${esc(p.tipo)}">
  <div class="prop-media">
    <img src="${pre}assets/${p.foto}-720.webp" srcset="${pre}assets/${p.foto}-720.webp 720w, ${pre}assets/${p.foto}-1200.webp 1200w" sizes="(min-width: 1024px) 410px, 80vw" width="720" height="900" alt="Foto do imóvel: ${esc(nome)} no ${esc(p.bairro)}, Uberlândia" ${lazy ? 'loading="lazy" ' : ''}decoding="async">
    ${index ? `<span class="prop-index" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>` : ''}
  </div>
  <div class="prop-body">
    <p class="prop-where">${ic('pin')}${esc(p.bairro)}, ${esc(p.cidade || biz.cidade)}</p>
    <h3 class="prop-name">${esc(nome)}</h3>
    <p class="prop-price">${brl(p.preco)}</p>
    ${f.length ? `<ul class="prop-feats" role="list">${f.map(([k, t]) => `<li>${ic(k)}${t}</li>`).join('')}</ul>` : ''}
    <div class="prop-actions">
      <a class="link-arrow" href="${esc(p.url)}" ${ext} data-ev="property_view" data-sec="${sec}" data-ref="${p.codigo}">Conhecer imóvel<span class="sr-only">: ${esc(nome)} no ${esc(p.bairro)}</span>${ic('arrow')}</a>
      <a class="wa-link" href="${wa(MSG.imovel({ ...p, nome }))}" ${ext} data-ev="property_contact" data-sec="${sec}" data-ref="${p.codigo}">${ic('wa', 'icon-fill')}Conversar<span class="sr-only"> sobre este imóvel pelo WhatsApp</span></a>
    </div>
  </div>
</li>`;
}

/* ---------------- blocos reutilizados ---------------- */
const field = (id, label, input, opt = false) => `<div class="field">
  <label for="${id}">${label}${opt ? ' <span class="opt">(opcional)</span>' : ''}</label>
  ${input}
  <p class="field-error" id="${id}-erro"></p>
</div>`;
const aceite = (id, pre) => `<div class="check-wrap full">
  <label class="check"><input type="checkbox" id="${id}" name="aceite" data-rule="aceite" aria-describedby="${id}-erro"><span>Li a <a href="${pre}politica-de-privacidade/">Política de Privacidade</a> e estou ciente de que meus dados serão utilizados para atender a esta solicitação.</span></label>
  <p class="field-error" id="${id}-erro"></p>
</div>`;
const statusBox = '<p class="form-status full" role="status" aria-live="polite"></p>';

function searchForm(pre, id = 'busca') {
  const bairros = [...new Set([...biz.bairros.map((b) => b.nome)])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return `<form class="search-panel" id="${id}" action="${CATALOG}" method="get" target="_blank" data-search="${id}" aria-labelledby="${id}-titulo">
  <p class="search-title" id="${id}-titulo">Busque entre os ${num(TOTAL)} imóveis do catálogo</p>
  <div class="search-grid">
    <div class="field"><label for="${id}-bairro">Bairro</label><select class="select" id="${id}-bairro" name="bairro"><option value="">Todos os bairros</option>${bairros.map((b) => `<option>${esc(b)}</option>`).join('')}</select></div>
    <div class="field"><label for="${id}-tipo">Tipo</label><select class="select" id="${id}-tipo" name="tipo"><option value="">Todos os tipos</option><option>Casa</option><option>Apartamento</option><option>Terreno</option></select></div>
    <div class="field"><label for="${id}-quartos">Quartos</label><select class="select" id="${id}-quartos" name="quartos"><option value="">Qualquer quantidade</option><option value="1">1 ou mais</option><option value="2">2 ou mais</option><option value="3">3 ou mais</option><option value="4">4 ou mais</option></select></div>
    <div class="field"><label for="${id}-faixa">Faixa de preço</label><select class="select" id="${id}-faixa" name="faixa"><option value="">Qualquer valor</option><option value="-250000">Até R$ 250 mil</option><option value="250000-400000">R$ 250 mil a R$ 400 mil</option><option value="400000-600000">R$ 400 mil a R$ 600 mil</option><option value="600000-1000000">R$ 600 mil a R$ 1 milhão</option><option value="1000000-">Acima de R$ 1 milhão</option></select></div>
    <div class="field field-submit"><button class="btn btn-dark" type="submit"><span class="btn-inner">Buscar imóveis${ic('arrow', 'icon-arrow')}</span></button></div>
  </div>
  <p class="search-warn small" hidden>Este filtro ainda não está disponível na busca integrada. Nossa equipe pode ajudar você a encontrar opções.</p>
  <p class="search-help">Prefere ajuda para escolher? <a href="${wa(MSG.ajuda)}" ${ext} data-ev="whatsapp_click" data-sec="busca">Conte o que você procura.</a></p>
</form>`;
}

function trustBlock() {
  return `<section class="trust" aria-label="Por que confiar">
  <div class="container trust-grid">
    <div class="trust-item reveal">${stars()}<strong>${biz.avaliacoes.nota} no Google</strong><span>${biz.avaliacoes.total} avaliações</span><a href="${biz.google}" ${ext} data-ev="google_reviews_click" data-sec="faixa">Ver no Google${ic('arrow')}</a></div>
    <div class="trust-item reveal"><strong>CRECI ${biz.creci}</strong><span>${esc(biz.nome)}</span></div>
    <div class="trust-item reveal"><strong>Atendimento em Uberlândia</strong><span>Compra, venda e orientação imobiliária.</span></div>
  </div>
</section>`;
}

function galleryBlock(pre) {
  const v = im.vitrine;
  return `<section class="gallery" id="imoveis" aria-labelledby="imoveis-titulo">
  <div class="gallery-pin">
    <div class="container gallery-head">
      <h2 class="h2" id="imoveis-titulo">Boas escolhas começam com boas oportunidades.</h2>
      <div>
        <p class="lead">Conheça uma seleção de imóveis em Uberlândia e explore outras opções de acordo com o que você procura.</p>
        <a class="link-arrow" href="${CATALOG}" ${ext} data-ev="catalog_open" data-sec="imoveis">Ver todos os imóveis${ic('arrow')}</a>
      </div>
    </div>
    <div class="gallery-viewport">
      <ol class="gallery-track" role="list" aria-label="Imóveis selecionados">
        ${v.map((p, i) => propCard(p, i, v.length, pre)).join('\n')}
        <li class="gallery-end">
          <p class="big">${num(TOTAL)}</p>
          <p>imóveis no catálogo da Grande Conquista, com filtros por bairro, tipo, quartos e valor.</p>
          <a class="btn" href="${CATALOG}" ${ext} data-ev="catalog_open" data-sec="galeria"><span class="btn-inner">Ver os ${num(TOTAL)} imóveis${ic('arrow', 'icon-arrow')}</span></a>
        </li>
      </ol>
    </div>
    <div class="container gallery-foot">
      <div class="gallery-progress" aria-hidden="true"><span></span></div>
      <p class="gallery-count" aria-hidden="true">01 / ${String(v.length).padStart(2, '0')}</p>
    </div>
  </div>
</section>`;
}

function bairrosCards(cls = '') {
  return `<div class="bairros-grid${cls}">${im.bairros.map((b) => `<a class="bairro-card reveal" href="${cat({ bairro: b.nome })}" ${ext} data-ev="catalog_open" data-sec="bairros">
    <span class="count">${b.total ? `${num(b.total)} imóveis no catálogo` : 'Imóveis no catálogo'}</span>
    <span class="name">${esc(b.nome)}</span>
    <span class="go">Explorar imóveis${ic('arrow')}<span class="sr-only"> no ${esc(b.nome)}</span></span>
  </a>`).join('\n')}</div>`;
}

function bairrosBlock(pre) {
  return `<section class="section bg-white" id="bairros" aria-labelledby="bairros-titulo">
  <div class="container">
    <div class="section-head">
      <h2 class="h2 reveal" id="bairros-titulo">Encontre seu lugar em Uberlândia.</h2>
      <p class="lead reveal">Explore os bairros da cidade e descubra opções que façam sentido para sua rotina, suas prioridades e seus planos.</p>
    </div>
    ${bairrosCards()}
    <div class="bairros-foot reveal">
      <a class="btn btn-ghost-dark" href="${pre}bairros/"><span class="btn-inner">Ver bairros de Uberlândia${ic('arrow', 'icon-arrow')}</span></a>
      <a class="link-arrow" href="${wa(MSG.bairros)}" ${ext} data-ev="whatsapp_click" data-sec="bairros">Receber opções de um bairro${ic('arrow')}</a>
    </div>
  </div>
</section>`;
}

const ownerPhoto = im.vitrine.find((p) => p.codigo === 'C7-4043') || im.vitrine[1] || im.vitrine[0];

function ownerBlock(pre, { titleTag = 'h2', form = true } = {}) {
  return `<section class="section bg-dark" id="anuncie" aria-labelledby="anuncie-titulo">
  <div class="container owner-grid">
    <figure class="owner-media img-reveal" data-parallax-box>
      <img src="${pre}assets/${ownerPhoto.foto}-1200.webp" width="1200" height="1500" alt="Casa no ${esc(ownerPhoto.bairro)}, imóvel do catálogo (código ${ownerPhoto.codigo})" loading="lazy" decoding="async" data-parallax>
      <span class="curtain" aria-hidden="true"></span>
      <figcaption>Imóvel do catálogo no ${esc(ownerPhoto.bairro)}</figcaption>
    </figure>
    <div class="owner-copy">
      <span class="owner-line referral-line" aria-hidden="true"></span>
      <${titleTag} class="h2 reveal" id="anuncie-titulo">Seu imóvel merece ser bem apresentado.</${titleTag}>
      <p class="lead reveal">Se você está pensando em vender, converse com a Grande Conquista e conheça as possibilidades para anunciar seu imóvel.</p>
      <p class="muted reveal">Compartilhe as principais informações da propriedade com nossa equipe para conversarmos sobre o processo de venda e os próximos passos.</p>
      <ol class="steps" role="list">
        <li class="reveal"><span class="n">1</span><div><h3>Conte sobre seu imóvel.</h3><p>Informe o tipo de propriedade, sua localização e o que você pretende com a venda.</p></div></li>
        <li class="reveal"><span class="n">2</span><div><h3>Converse com nossa equipe.</h3><p>Alinhe as informações necessárias para começar o atendimento.</p></div></li>
        <li class="reveal"><span class="n">3</span><div><h3>Conheça os próximos passos.</h3><p>Entenda as possibilidades de divulgação e negociação.</p></div></li>
      </ol>
      <div class="owner-ctas reveal">
        <a class="btn" href="#form-anuncie" data-magnetic><span class="btn-inner">Quero anunciar meu imóvel${ic('arrow', 'icon-arrow')}</span></a>
        ${form && pre === '' ? `<a class="btn btn-ghost" href="${pre}anuncie-seu-imovel/"><span class="btn-inner">Entender como funciona</span></a>` : ''}
      </div>
      ${form ? `<form class="owner-form reveal" id="form-anuncie" data-wa-form="proprietario" novalidate aria-labelledby="fa-titulo">
        <h3 class="h3-fn" id="fa-titulo">Conte sobre o seu imóvel</h3>
        <p>Os campos preparam uma mensagem no WhatsApp. Nada é enviado antes de você confirmar lá.</p>
        <div class="form-grid two">
          ${field('fa-nome', 'Nome', '<input class="input" id="fa-nome" name="nome" autocomplete="name" data-rule="nome" aria-describedby="fa-nome-erro">')}
          ${field('fa-tel', 'WhatsApp', '<input class="input" id="fa-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(34) 90000-0000" data-rule="tel" aria-describedby="fa-tel-erro">')}
          ${field('fa-tipo', 'Tipo de imóvel', '<select class="select" id="fa-tipo" name="tipo" data-rule="tipo" aria-describedby="fa-tipo-erro"><option value="">Selecione</option><option>Casa</option><option>Casa em condomínio</option><option>Apartamento</option><option>Terreno</option><option>Outro</option></select>')}
          ${field('fa-bairro', 'Bairro', '<input class="input" id="fa-bairro" name="bairro" autocomplete="address-level3" data-rule="bairro" aria-describedby="fa-bairro-erro">')}
          ${field('fa-valor', 'Valor pretendido', '<input class="input" id="fa-valor" name="valor" inputmode="numeric" data-money aria-describedby="fa-valor-erro">', true)}
          <div class="full">${field('fa-info', 'Informações complementares', '<textarea class="textarea" id="fa-info" name="info" rows="3" aria-describedby="fa-info-erro"></textarea>', true)}</div>
          ${aceite('fa-aceite', pre)}
          <div class="full"><button class="btn btn-block" type="submit"><span class="btn-inner">${ic('wa', 'icon-fill')}Continuar no WhatsApp</span></button></div>
          ${statusBox}
        </div>
      </form>` : ''}
    </div>
  </div>
</section>`;
}

function finBlock(pre) {
  return `<section class="section bg-ivory" id="financiamento" aria-labelledby="fin-titulo">
  <div class="container fin-grid">
    <div class="fin-left">
      <h2 class="h2 reveal" id="fin-titulo">Comprar seu imóvel pode começar com uma conversa.</h2>
      <p class="lead reveal" style="margin:20px 0 32px">Entenda as possibilidades de financiamento e descubra quais caminhos podem fazer sentido para você.</p>
      <div class="fin-topics">
        <div class="fin-topic reveal"><h3 class="h3-fn">Financiamento imobiliário</h3><p>Conheça as possibilidades de financiar a compra de uma casa ou apartamento, conforme seu perfil e as condições da instituição financeira.</p></div>
        <div class="fin-topic reveal"><h3 class="h3-fn">Minha Casa, Minha Vida</h3><p>Descubra se existem imóveis e condições compatíveis com as regras atuais do programa habitacional.</p></div>
        <div class="fin-topic reveal"><h3 class="h3-fn">FGTS</h3><p>Entenda em quais situações o FGTS pode ser utilizado na aquisição de um imóvel, conforme as regras aplicáveis.</p></div>
      </div>
    </div>
    <form class="calc reveal" data-calc novalidate aria-labelledby="calc-titulo">
      <h3 class="h3-fn" id="calc-titulo">Comece seu planejamento</h3>
      <p>Uma conta simples, feita no seu aparelho. Nenhum valor é enviado ou guardado.</p>
      <div class="form-grid">
        ${field('c-imovel', 'Valor estimado do imóvel', '<input class="input" id="c-imovel" name="imovel" inputmode="numeric" data-money placeholder="R$ 0,00" aria-describedby="c-imovel-erro">')}
        ${field('c-entrada', 'Valor disponível para entrada', '<input class="input" id="c-entrada" name="entrada" inputmode="numeric" data-money placeholder="R$ 0,00" aria-describedby="c-entrada-erro">')}
        ${field('c-fgts', 'FGTS que pretende usar', '<input class="input" id="c-fgts" name="fgts" inputmode="numeric" data-money placeholder="R$ 0,00" aria-describedby="c-fgts-erro">', true)}
        <button class="btn btn-dark btn-block" type="submit"><span class="btn-inner">Calcular valor a financiar</span></button>
      </div>
      <div aria-live="polite">
        <div class="calc-result">
          <p class="label">Valor estimado a financiar</p>
          <p class="value">R$ 0,00</p>
          <p class="note">Este cálculo é apenas uma estimativa inicial. Ele não considera juros, seguros, custos de aquisição nem garante aprovação de crédito ou utilização do FGTS.</p>
          <label class="check calc-share"><input type="checkbox" name="compartilhar"><span>Incluir estes valores na mensagem do WhatsApp</span></label>
        </div>
      </div>
      <div class="calc-actions">
        <a class="btn" href="${wa(MSG.fin)}" ${ext} data-fin-wa data-ev="financing_contact" data-sec="financiamento"><span class="btn-inner">${ic('wa', 'icon-fill')}Conversar sobre financiamento</span></a>
        <a class="link-arrow calc-official" href="https://simuladorhabitacao.caixa.gov.br/" ${ext}>Acessar simulador oficial da CAIXA${ic('arrow')}</a>
      </div>
    </form>
  </div>
</section>`;
}

function referralBlock() {
  return `<section class="section bg-sand" id="indicou-ganhou" aria-labelledby="ind-titulo">
  <div class="container referral">
    <div>
      <span class="referral-line" aria-hidden="true"></span>
      <h2 class="h2 reveal" id="ind-titulo" style="margin-top:24px">Boas conquistas merecem ser compartilhadas.</h2>
    </div>
    <div>
      <p class="lead reveal">Conheça o programa Indicou, Ganhou, da Grande Conquista, e saiba como participar.</p>
      <a class="link-arrow reveal" href="${wa(MSG.indica)}" ${ext} data-ev="referral_contact" data-sec="indicou-ganhou" style="margin-top:12px">Conhecer o programa${ic('arrow')}</a>
    </div>
  </div>
</section>`;
}

const REVIEWS = [
  ['Adriana Darc Marins', 'Atendimento excelente e equipe muito profissional!'],
  ['Wilkelaine Santos', 'Atendimento maravilhoso, já é o segundo imóvel adquirido com eles.'],
  ['Giovana Beatriz Santos', 'Melhor imobiliária, super atenciosos e prestativos, amei.'],
];
function reviewsBlock() {
  return `<section class="section bg-white" id="avaliacoes" aria-labelledby="av-titulo">
  <div class="container">
    <div class="section-head">
      <h2 class="h2 reveal" id="av-titulo">Quem conquista com a gente tem uma história para contar.</h2>
      <p class="lead reveal">Conheça opiniões publicadas por pessoas que compartilharam suas experiências com a Grande Conquista no Google.</p>
    </div>
    <div class="reviews-grid">
      ${REVIEWS.map(([n, t]) => `<figure class="review reveal">${stars()}<span class="sr-only">Avaliação de 5 estrelas.</span><blockquote>${esc(t)}</blockquote><figcaption><strong>${esc(n)}</strong>Avaliação no Google</figcaption></figure>`).join('\n')}
    </div>
    <div class="reviews-summary reveal">
      <p class="score">${biz.avaliacoes.nota}</p>
      <p class="muted small">de 5, com ${biz.avaliacoes.total} avaliações no Google<br>(consulta em ${biz.avaliacoes.consultadoEm})</p>
      <a class="link-arrow" href="${biz.google}" ${ext} data-ev="google_reviews_click" data-sec="avaliacoes">Ver avaliações no Google${ic('arrow')}</a>
    </div>
  </div>
</section>`;
}

function aboutBlock(pre, { cta = true } = {}) {
  return `<section class="section bg-dark" id="sobre" aria-labelledby="sobre-titulo">
  <div class="container about-grid">
    <div class="about-photos">
      <div class="about-main img-reveal" data-parallax-box>
        <img src="${pre}assets/img/escritorio/sala-de-atendimento-1200.webp" srcset="${pre}assets/img/escritorio/sala-de-atendimento-720.webp 720w, ${pre}assets/img/escritorio/sala-de-atendimento-1200.webp 1200w" sizes="(min-width: 1024px) 55vw, 100vw" width="1200" height="900" alt="Sala de atendimento do escritório da Grande Conquista" loading="lazy" decoding="async" data-parallax>
        <span class="curtain" aria-hidden="true"></span>
      </div>
      <div class="about-second reveal">
        <img src="${pre}assets/img/escritorio/recepcao-720.webp" width="720" height="1280" alt="Recepção do escritório da Grande Conquista" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="about-copy">
      <h2 class="h2 reveal" id="sobre-titulo">Imóveis são sobre pessoas e novos caminhos.</h2>
      <p class="reveal">A Grande Conquista Negócios Imobiliários atua em Uberlândia, conectando pessoas a oportunidades de compra e venda de imóveis.</p>
      <p class="reveal">Nosso atendimento busca tornar a escolha de um imóvel mais clara, com informações que ajudem você a conhecer suas opções e tomar decisões com tranquilidade.</p>
      <p class="reveal">Estamos no bairro Martins, em Uberlândia.</p>
      <ul class="values" role="list">
        <li class="reveal">Atendimento próximo</li><li class="reveal">Clareza nas informações</li><li class="reveal">Orientação durante a escolha</li><li class="reveal">Presença local em Uberlândia</li>
      </ul>
      <p class="about-creci reveal">${esc(biz.nome)} | CRECI ${biz.creci}</p>
      <div class="about-ctas reveal">
        ${cta ? `<a class="btn" href="${pre}sobre/"><span class="btn-inner">Conheça nossa empresa${ic('arrow', 'icon-arrow')}</span></a>` : ''}
        <a class="link-arrow" href="${wa(MSG.sobre)}" ${ext} data-ev="whatsapp_click" data-sec="sobre">Conversar com nossa equipe${ic('arrow')}</a>
      </div>
    </div>
  </div>
</section>`;
}

const FAQ = [
  ['Quais tipos de imóveis a Grande Conquista oferece?', 'A Grande Conquista trabalha com casas, apartamentos, terrenos e oportunidades relacionadas a lançamentos imobiliários. Consulte o catálogo para conhecer as opções disponíveis.'],
  ['A Grande Conquista faz locação de imóveis?', 'Atualmente, o atendimento imobiliário está voltado à compra e venda de imóveis.'],
  ['Posso comprar um imóvel financiado?', 'Sim. Existem imóveis que podem ser adquiridos por meio de financiamento, sujeito à disponibilidade, às condições da instituição financeira e à análise de crédito.'],
  ['Posso utilizar o FGTS na compra de um imóvel?', 'O FGTS pode ser utilizado em determinadas situações, desde que sejam atendidas as regras aplicáveis ao trabalhador e ao imóvel.'],
  ['Como posso anunciar meu imóvel?', 'Entre em contato com a Grande Conquista e compartilhe as informações iniciais da propriedade. Nossa equipe poderá conversar com você sobre os próximos passos.'],
  ['Como agendar uma visita a um imóvel?', 'Escolha um imóvel no catálogo ou entre em contato pelo WhatsApp para consultar a disponibilidade de visita.'],
  ['Onde fica a Grande Conquista?', `Na ${biz.endereco.rua}, bairro ${biz.endereco.bairro}, Uberlândia, Minas Gerais.`],
];
function faqBlock(items = FAQ, { title = 'Vamos esclarecer os próximos passos?', bg = 'bg-ivory' } = {}) {
  return `<section class="section ${bg}" id="perguntas" aria-labelledby="faq-titulo">
  <div class="container faq-grid">
    <div>
      <h2 class="h2 reveal" id="faq-titulo">${title}</h2>
      <p class="lead reveal" style="margin:20px 0 28px">Reunimos algumas perguntas para ajudar você a começar.</p>
      <a class="btn btn-ghost-dark reveal" href="${wa(MSG.faq)}" ${ext} data-ev="whatsapp_click" data-sec="faq"><span class="btn-inner">Tenho outra dúvida${ic('arrow', 'icon-arrow')}</span></a>
    </div>
    <div class="faq-list">
      ${items.map(([q, a]) => `<details><summary>${esc(q)}<span class="plus" aria-hidden="true"></span></summary><div class="answer"><p>${esc(a)}</p></div></details>`).join('\n')}
    </div>
  </div>
</section>`;
}
const faqLd = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

function contactBlock(pre, { titleTag = 'h2' } = {}) {
  const e = biz.endereco;
  return `<section class="section bg-white" id="contato" aria-labelledby="ct-titulo">
  <div class="container contact-grid">
    <div class="contact-info">
      <${titleTag} class="h2 reveal" id="ct-titulo">Sua próxima conquista começa aqui.</${titleTag}>
      <p class="lead reveal" style="margin-top:20px">Conte o que você procura ou venha conhecer a Grande Conquista em Uberlândia.</p>
      <dl class="reveal">
        <div><dt>Endereço</dt><dd>${esc(e.rua)}<br>${esc(e.bairro)}, Uberlândia, MG<br>CEP ${e.cep}</dd></div>
        <div><dt>Telefone e WhatsApp</dt><dd><a href="tel:+${biz.whatsapp}">${biz.telefone}</a></dd></div>
        <div><dt>Horário</dt><dd>${biz.horario ? esc(biz.horario) : 'Consulte nossos horários pelo WhatsApp.'}</dd></div>
        <div><dt>Registro</dt><dd>CRECI ${biz.creci}</dd></div>
      </dl>
      <div class="contact-ctas reveal">
        <a class="btn" href="${wa(MSG.contato)}" ${ext} data-ev="whatsapp_click" data-sec="contato"><span class="btn-inner">${ic('wa', 'icon-fill')}Conversar no WhatsApp</span></a>
        <a class="btn btn-ghost-dark" href="${biz.mapsBusca}" ${ext} data-ev="directions_click" data-sec="contato"><span class="btn-inner">${ic('route')}Como chegar</span></a>
      </div>
    </div>
    <div class="contact-side">
      <div class="map-box reveal">
        <img src="${pre}assets/img/escritorio/fachada-720.webp" width="720" height="960" alt="Fachada do escritório da Grande Conquista no bairro Martins, em Uberlândia" loading="lazy" decoding="async">
        <div class="map-cover">
          <p>${esc(e.rua)}, ${esc(e.bairro)}. O mapa do Google só carrega se você pedir.</p>
          <button class="btn btn-sm" type="button" data-map="${esc(biz.mapsEmbed)}"><span class="btn-inner">${ic('pin')}Carregar mapa</span></button>
        </div>
      </div>
      <form class="contact-form reveal" id="form-contato" data-wa-form="contato" novalidate aria-labelledby="fc-titulo">
        <h3 class="h3-fn" id="fc-titulo">Prefere escrever? A gente prepara a mensagem.</h3>
        <div class="form-grid two">
          ${field('fc-nome', 'Nome completo', '<input class="input" id="fc-nome" name="nome" autocomplete="name" data-rule="nome" aria-describedby="fc-nome-erro">')}
          ${field('fc-tel', 'WhatsApp', '<input class="input" id="fc-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(34) 90000-0000" data-rule="tel" aria-describedby="fc-tel-erro">')}
          <div class="full">${field('fc-motivo', 'Motivo do contato', '<select class="select" id="fc-motivo" name="motivo" data-rule="motivo" aria-describedby="fc-motivo-erro"><option value="">Selecione</option><option>Comprar um imóvel</option><option>Anunciar um imóvel</option><option>Financiamento</option><option>Indicou, Ganhou</option><option>Outra informação</option></select>')}</div>
          <div class="full">${field('fc-msg', 'Mensagem', '<textarea class="textarea" id="fc-msg" name="mensagem" rows="3" aria-describedby="fc-msg-erro"></textarea>', true)}</div>
          ${aceite('fc-aceite', pre)}
          <div class="full"><button class="btn btn-dark btn-block" type="submit"><span class="btn-inner">${ic('wa', 'icon-fill')}Continuar no WhatsApp</span></button></div>
          ${statusBox}
        </div>
      </form>
    </div>
  </div>
</section>`;
}

/* ---------------- moldura da página ---------------- */
const NAV = [
  ['comprar/', 'Comprar'], ['bairros/', 'Bairros'], ['anuncie-seu-imovel/', 'Anuncie seu imóvel'], ['financiamento/', 'Financiamento'], ['sobre/', 'Sobre'], ['blog/', 'Blog'],
];
// Versão dos arquivos no endereço (?v=): sem isso o navegador segura o CSS antigo
const versao = async (f) => hash(await fs.readFile(path.join(ROOT, 'src', f)));
const ASSET_V = { css: await versao('css/main.css'), main: await versao('js/main.js'), motion: await versao('js/motion.js') };

function header(pre, current, home) {
  const nav = NAV.map(([href, label]) => `<li><a href="${pre}${href}"${current === href ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
${home ? `<div class="preloader" aria-hidden="true"><div class="preloader-mark"><img src="${pre}assets/img/marca/logo-clara.webp" width="440" height="191" alt=""><span class="preloader-line"></span></div></div>` : ''}
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${pre || './'}" aria-label="Grande Conquista, página inicial"><img src="${pre}assets/img/marca/logo-clara.webp" width="440" height="191" alt="Grande Conquista Negócios Imobiliários"></a>
    <nav class="nav-main" aria-label="Principal"><ul role="list">${nav}</ul></nav>
    <a class="btn btn-sm header-cta" href="${wa(MSG.header)}" ${ext} data-ev="whatsapp_click" data-sec="header"><span class="btn-inner">${ic('wa', 'icon-fill')}Falar com um corretor</span></a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="menu-mobile"><span class="bars" aria-hidden="true"></span>Menu</button>
  </div>
</header>
<div class="mobile-menu" id="menu-mobile" role="dialog" aria-modal="true" aria-label="Menu" inert>
  <div class="mobile-menu-top">
    <a class="brand" href="${pre || './'}"><img src="${pre}assets/img/marca/logo-clara.webp" width="440" height="191" alt="Grande Conquista, página inicial"></a>
    <button class="menu-close" type="button" aria-label="Fechar menu">${ic('close')}</button>
  </div>
  <nav aria-label="Menu do celular"><ul role="list">${NAV.map(([href, label]) => `<li><a href="${pre}${href}"${current === href ? ' aria-current="page"' : ''}>${label}${ic('arrow')}</a></li>`).join('')}</ul></nav>
  <div class="mobile-extra">
    <a href="${pre}contato/">Contato</a><a href="${biz.instagram}" ${ext}>Instagram</a><a href="${pre}politica-de-privacidade/">Política de Privacidade</a>
  </div>
  <div class="mobile-menu-foot">
    <a class="btn btn-block" href="${wa(MSG.header)}" ${ext} data-ev="whatsapp_click" data-sec="menu"><span class="btn-inner">${ic('wa', 'icon-fill')}Conversar no WhatsApp</span></a>
    <p class="small muted">${esc(biz.endereco.rua)}, ${esc(biz.endereco.bairro)}, Uberlândia · CRECI ${biz.creci}</p>
  </div>
</div>`;
}

function footer(pre) {
  const e = biz.endereco;
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="${pre}assets/img/marca/logo-clara.webp" width="440" height="191" alt="Grande Conquista Negócios Imobiliários" loading="lazy">
        <p>Compra e venda de imóveis em Uberlândia, Minas Gerais.</p>
        <p style="margin-top:16px"><a class="link-arrow" href="${biz.instagram}" ${ext}>${ic('ig')}@grande.conquista.imob</a></p>
      </div>
      <div class="footer-col">
        <h2>Comprar</h2>
        <ul role="list">
          <li><a href="${pre}comprar/">Comprar</a></li>
          <li><a href="${cat({ tipo: 'Casa' })}" ${ext}>Casas</a></li>
          <li><a href="${cat({ tipo: 'Apartamento' })}" ${ext}>Apartamentos</a></li>
          <li><a href="${cat({ tipo: 'Terreno' })}" ${ext}>Terrenos</a></li>
          <li><a href="${pre}financiamento/">Financiamento</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h2>Grande Conquista</h2>
        <ul role="list">
          <li><a href="${pre}bairros/">Bairros</a></li>
          <li><a href="${pre}anuncie-seu-imovel/">Anuncie seu imóvel</a></li>
          <li><a href="${pre}sobre/">Sobre</a></li>
          <li><a href="${pre}blog/">Blog</a></li>
          <li><a href="${pre}#indicou-ganhou">Indicou, Ganhou</a></li>
          <li><a href="${pre}contato/">Contato</a></li>
        </ul>
      </div>
      <div class="footer-col footer-contact">
        <h2>Onde estamos</h2>
        <address>${esc(e.rua)}<br>${esc(e.bairro)}, Uberlândia, MG<br>CEP ${e.cep}<br><a href="tel:+${biz.whatsapp}">${biz.telefone}</a><br>CRECI ${biz.creci}</address>
      </div>
    </div>
    <div class="footer-legal">
      <div><p>${esc(biz.razaoSocial)} · CNPJ ${biz.cnpj}</p><p>© ${ANO} Grande Conquista. Todos os direitos reservados.</p></div>
      <div class="row"><a href="${pre}politica-de-privacidade/">Política de Privacidade</a><a href="${pre}area-do-corretor/">Área do corretor</a></div>
    </div>
    ${CREDITO_UNI ? `<p class="footer-credit">Site construído pela <a href="https://uniconsultorias.com.br/" ${ext}>@Uniconsultorias</a></p>` : ''}
  </div>
</footer>
<a class="wa-float" href="${wa(MSG.flutuante)}" ${ext} aria-label="Conversar com a Grande Conquista pelo WhatsApp" data-ev="whatsapp_click" data-sec="flutuante"><span class="tip" aria-hidden="true">Como podemos ajudar?</span>${ic('wa', 'icon-fill')}</a>
${PREVIEW ? '<p class="preview-flag">Prévia</p>' : ''}`;
}

const ENTITY = {
  '@type': ['RealEstateAgent', 'LocalBusiness'],
  '@id': biz.siteUrl + '#empresa',
  name: biz.nome,
  legalName: biz.razaoSocial,
  taxID: biz.cnpj,
  url: biz.siteUrl,
  telephone: '+' + biz.whatsapp,
  logo: BASE_URL + 'assets/img/marca/logo-escura.png',
  image: BASE_URL + 'assets/img/og.jpg',
  address: { '@type': 'PostalAddress', streetAddress: `${biz.endereco.rua}, ${biz.endereco.bairro}`, addressLocality: biz.cidade, addressRegion: biz.uf, postalCode: biz.endereco.cep, addressCountry: 'BR' },
  identifier: { '@type': 'PropertyValue', propertyID: 'CRECI', value: biz.creci },
  areaServed: { '@type': 'City', name: biz.cidade },
  sameAs: [biz.instagram, biz.google],
};

function page({ route, title, desc, body, current = '', noindex = false, ld = [], crumbs = null, home = false, abs = false, og = 'img/og.jpg', ogType = 'website' }) {
  const depth = route ? route.split('/').filter(Boolean).length : 0;
  const pre = abs ? BASE_PATH : '../'.repeat(depth);
  const url = BASE_URL + route;
  const graph = [ENTITY, { '@type': 'WebPage', '@id': url + '#pagina', url, name: title, inLanguage: 'pt-BR', isPartOf: { '@id': biz.siteUrl + '#site' }, about: { '@id': ENTITY['@id'] } }, ...ld];
  if (home) graph.push({ '@type': 'WebSite', '@id': biz.siteUrl + '#site', url: biz.siteUrl, name: biz.nomeCurto, inLanguage: 'pt-BR' });
  if (crumbs) graph.push({ '@type': 'BreadcrumbList', itemListElement: [['Início', ''], ...crumbs].map(([n, r], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BASE_URL + r })) });
  const v = (k) => `?v=${ASSET_V[k] || '1'}`;
  return `<!DOCTYPE html>
<html lang="pt-BR" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${PREVIEW || noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#00050B">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(biz.nomeCurto)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE_URL}assets/${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="${pre}favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="${pre}favicon-192.png">
<link rel="apple-touch-icon" href="${pre}apple-touch-icon.png">
<link rel="preload" href="${pre}assets/fonts/cormorant-garamond-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${pre}assets/fonts/manrope-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${pre}assets/css/main.css${v('css')}">
<script>document.documentElement.className='js';window.GC=${JSON.stringify({ whatsapp: biz.whatsapp, catalog: biz.catalogo.base, filters: biz.catalogo.filtrosSuportados })};</script>
<script defer src="${pre}assets/vendor/gsap.min.js"></script>
<script defer src="${pre}assets/vendor/ScrollTrigger.min.js"></script>
<script defer src="${pre}assets/vendor/lenis.min.js"></script>
<script defer src="${pre}assets/js/main.js${v('main')}"></script>
<script defer src="${pre}assets/js/motion.js${v('motion')}"></script>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>
<body>
${SPRITE}
${header(pre, current, home)}
<main id="conteudo">
${typeof body === 'function' ? body(pre) : body}
</main>
${footer(pre)}
</body>
</html>
`;
}

function pageHero(pre, { crumbs, h1, lead, ctas = '' }) {
  return `<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="Você está em"><ol><li><a href="${pre || './'}">Início</a></li>${crumbs.map(([n, r], i) => i === crumbs.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${pre}${r}">${esc(n)}</a></li>`).join('')}</ol></nav>
    <h1 class="h1">${h1}</h1>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
    ${ctas ? `<div class="hero-ctas">${ctas}</div>` : ''}
  </div>
  <span class="line" aria-hidden="true"></span>
</section>`;
}

/* ---------------- páginas ---------------- */
const hero = im.vitrine[0];
const pages = [];
const dims = {};
for (const f of await fs.readdir(path.join(ROOT, 'public/img/blog'))) if (f.endsWith('-1600.webp')) {
  const m = await sharp(path.join(ROOT, 'public/img/blog', f)).metadata();
  dims[f.replace('-1600.webp', '')] = [m.width, m.height];
}
const blog = criarBlog({ esc, ic, ext, wa, cat, num, brl, im, selecao, nomeImovel, feats, MSG, CATALOG, TOTAL, BASE_URL, ENTITY, biz, dims });

pages.push(page({
  route: '', home: true,
  title: 'Imobiliária em Uberlândia | Grande Conquista',
  desc: 'Conheça a Grande Conquista, imobiliária em Uberlândia. Encontre casas, apartamentos e terrenos ou anuncie seu imóvel com nossa equipe.',
  ld: [faqLd(FAQ)],
  body: (pre) => `<section class="hero" aria-labelledby="hero-titulo">
  <div class="container hero-inner">
    <div class="hero-copy">
      <p class="kicker">${esc(biz.nome)}</p>
      <h1 class="h1" id="hero-titulo">Uma imobiliária em Uberlândia para a sua próxima conquista.</h1>
      <p class="lead">Encontre casas, apartamentos e terrenos com orientação para escolher o imóvel certo para o seu momento de vida.</p>
      <div class="hero-ctas">
        <a class="btn" href="#busca" data-focus-search data-magnetic><span class="btn-inner">Encontrar meu imóvel${ic('arrow', 'icon-arrow')}</span></a>
        <a class="btn btn-ghost" href="${wa(MSG.hero)}" ${ext} data-ev="whatsapp_click" data-sec="hero"><span class="btn-inner">${ic('wa', 'icon-fill')}Conversar com um corretor</span></a>
      </div>
      <p class="hero-trust">${stars()}<span>${biz.avaliacoes.nota} no Google, ${biz.avaliacoes.total} avaliações</span><span>CRECI ${biz.creci}</span></p>
    </div>
    <figure class="hero-media">
      <div class="frame"><img src="${pre}assets/${hero.foto}-1200.webp" srcset="${pre}assets/${hero.foto}-720.webp 720w, ${pre}assets/${hero.foto}-1200.webp 1200w" sizes="(min-width: 1024px) 32vw, 100vw" width="1200" height="1500" alt="Fachada da ${esc(nomeImovel(hero).toLowerCase())} no ${esc(hero.bairro)}, em Uberlândia" fetchpriority="high"></div>
      <span class="gold-frame" aria-hidden="true"></span>
      <figcaption class="hero-caption"><span>${esc(nomeImovel(hero))}, ${esc(hero.bairro)}. ${brl(hero.preco)}</span><a href="${esc(hero.url)}" ${ext} data-ev="property_view" data-sec="hero" data-ref="${hero.codigo}">Ver ficha</a></figcaption>
    </figure>
  </div>
  <div class="container search-wrap">${searchForm(pre)}</div>
</section>
${trustBlock()}
${galleryBlock(pre)}
${bairrosBlock(pre)}
${ownerBlock(pre)}
${finBlock(pre)}
${referralBlock()}
${reviewsBlock()}
${aboutBlock(pre)}
${blog.home(pre)}
${faqBlock()}
${contactBlock(pre)}`,
}));

const outrosBairros = [...new Set(selecao.map((p) => p.bairro).filter(Boolean))].filter((b) => !biz.bairros.some((x) => x.nome === b)).sort((a, b) => a.localeCompare(b, 'pt-BR'));

pages.push(page({
  route: 'comprar/', current: 'comprar/',
  title: 'Imóveis à Venda em Uberlândia | Grande Conquista',
  desc: 'Explore casas, apartamentos e terrenos à venda em Uberlândia e converse com a Grande Conquista para encontrar seu imóvel.',
  crumbs: [['Comprar', 'comprar/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Comprar', 'comprar/']], h1: 'Encontre imóveis à venda em Uberlândia.', lead: 'Explore nosso catálogo de casas, apartamentos e terrenos ou compartilhe o que procura com nossa equipe.', ctas: `<a class="btn" href="${CATALOG}" ${ext} data-ev="catalog_open" data-sec="comprar"><span class="btn-inner">Explorar catálogo de imóveis${ic('arrow', 'icon-arrow')}</span></a><a class="btn btn-ghost" href="${wa(MSG.ajuda)}" ${ext} data-ev="whatsapp_click" data-sec="comprar"><span class="btn-inner">${ic('wa', 'icon-fill')}Pedir ajuda a um corretor</span></a>` })}
<section class="section bg-ivory" aria-labelledby="sel-titulo">
  <div class="container">
    <div style="margin-bottom:48px">${searchForm(pre, 'busca')}</div>
    <div class="section-head">
      <h2 class="h2 reveal" id="sel-titulo">Uma seleção para começar.</h2>
      <p class="lead reveal">${selecao.length} imóveis escolhidos do catálogo, atualizados automaticamente. Para ver todas as opções, use a busca acima ou o catálogo completo.</p>
    </div>
    <div class="chips" role="group" aria-label="Filtrar a seleção por tipo">
      <button class="chip" type="button" data-filter="todos" aria-pressed="true">Todos</button>
      <button class="chip" type="button" data-filter="Casa" aria-pressed="false">Casas</button>
      <button class="chip" type="button" data-filter="Apartamento" aria-pressed="false">Apartamentos</button>
      <button class="chip" type="button" data-filter="Terreno" aria-pressed="false">Terrenos</button>
    </div>
    <p class="sr-only" id="cat-count" aria-live="polite">${selecao.length} imóveis nesta seleção</p>
    <ul class="cat-grid" role="list">${selecao.map((p, i) => propCard(p, i, selecao.length, pre, { index: false, sec: 'comprar' })).join('\n')}</ul>
    <div class="cat-cta reveal">
      <p>São ${num(TOTAL)} imóveis no catálogo completo.</p>
      <a class="btn" href="${CATALOG}" ${ext} data-ev="catalog_open" data-sec="comprar-fim"><span class="btn-inner">Ver o catálogo completo${ic('arrow', 'icon-arrow')}</span></a>
    </div>
  </div>
</section>
${finBlock(pre)}
${faqBlock([FAQ[0], FAQ[2], FAQ[5], FAQ[1]], { bg: 'bg-white' })}`,
  ld: [faqLd([FAQ[0], FAQ[2], FAQ[5], FAQ[1]])],
}));

pages.push(page({
  route: 'bairros/', current: 'bairros/',
  title: 'Bairros de Uberlândia para Morar | Grande Conquista',
  desc: 'Explore bairros de Uberlândia e conheça oportunidades de casas, apartamentos e terrenos com a Grande Conquista.',
  crumbs: [['Bairros', 'bairros/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Bairros', 'bairros/']], h1: 'Explore os bairros de Uberlândia.', lead: 'Cada bairro abre o catálogo já filtrado, com as opções disponíveis naquele lugar.' })}
<section class="section bg-white" aria-labelledby="b-titulo">
  <div class="container">
    <div class="section-head">
      <h2 class="h2 reveal" id="b-titulo">Bairros em destaque.</h2>
      <p class="lead reveal">A contagem mostra quantos imóveis o catálogo tinha em cada bairro na última atualização.</p>
    </div>
    ${bairrosCards()}
    ${outrosBairros.length ? `<div style="margin-top:64px">
      <h2 class="h3-ed reveal">Outros bairros com imóveis na nossa seleção</h2>
      <ul class="chips reveal" role="list" style="margin-top:20px">${outrosBairros.map((b) => `<li><a class="chip" style="display:inline-flex;align-items:center;text-decoration:none" href="${cat({ bairro: b })}" ${ext} data-ev="catalog_open" data-sec="bairros-lista">${esc(b)}</a></li>`).join('')}</ul>
    </div>` : ''}
    <div class="cat-cta reveal">
      <p>Procura um bairro específico? A gente busca para você.</p>
      <a class="btn" href="${wa(MSG.bairros)}" ${ext} data-ev="whatsapp_click" data-sec="bairros"><span class="btn-inner">${ic('wa', 'icon-fill')}Receber opções no WhatsApp</span></a>
    </div>
  </div>
</section>`,
}));

pages.push(page({
  route: 'anuncie-seu-imovel/', current: 'anuncie-seu-imovel/',
  title: 'Anuncie seu Imóvel em Uberlândia | Grande Conquista',
  desc: 'Quer vender um imóvel em Uberlândia? Converse com a Grande Conquista e conheça os próximos passos para anunciar sua propriedade.',
  crumbs: [['Anuncie seu imóvel', 'anuncie-seu-imovel/']],
  ld: [faqLd([FAQ[4]])],
  body: (pre) => `${pageHero(pre, { crumbs: [['Anuncie seu imóvel', 'anuncie-seu-imovel/']], h1: 'Anuncie seu imóvel em Uberlândia.', lead: 'Conte o que você tem e o que pretende com a venda. A conversa começa no WhatsApp, sem compromisso de assinar nada.', ctas: `<a class="btn" href="#form-anuncie"><span class="btn-inner">Contar sobre meu imóvel${ic('arrow', 'icon-arrow')}</span></a><a class="btn btn-ghost" href="${wa(MSG.dono)}" ${ext} data-ev="owner_contact" data-sec="anuncie-topo"><span class="btn-inner">${ic('wa', 'icon-fill')}Falar direto no WhatsApp</span></a>` })}
${ownerBlock(pre)}
${faqBlock([FAQ[4], FAQ[1], FAQ[6]], { title: 'Dúvidas de quem vai vender.' })}`,
}));

pages.push(page({
  route: 'financiamento/', current: 'financiamento/',
  title: 'Financiamento Imobiliário em Uberlândia | Grande Conquista',
  desc: 'Entenda os caminhos para financiamento imobiliário, Minha Casa, Minha Vida e uso do FGTS na compra do seu imóvel.',
  crumbs: [['Financiamento', 'financiamento/']],
  ld: [faqLd([FAQ[2], FAQ[3]])],
  body: (pre) => `${pageHero(pre, { crumbs: [['Financiamento', 'financiamento/']], h1: 'Conheça as possibilidades de financiar seu imóvel.', lead: 'Faça uma conta inicial aqui mesmo e converse com a nossa equipe sobre os caminhos possíveis para o seu caso.' })}
${finBlock(pre)}
${faqBlock([FAQ[2], FAQ[3]], { title: 'Perguntas sobre financiamento.', bg: 'bg-white' })}`,
}));

pages.push(page({
  route: 'sobre/', current: 'sobre/',
  title: 'Sobre a Grande Conquista | Imobiliária em Uberlândia',
  desc: `Conheça a Grande Conquista Negócios Imobiliários, CRECI ${biz.creci}, e sua presença em Uberlândia, Minas Gerais.`,
  crumbs: [['Sobre', 'sobre/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Sobre', 'sobre/']], h1: 'Conheça a Grande Conquista.', lead: `Imobiliária no bairro Martins, em Uberlândia, com CRECI ${biz.creci}. Compra e venda de casas, apartamentos e terrenos.` })}
${aboutBlock(pre, { cta: false })}
${trustBlock()}
${reviewsBlock()}
${contactBlock(pre)}`,
}));

pages.push(page({
  route: 'contato/',
  title: 'Contato da Grande Conquista | Imobiliária em Uberlândia',
  desc: 'Fale com a Grande Conquista Negócios Imobiliários pelo WhatsApp ou consulte nosso endereço no bairro Martins, em Uberlândia.',
  crumbs: [['Contato', 'contato/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Contato', 'contato/']], h1: 'Fale com a Grande Conquista.', lead: `${esc(biz.endereco.rua)}, ${esc(biz.endereco.bairro)}, Uberlândia. WhatsApp ${biz.telefone}.` })}
${contactBlock(pre)}`,
}));

pages.push(page({
  route: 'politica-de-privacidade/',
  title: 'Política de Privacidade | Grande Conquista',
  desc: 'Conheça as informações sobre tratamento de dados pessoais no site da Grande Conquista Negócios Imobiliários.',
  crumbs: [['Política de Privacidade', 'politica-de-privacidade/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Política de Privacidade', 'politica-de-privacidade/']], h1: 'Política de Privacidade.', lead: 'Como este site trata as informações de quem o visita. Última atualização: 24/12/2026.' })}
<section class="section bg-white">
  <div class="container prose">
    <h2>Quem é o controlador</h2>
    <p><strong>${esc(biz.razaoSocial)}</strong>, CNPJ ${biz.cnpj}, CRECI ${biz.creci}, com endereço comercial na ${esc(biz.endereco.rua)}, ${esc(biz.endereco.bairro)}, Uberlândia, MG, CEP ${biz.endereco.cep}.</p>
    <h2>Quais dados o site trata</h2>
    <p>O site não tem cadastro nem área logada para visitantes. Os formulários de contato e de anúncio pedem nome, WhatsApp e informações sobre o imóvel ou o motivo do contato. Esses dados <strong>não são enviados a um servidor</strong>: o próprio navegador monta uma mensagem e abre o WhatsApp, e você decide se envia.</p>
    <p>A busca de imóveis e a calculadora de financiamento funcionam no seu aparelho e não coletam dados pessoais. Os valores da calculadora não são guardados.</p>
    <h2>Para que usamos</h2>
    <p>As informações que você envia pelo WhatsApp são usadas para responder à sua solicitação: atendimento sobre compra, venda, financiamento ou outra dúvida que você trouxer. A base legal é o atendimento a um pedido seu e as tratativas que antecedem um contrato.</p>
    <h2>WhatsApp, catálogo e mapa</h2>
    <ul>
      <li><strong>WhatsApp:</strong> a conversa acontece no aplicativo da Meta, que tem política de privacidade própria.</li>
      <li><strong>Catálogo de imóveis:</strong> as fichas e a busca completa ficam na plataforma Chave7, que tem política própria.</li>
      <li><strong>Mapa:</strong> o mapa do Google só é carregado se você clicar em "Carregar mapa". Antes disso, nenhum dado é enviado ao Google por esta página.</li>
    </ul>
    <h2>Cookies</h2>
    <p>Este site não usa cookies de publicidade nem de estatística. Ele guarda apenas uma marcação temporária no navegador (apagada ao fechar a aba) para não repetir a animação de abertura. Se um dia passarmos a usar ferramentas de estatística ou de anúncios, elas só serão ativadas com o seu consentimento, e esta política será atualizada.</p>
    <h2>Por quanto tempo guardamos</h2>
    <p>As conversas recebidas pelo WhatsApp são mantidas pelo tempo necessário para o atendimento e para o cumprimento de obrigações legais.</p>
    <h2>Seus direitos</h2>
    <p>Você pode pedir confirmação de tratamento, acesso, correção, anonimização ou exclusão dos seus dados, além de informações sobre compartilhamento, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
    <h2>Como falar com a gente sobre seus dados</h2>
    <p>Pelo WhatsApp <a href="${wa('Olá! Tenho uma solicitação sobre meus dados pessoais.')}" ${ext}>${biz.telefone}</a> ou no endereço comercial acima.</p>
    <h2>Mudanças nesta política</h2>
    <p>Esta política pode ser atualizada quando o funcionamento do site mudar. A data da última atualização fica no topo da página.</p>
  </div>
</section>`,
}));

pages.push(page({
  route: 'area-do-corretor/', noindex: true,
  title: 'Área do corretor | Grande Conquista',
  desc: 'Como cadastrar imóveis e escolher os destaques do site da Grande Conquista.',
  crumbs: [['Área do corretor', 'area-do-corretor/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Área do corretor', 'area-do-corretor/']], h1: 'Cadastre na Chave7. O site atualiza sozinho.', lead: 'Um cadastro só: o imóvel aparece no catálogo e, se for destaque, na vitrine da página inicial.', ctas: `<a class="btn" href="${biz.catalogo.painel}" ${ext}><span class="btn-inner">Cadastrar imóvel na Chave7${ic('arrow', 'icon-arrow')}</span></a>` })}
<section class="section bg-ivory">
  <div class="container">
    <ol class="broker-steps" role="list">
      <li><span class="n">1</span><h3>Cadastre no painel</h3><p>Entre no painel da Chave7 e cadastre o imóvel com fotos, preço e descrição, como já faz hoje.</p></li>
      <li><span class="n">2</span><h3>Marque como destaque</h3><p>Imóveis marcados como destaque no painel entram primeiro na vitrine da página inicial. O resto da vitrine é completado com uma mistura de casas, apartamentos e terrenos.</p></li>
      <li><span class="n">3</span><h3>Pronto</h3><p>O site confere a Chave7 a cada 6 horas e se atualiza sozinho. Imóvel vendido ou retirado sai da vitrine na próxima atualização.</p></li>
    </ol>
    <p class="note-box">Quer fixar um imóvel específico na vitrine? Peça ao responsável pelo site para incluir o código (ex.: C7-7658) na lista de fixos. Última atualização dos imóveis: ${new Date(im.atualizadoEm).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.</p>
  </div>
</section>`,
}));

pages.push(page({
  route: 'blog/', current: 'blog/',
  title: 'Blog: Comprar, Financiar e Vender em Uberlândia | Grande Conquista',
  desc: 'Guias da Grande Conquista para quem vai comprar, financiar ou vender um imóvel em Uberlândia.',
  crumbs: [['Blog', 'blog/']],
  body: (pre) => `${pageHero(pre, { crumbs: [['Blog', 'blog/']], h1: 'Leia antes de decidir.', lead: 'Guias curtos e diretos para quem vai comprar, financiar ou vender um imóvel em Uberlândia.' })}
<section class="section bg-ivory" aria-label="Artigos"><div class="container">${blog.lista(pre)}</div></section>`,
}));
for (const p of blog.posts) pages.push(page({
  route: p.route, current: 'blog/', title: `${p.seo} | Grande Conquista`, desc: p.desc,
  crumbs: [['Blog', 'blog/'], [p.titulo, p.route]], ld: p.ld, og: `img/blog/${p.slug}-og.jpg`, ogType: 'article', body: p.body,
}));

const page404 = page({
  route: '404.html', abs: true, noindex: true,
  title: 'Página não encontrada | Grande Conquista',
  desc: 'A página procurada não existe ou mudou de endereço.',
  body: (pre) => `<section class="page-hero" style="min-height:70vh;display:flex;align-items:center">
  <div class="container">
    <h1 class="h1">Não encontramos esta página.</h1>
    <p class="lead">Você pode voltar ao início, explorar os imóveis ou conversar com nossa equipe.</p>
    <div class="hero-ctas"><a class="btn" href="${pre}"><span class="btn-inner">Voltar ao início</span></a><a class="btn btn-ghost" href="${CATALOG}" ${ext}><span class="btn-inner">Explorar imóveis${ic('arrow', 'icon-arrow')}</span></a></div>
  </div>
  <span class="line" aria-hidden="true"></span>
</section>`,
});

/* ---------------- gravação ---------------- */
async function copyDir(src, dst) {
  await fs.mkdir(dst, { recursive: true });
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) await copyDir(s, d); else await fs.copyFile(s, d);
  }
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  const A = path.join(DIST, 'assets');
  await copyDir(path.join(ROOT, 'public/img'), path.join(A, 'img'));
  await copyDir(path.join(ROOT, 'src/css'), path.join(A, 'css'));
  await copyDir(path.join(ROOT, 'src/js'), path.join(A, 'js'));
  await fs.mkdir(path.join(A, 'vendor'), { recursive: true });
  for (const [from, to] of [['gsap/dist/gsap.min.js', 'gsap.min.js'], ['gsap/dist/ScrollTrigger.min.js', 'ScrollTrigger.min.js'], ['lenis/dist/lenis.min.js', 'lenis.min.js']]) {
    await fs.copyFile(path.join(ROOT, 'node_modules', from), path.join(A, 'vendor', to));
  }
  await fs.mkdir(path.join(A, 'fonts'), { recursive: true });
  for (const [pkg, fam, w] of [['cormorant-garamond', 'cormorant-garamond', 500], ['cormorant-garamond', 'cormorant-garamond', 600], ['manrope', 'manrope', 400], ['manrope', 'manrope', 500], ['manrope', 'manrope', 600], ['manrope', 'manrope', 700]]) {
    await fs.copyFile(path.join(ROOT, `node_modules/@fontsource/${pkg}/files/${fam}-latin-${w}-normal.woff2`), path.join(A, 'fonts', `${fam}-${w}.woff2`));
  }

  // Favicon: só a casinha do logo, em fundo preto
  const icon = await sharp(path.join(ROOT, 'public/img/marca/quadrado.png')).extract({ left: 153, top: 104, width: 96, height: 96 }).toBuffer();
  for (const [n, s] of [['favicon-32.png', 32], ['favicon-192.png', 192], ['apple-touch-icon.png', 180], ['favicon-512.png', 512]]) {
    await sharp(icon).resize(s, s).flatten({ background: '#00050B' }).png().toFile(path.join(DIST, n));
  }
  await fs.copyFile(path.join(DIST, 'favicon-32.png'), path.join(DIST, 'favicon.ico')).catch(() => {});

  // Imagem de compartilhamento 1200x630
  const foto = await sharp(path.join(ROOT, 'public', hero.foto + '-1200.webp')).resize(440, 550, { fit: 'cover' }).toBuffer();
  const logo = await sharp(path.join(ROOT, 'public/img/marca/logo-clara.png')).resize(360).toBuffer();
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect x="708" y="68" width="440" height="550" fill="none" stroke="#F4B700" stroke-width="3"/>
    <rect x="80" y="420" width="64" height="3" fill="#F4B700"/>
    <text x="80" y="490" font-family="Georgia, serif" font-size="44" fill="#F8F7F3">Imobiliária em Uberlândia</text>
    <text x="80" y="540" font-family="Arial, sans-serif" font-size="22" fill="#B6BEC7">Casas, apartamentos e terrenos · CRECI ${biz.creci}</text>
  </svg>`);
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#00050B' } })
    .composite([{ input: svg, left: 0, top: 0 }, { input: foto, left: 680, top: 40 }, { input: logo, left: 70, top: 150 }])
    .jpeg({ quality: 84 }).toFile(path.join(A, 'img/og.jpg'));

  // Imagem de compartilhamento de cada artigo
  for (const p of blog.posts) {
    await sharp(path.join(ROOT, 'public/img/blog', p.capaArquivo + '-1600.webp')).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(path.join(A, 'img/blog', p.slug + '-og.jpg'));
  }

  // Páginas
  const routes = ['', 'comprar/', 'bairros/', 'anuncie-seu-imovel/', 'financiamento/', 'sobre/', 'contato/', 'politica-de-privacidade/', 'area-do-corretor/', 'blog/', ...blog.posts.map((p) => p.route)];
  for (let i = 0; i < routes.length; i++) {
    const dir = path.join(DIST, routes[i]);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'index.html'), pages[i]);
  }
  await fs.writeFile(path.join(DIST, '404.html'), page404);

  // robots, sitemap, llms
  const indexaveis = routes.filter((r) => r !== 'area-do-corretor/');
  await fs.writeFile(path.join(DIST, 'robots.txt'), PREVIEW ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /area-do-corretor/\n\nSitemap: ${BASE_URL}sitemap.xml\n`);
  const hoje = new Date().toISOString().slice(0, 10);
  await fs.writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexaveis.map((r) => `  <url><loc>${BASE_URL}${r}</loc><lastmod>${hoje}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  await fs.writeFile(path.join(DIST, 'llms.txt'), `# ${biz.nome}

> Imobiliária em Uberlândia, Minas Gerais. Compra e venda de casas, apartamentos e terrenos, lançamentos e orientação sobre financiamento. CRECI ${biz.creci}.

- Razão social: ${biz.razaoSocial}, CNPJ ${biz.cnpj}
- Endereço: ${biz.endereco.rua}, ${biz.endereco.bairro}, Uberlândia, MG, CEP ${biz.endereco.cep}
- Telefone e WhatsApp: ${biz.telefone}
- Não faz locação de imóveis.

## Páginas
- [Início](${BASE_URL})
- [Comprar](${BASE_URL}comprar/)
- [Bairros](${BASE_URL}bairros/)
- [Anuncie seu imóvel](${BASE_URL}anuncie-seu-imovel/)
- [Financiamento](${BASE_URL}financiamento/)
- [Sobre](${BASE_URL}sobre/)
- [Contato](${BASE_URL}contato/)
- [Blog](${BASE_URL}blog/)
${blog.posts.map((p) => `- [${p.titulo}](${BASE_URL}${p.route})`).join('\n')}

## Links oficiais
- [Catálogo de imóveis](${CATALOG})
- [Instagram](${biz.instagram})
- [Perfil no Google](${biz.google})
`);
  await fs.writeFile(path.join(DIST, '.nojekyll'), '');
  console.log(`ok: ${routes.length + 1} páginas em dist/ (${PREVIEW ? 'prévia, noindex' : 'produção'})`);
}

await main();
