// Conteúdo e montagem do blog. Recebe do build.mjs os ajudantes do site (ícones, links, imóveis).
// Artigo novo: acrescentar um objeto em POSTS. A página, a listagem, a home e o sitemap saem sozinhos.

const CC = {
  'by-sa-4': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br'],
  'by-sa-3': ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br'],
};
// Fotos fixas do blog em public/img/blog (a de imóvel é cópia: a original some quando o imóvel é vendido)
const FOTOS = {
  tubal: { f: 'praca-tubal-vilela-uberlandia', alt: 'Praça Tubal Vilela, em Uberlândia, vista de cima, com árvores, jardins e espelhos d’água', cap: 'Praça Tubal Vilela, no Centro.', by: 'Erickmff', lic: 'by-sa-4', src: 'https://commons.wikimedia.org/wiki/File:Pra%C3%A7a_Tubal_Vilela.jpg' },
  santaMonica: { f: 'bairro-santa-monica-uberlandia', alt: 'Prédios e casas do bairro Santa Mônica, em Uberlândia, sob céu azul', cap: 'Santa Mônica, um dos bairros do nosso catálogo.', by: 'Vitor Mazuco', lic: 'by-sa-3', src: 'https://commons.wikimedia.org/wiki/File:Uberl%C3%A2ndia_Santa_Monica.JPG' },
  santaMaria: { f: 'predios-santa-maria-uberlandia', alt: 'Prédios do bairro Santa Maria, na zona sul de Uberlândia, no fim da tarde', cap: 'Fim de tarde no Santa Maria, zona sul de Uberlândia.', by: 'Will7', lic: 'by-sa-4', src: 'https://commons.wikimedia.org/wiki/File:Santa_Maria_Uberl%C3%A2ndia_2.jpg' },
  sabia: { f: 'parque-do-sabia-uberlandia', alt: 'Jardins e lago no Parque do Sabiá, em Uberlândia', cap: 'Parque do Sabiá.', by: 'Chadecesio', lic: 'by-sa-4', src: 'https://commons.wikimedia.org/wiki/File:Vista_da_parte_do_Parque_do_Sabi%C3%A1.jpg' },
  casa: { pos: '50% 32%', f: 'casa-a-venda-uberlandia', alt: 'Fachada de casa com jardim no Jardim Holanda, em Uberlândia', cap: 'Casa do nosso catálogo, no Jardim Holanda.' },
  atendimento: { f: 'atendimento-grande-conquista', alt: 'Sala de atendimento da Grande Conquista, com mapa de Uberlândia na parede', cap: 'Nossa sala de atendimento, no bairro Martins.' },
};

export function criarBlog({ esc, ic, ext, wa, cat, num, brl, im, selecao, nomeImovel, feats, MSG, CATALOG, TOTAL, BASE_URL, ENTITY, biz, dims }) {
  /* ---------- peças do texto ---------- */
  const foto = (k) => FOTOS[k];
  const img = (pre, k, sizes, lazy = true) => {
    const { f, alt, pos } = foto(k); const [w, h] = dims[f];
    return `<img src="${pre}assets/img/blog/${f}-800.webp" srcset="${pre}assets/img/blog/${f}-800.webp 800w, ${pre}assets/img/blog/${f}-1600.webp ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"${pos ? ` style="object-position:${pos}"` : ''}>`;
  };
  const credito = (k) => {
    const p = foto(k);
    return `${esc(p.cap)}${p.by ? ` <span class="credit">Foto: <a href="${p.src}" ${ext}>${esc(p.by)}</a>, <a href="${CC[p.lic][1]}" ${ext}>${CC[p.lic][0]}</a>, via Wikimedia Commons</span>` : ''}`;
  };
  const figura = (pre, k) => `<figure class="art-fig"><div class="img-reveal">${img(pre, k, '(min-width: 1024px) 860px, 100vw')}<span class="curtain" aria-hidden="true"></span></div><figcaption>${credito(k)}</figcaption></figure>`;
  const frase = (t) => `<p class="art-quote" data-acende>${t}</p>`;
  const dica = (titulo, t) => `<aside class="art-tip reveal"><p class="t">${titulo}</p><p>${t}</p></aside>`;
  const hl = (t) => `<mark class="hl">${t}</mark>`;
  const lista = (itens) => `<ul class="art-check" role="list">${itens.map((t) => `<li class="reveal">${ic('check')}<span>${t}</span></li>`).join('')}</ul>`;
  const chamada = (titulo, botoes) => `<div class="art-cta reveal"><p>${titulo}</p><div class="row">${botoes}</div></div>`;
  const btn = (href, label, { fora = false, zap = false, ghost = false } = {}) => `<a class="btn${ghost ? ' btn-ghost' : ''}" href="${href}"${fora ? ` ${ext}` : ''}${zap ? ' data-ev="whatsapp_click" data-sec="blog"' : ''}><span class="btn-inner">${zap ? ic('wa', 'icon-fill') : ''}${label}${zap ? '' : ic('arrow', 'icon-arrow')}</span></a>`;

  // Imóvel dentro do texto: sai do catálogo atual. Se o preferido foi vendido, entra o próximo que serve.
  const imovel = (pre, { codigo, serve, rotulo }) => {
    const ok = selecao.filter(serve);
    const p = ok.find((x) => x.codigo === codigo) || ok[0];
    if (!p) return '';
    const nome = nomeImovel(p);
    return `<aside class="art-prop reveal" aria-label="Imóvel do catálogo">
  <div class="art-prop-media"><img src="${pre}assets/${p.foto}-720.webp" width="720" height="900" alt="Foto do imóvel: ${esc(nome)} no ${esc(p.bairro)}, Uberlândia" loading="lazy" decoding="async"></div>
  <div class="art-prop-body">
    <p class="tag">${rotulo}</p>
    <p class="prop-name">${esc(nome)}</p>
    <p class="prop-where">${ic('pin')}${esc(p.bairro)}, ${esc(p.cidade || biz.cidade)}</p>
    <p class="prop-price">${brl(p.preco)}</p>
    <ul class="prop-feats" role="list">${feats(p).map(([k, t]) => `<li>${ic(k)}${t}</li>`).join('')}</ul>
    <div class="prop-actions">
      <a class="link-arrow" href="${esc(p.url)}" ${ext} data-ev="property_view" data-sec="blog" data-ref="${p.codigo}">Conhecer imóvel<span class="sr-only">: ${esc(nome)}</span>${ic('arrow')}</a>
      <a class="wa-link" href="${wa(MSG.imovel({ ...p, nome }))}" ${ext} data-ev="property_contact" data-sec="blog" data-ref="${p.codigo}">${ic('wa', 'icon-fill')}Conversar<span class="sr-only"> sobre este imóvel pelo WhatsApp</span></a>
    </div>
  </div>
</aside>`;
  };
  const bairros = () => `<ul class="art-bairros" role="list">${im.bairros.map((b) => `<li class="reveal"><a href="${cat({ bairro: b.nome })}" ${ext} data-ev="catalog_open" data-sec="blog-bairros"><span class="name">${esc(b.nome)}</span><span class="count">${b.total ? `${num(b.total)} imóveis` : 'Ver imóveis'}</span>${ic('arrow')}</a></li>`).join('')}</ul>`;

  const FIN = 'como-financiar-imovel-em-uberlandia', BAI = 'como-escolher-bairro-em-uberlandia', VEN = 'como-vender-imovel-em-uberlandia';
  const art = (pre, slug, t) => `<a href="${pre}blog/${slug}/">${t}</a>`;

  /* ---------- artigos ---------- */
  const POSTS = [
    {
      slug: FIN, capa: 'santaMaria', categoria: 'Financiamento', data: '2026-12-28',
      titulo: 'Como financiar um imóvel em Uberlândia, passo a passo',
      seo: 'Como Financiar um Imóvel em Uberlândia: Passo a Passo',
      desc: 'Da primeira conta ao registro em cartório: entenda as etapas do financiamento imobiliário em Uberlândia e o que conferir antes de assinar.',
      lead: 'Seis etapas entre a vontade de sair do aluguel e a chave na mão. Entender cada uma antes da primeira visita poupa tempo e frustração.',
      sumario: 'Da primeira conta ao registro em cartório, as seis etapas explicadas sem complicação.',
      secoes: (pre) => [
        ['Comece pela sua conta, não pelo imóvel', `
<p>Antes de olhar anúncios, olhe para o seu orçamento. O banco analisa a renda e também o que ela já tem comprometido: outras parcelas, cartão, empréstimos. ${hl('Quanto menos dívida em aberto, melhor a sua posição')} na hora da análise.</p>
<p>Aproveite para separar o básico: documento com foto, CPF, comprovante de renda, de residência e de estado civil. A lista final varia conforme o banco e o tipo de renda, seja carteira assinada, trabalho autônomo ou serviço público.</p>
${frase('A parcela certa é a que cabe no mês com folga, e não a maior que o banco aprova.')}`],
        ['Faça uma simulação', `
<p>A simulação dá uma primeira ideia da parcela, do prazo e da entrada. Você pode começar pela nossa <a href="${pre}financiamento/">calculadora de financiamento</a>, que mostra quanto do valor do imóvel precisaria ser financiado.</p>
<p>Depois, confirme as condições com o banco. Taxas e regras mudam com o tempo e de uma instituição para outra, então o número que vale é o da simulação feita no seu nome, perto da data de contratar.</p>
${chamada('Faça a primeira conta agora, sem informar seus dados.', btn(`${pre}financiamento/`, 'Abrir a calculadora'))}`],
        ['Descubra de onde vem a entrada', `
<p>Em geral, o financiamento cobre uma parte do valor e o restante sai como entrada. Ela pode vir de economias, da venda de outro bem e, em muitos casos, do FGTS, ${hl('desde que você e o imóvel cumpram as regras do fundo')}.</p>
<p>Programas como o Minha Casa, Minha Vida têm limites próprios de renda e de valor do imóvel, atualizados pelo governo. Vale perguntar em qual situação você se encaixa hoje.</p>
${dica('Pergunte assim', '“No meu caso, o que posso usar como entrada?” A resposta depende do seu perfil, e não do que funcionou para um conhecido.')}`],
        ['Escolha um imóvel que possa ser financiado', `
<p>Nem todo imóvel aceita financiamento. Depende da documentação, da situação do vendedor e da avaliação do banco. ${hl('Confirme isso antes de marcar a visita')}, para não se encantar por uma casa que não cabe no plano.</p>
${imovel(pre, { codigo: 'C7-9253', serve: (p) => p.financiamento && p.tipo !== 'Terreno', rotulo: 'Cadastrado como financiável' })}
<p>Ainda não sabe em que região procurar? Leia também ${art(pre, BAI, 'como escolher o bairro certo em Uberlândia')}.</p>`],
        ['Aguarde a avaliação do banco', `
<p>Com o imóvel escolhido, o banco avalia o bem e confere os documentos dele e do vendedor. O valor encontrado pode ser diferente do anunciado, e o crédito costuma ser calculado sobre o menor dos dois.</p>
<p>Na prática, ${hl('se a avaliação vier abaixo do preço, a entrada aumenta')}. Tenha uma reserva para essa possibilidade.</p>
${figura(pre, 'atendimento')}`],
        ['Assine, registre e receba as chaves', `
<p>Com o crédito aprovado, vem a assinatura. No financiamento, o contrato com o banco costuma valer como escritura e segue direto para o Cartório de Registro de Imóveis.</p>
<p>Além do valor do imóvel, existem o ITBI, que é o imposto municipal de transmissão, as taxas do banco e o registro. Peça uma estimativa desses custos logo no começo.</p>
${frase('Só depois do registro no cartório o imóvel é, de fato, seu.')}`],
        ['Antes de assinar, confira', lista(['A parcela cabe no orçamento com folga?', 'Você sabe o prazo total e quanto vai pagar até o fim?', 'ITBI, taxas e registro estão previstos na conta?', 'A documentação do imóvel está regular?', 'Você tirou todas as dúvidas sobre o contrato?']), true],
      ],
      fim: () => chamada('Quer entender o seu caso? Converse com a nossa equipe.', btn(wa(MSG.fin), 'Conversar sobre financiamento', { fora: true, zap: true })),
    },
    {
      slug: BAI, capa: 'tubal', categoria: 'Bairros', data: '2026-12-28',
      titulo: 'Como escolher o bairro certo para morar em Uberlândia',
      seo: 'Como Escolher o Bairro para Morar em Uberlândia',
      desc: 'Sete perguntas para escolher o bairro ideal em Uberlândia, com imóveis no Santa Mônica, Gávea, Jardim Holanda, Jardim Europa e outros.',
      lead: 'A casa você reforma. O bairro, não. Sete perguntas para responder antes de se apaixonar por um imóvel.',
      sumario: 'Sete perguntas para responder antes de se apaixonar por um imóvel.',
      secoes: (pre) => [
        ['Quanto cabe no orçamento, com tudo?', `
<p>O preço do imóvel é só uma parte. Some condomínio, IPTU e o gasto com transporte até o trabalho. ${hl('Um imóvel mais barato e mais longe pode custar mais no fim do mês.')}</p>
<p>Se você pretende financiar, comece por ${art(pre, FIN, 'nosso passo a passo do financiamento')} e chegue às visitas sabendo o seu limite.</p>`],
        ['Como vai ser o seu trajeto?', `
<p>Trabalho, escola, faculdade, casa da família. Marque no mapa os lugares aonde você vai toda semana e faça o caminho no horário de pico, de verdade, antes de decidir.</p>
${frase('Visite o bairro numa terça às seis da tarde. É nesse dia que você vai morar nele.')}`],
        ['Casa, apartamento ou terreno?', `
<p>Quem quer quintal e liberdade costuma olhar casa. Quem prefere praticidade e menos manutenção olha apartamento. O terreno atende quem quer construir do próprio jeito e pode esperar pela obra.</p>
<p>Essa resposta já reduz a lista, porque a oferta de cada tipo muda bastante de um bairro para outro.</p>
${imovel(pre, { codigo: 'C7-7658', serve: (p) => p.tipo === 'Casa' && im.bairros.some((b) => b.nome === p.bairro), rotulo: 'Para quem procura casa' })
  || imovel(pre, { codigo: '', serve: (p) => p.tipo === 'Casa', rotulo: 'Para quem procura casa' })}`],
        ['O que precisa estar perto?', `
<p>Mercado, farmácia, escola, posto de saúde, academia, área verde. Escreva o que você usa toda semana e ${hl('separe o que é essencial do que é só desejável')}. Sem essa lista, todo bairro parece bom.</p>
${figura(pre, 'sabia')}`],
        ['Como é a rua à noite e no domingo?', `
<p>A mesma rua muda de cara conforme a hora. Volte à noite e no fim de semana, repare no barulho, na iluminação e no movimento. Converse com quem mora e com quem tem comércio ali.</p>
${dica('Vale ouro', 'Pergunte a um vizinho: “O que você mudaria nesta rua?” Costuma dizer mais do que qualquer anúncio.')}`],
        ['O bairro acompanha os seus planos?', `
<p>Pense nos próximos cinco ou dez anos. A família vai crescer? Você pode querer vender? Observe obras, comércio novo e a procura por imóveis na região, e pergunte ao corretor o que ele tem visto. ${hl('Valorização ninguém garante')}, mas dá para decidir com mais informação.</p>
${figura(pre, 'santaMonica')}`],
        ['O que existe hoje para comprar?', `
<p>Por fim, compare o plano com a oferta real. Estes são seis bairros em destaque no nosso site e quantos imóveis o catálogo tem em cada um. Toque para ver as opções.</p>
${bairros()}
<p>Já tem um imóvel e quer trocar de bairro? Veja ${art(pre, VEN, 'como vender seu imóvel em Uberlândia')} e planeje as duas pontas juntas.</p>`],
      ],
      fim: () => chamada('Conte sua rotina e seu orçamento. A gente busca as opções.', btn(wa(MSG.bairros), 'Receber opções no WhatsApp', { fora: true, zap: true }) + btn(CATALOG, `Ver os ${num(TOTAL)} imóveis`, { fora: true, ghost: true })),
    },
    {
      slug: VEN, capa: 'casa', categoria: 'Vender', data: '2026-12-28',
      titulo: 'Como vender seu imóvel em Uberlândia sem dor de cabeça',
      seo: 'Como Vender seu Imóvel em Uberlândia: Guia Completo',
      desc: 'Preço, documentos, fotos, visitas e proposta: o passo a passo para vender seu imóvel em Uberlândia com segurança.',
      lead: 'Vender bem é acertar o preço, organizar os documentos e apresentar o imóvel como ele merece. Veja as seis etapas.',
      sumario: 'Preço, documentos, fotos e proposta: o que fazer antes de anunciar.',
      secoes: (pre) => [
        ['Acerte o preço de partida', `
<p>Preço alto demais afasta quem poderia comprar. Baixo demais, você perde dinheiro. A referência são imóveis parecidos, na mesma região e em estado de conservação semelhante.</p>
<p>Lembre que ${hl('preço anunciado não é preço vendido')}. Quem acompanha o mercado local ajuda a enxergar essa diferença.</p>
${frase('O valor que você imagina e o valor que o mercado paga nem sempre se encontram. Comece pelo segundo.')}`],
        ['Organize os documentos antes de anunciar', `
<p>Documento parado é venda parada. Separe a matrícula atualizada do imóvel, o carnê do IPTU, os documentos pessoais dos proprietários e, se houver, a declaração de quitação do condomínio. Outras certidões podem ser pedidas conforme o caso.</p>
<p>Isso pesa ainda mais quando o comprador vai financiar, porque o banco também analisa o imóvel. Entenda o lado de quem compra em ${art(pre, FIN, 'como financiar um imóvel em Uberlândia')}. ${hl('Imóvel que aceita financiamento alcança mais gente.')}</p>`],
        ['Prepare a casa para ser vista', `
<p>Não precisa reformar. Precisa estar limpo, claro e arrumado. Troque lâmpadas queimadas, conserte o que pinga, retoque a pintura marcada e guarde o excesso de objetos.</p>
${lista(['Janelas abertas e luz natural', 'Bancadas e mesas livres', 'Pequenos reparos feitos', 'Jardim e entrada cuidados', 'Objetos pessoais guardados'])}`],
        ['Capriche nas fotos e na descrição', `
<p>É pela foto que a pessoa decide se vai visitar. Fotografe de dia, na horizontal, a partir do canto do cômodo, e comece pela melhor imagem. Na descrição, vá direto ao que importa: bairro, metragem, quartos, vagas e se aceita financiamento.</p>
${imovel(pre, { codigo: 'C7-1580', serve: (p) => p.tipo === 'Casa' && p.quartos && p.vagas && p.areaConstruida, rotulo: 'Exemplo de anúncio do catálogo' })}`],
        ['Responda rápido e conduza as visitas', `
<p>Quem pergunta por um imóvel costuma perguntar por outros no mesmo dia. ${hl('A resposta que chega primeiro sai na frente.')}</p>
<p>Nas visitas, combine horário, abra a casa antes e deixe a pessoa olhar com calma. Fale com franqueza sobre os pontos fracos: eles aparecem de qualquer jeito, e a sinceridade ajuda a negociar.</p>
${figura(pre, 'atendimento')}`],
        ['Analise a proposta inteira, não só o valor', `
<p>Uma proposta tem preço, forma de pagamento, prazo e condições. Às vezes a de menor valor é a mais segura. Coloque tudo por escrito e só entregue as chaves conforme o combinado no contrato.</p>
${frase('Venda boa é a que termina registrada em cartório e sem pendência para nenhum dos lados.')}
<p>Vai comprar outro imóvel em seguida? Leia ${art(pre, BAI, 'como escolher o bairro certo')} antes de fechar as duas negociações.</p>`],
      ],
      fim: (pre) => chamada('Quer vender? Conte o que você tem, sem compromisso.', btn(`${pre}anuncie-seu-imovel/`, 'Anunciar meu imóvel') + btn(wa(MSG.dono), 'Falar no WhatsApp', { fora: true, zap: true, ghost: true })),
    },
  ];

  // Tempo de leitura contado do próprio texto (200 palavras por minuto)
  for (const p of POSTS) p.min = Math.max(2, Math.ceil(p.secoes('').map((x) => x[0] + ' ' + x[1]).join(' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length / 200));

  /* ---------- moldura ---------- */
  const dataBR = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
  const card = (pre, p, { grande = false, h = 'h3' } = {}) => `<article class="post-card${grande ? ' is-big' : ''} reveal">
  <div class="post-media">${img(pre, p.capa, grande ? '(min-width: 1024px) 760px, 100vw' : '(min-width: 1024px) 420px, 100vw')}</div>
  <div class="post-body">
    <p class="post-meta"><span>${p.categoria}</span>${p.min} min de leitura</p>
    <${h} class="post-title"><a href="${pre}blog/${p.slug}/">${p.titulo}</a></${h}>
    <p>${p.sumario}</p>
    <span class="go" aria-hidden="true">Ler artigo${ic('arrow')}</span>
  </div>
</article>`;

  const corpo = (pre, p) => {
    const s = p.secoes(pre).map(([t, html, semNumero], i) => ({ t, html, semNumero, id: `parte-${i + 1}`, n: i + 1 }));
    const itens = s.map((x) => `<li><a href="#${x.id}">${x.t}</a></li>`).join('');
    return `<div class="read-bar" aria-hidden="true"><span></span></div>
<article class="art">
  <header class="art-hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="Você está em"><ol><li><a href="${pre}">Início</a></li><li><a href="${pre}blog/">Blog</a></li><li aria-current="page">${p.categoria}</li></ol></nav>
      <h1 class="h1">${p.titulo}</h1>
      <div class="art-intro"><p class="lead">${p.lead}</p>
      <p class="art-meta"><span>Por ${esc(biz.nomeCurto)}</span><time datetime="${p.data}">${dataBR(p.data)}</time><span>${p.min} min de leitura</span></p></div>
    </div>
  </header>
  <figure class="art-cover"><div class="container"><div class="frame" data-parallax-box>${img(pre, p.capa, '(min-width: 1440px) 1320px, 100vw', false)}</div><figcaption>${credito(p.capa)}</figcaption></div></figure>
  <div class="container art-grid">
    <aside class="art-toc">
      <details open><summary>Neste artigo</summary><nav aria-label="Neste artigo"><ol role="list">${itens}</ol></nav></details>
    </aside>
    <div class="art-body">
      ${s.map((x) => `<section id="${x.id}" aria-labelledby="${x.id}-t"><h2 id="${x.id}-t" class="reveal">${x.semNumero ? '' : `<span class="n" aria-hidden="true">${x.n}</span>`}<span>${x.t}</span></h2>${x.html}</section>`).join('\n')}
      ${p.fim(pre)}
      <p class="art-note">Conteúdo informativo. Regras, taxas e documentos podem mudar: confirme as condições do seu caso antes de decidir.</p>
    </div>
  </div>
</article>
<section class="section bg-white" aria-labelledby="mais-t">
  <div class="container">
    <h2 class="h2 reveal" id="mais-t" style="margin-bottom:40px">Continue lendo.</h2>
    <div class="post-grid two">${POSTS.filter((o) => o !== p).map((o) => card(pre, o)).join('\n')}</div>
  </div>
</section>`;
  };

  const ld = (p) => ({
    '@type': 'BlogPosting', '@id': `${BASE_URL}blog/${p.slug}/#artigo`, headline: p.titulo, description: p.desc, inLanguage: 'pt-BR',
    datePublished: p.data, dateModified: p.data, articleSection: p.categoria,
    image: `${BASE_URL}assets/img/blog/${p.slug}-og.jpg`, mainEntityOfPage: { '@id': `${BASE_URL}blog/${p.slug}/#pagina` },
    author: { '@id': ENTITY['@id'] }, publisher: { '@id': ENTITY['@id'] },
  });

  return {
    posts: POSTS.map((p) => ({ ...p, capaArquivo: foto(p.capa).f, route: `blog/${p.slug}/`, body: (pre) => corpo(pre, p), ld: [ld(p)] })),
    lista: (pre) => `<div class="post-grid lead-first">${POSTS.map((p, i) => card(pre, p, { grande: i === 0, h: 'h2' })).join('\n')}</div>`,
    home: (pre) => `<section class="section bg-white" id="blog" aria-labelledby="blog-t">
  <div class="container">
    <div class="section-head">
      <h2 class="h2 reveal" id="blog-t">Leia antes de decidir.</h2>
      <p class="lead reveal">Guias curtos para quem vai comprar, financiar ou vender em Uberlândia. <a class="link-arrow" href="${pre}blog/">Ver o blog${ic('arrow')}</a></p>
    </div>
    <div class="post-grid">${POSTS.map((p) => card(pre, p)).join('\n')}</div>
  </div>
</section>`,
  };
}
