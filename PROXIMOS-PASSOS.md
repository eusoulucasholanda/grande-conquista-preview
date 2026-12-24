# Site da Grande Conquista · próximos passos

Retomar também por `G:\Meu Drive\02 - Profissional\Lucas Holanda\clientes\grande-conquista\RETOMAR.md` (decisões de Lucas) e `site/prompt-do-chatgpt.md` da mesma pasta (briefing completo: textos de cada seção, SEO, LGPD, critérios de aceite).

## Plano de design (já decidido, seguir)

- **Peça memorável: a linha de ouro.** Uma linha de 2 px em #F4B700 é o fio de todo o site: desenha no preloader, emoldura a foto do hero (deslocada 28 px), vira a barra de progresso da galeria horizontal, sublinha o item ativo do menu e o fim dos cards de bairro. O resto fica quieto.
- Cores: preto #00050B (seções escuras), marfim #F8F7F3 (base), areia #EEEAE2, branco, amarelo só como acento (botões, linhas, estrelas). Texto dourado pequeno em fundo claro usa #735200.
- Tipos: Cormorant Garamond 500/600 nos títulos, Manrope 400 a 700 no resto. Fontes locais em `public/fonts/` (copiar de `node_modules/@fontsource/*/files/*-latin-*-normal.woff2` com os nomes que o CSS usa: `cormorant-garamond-500.woff2`, `manrope-400.woff2` etc.).
- Evitar: rótulo em caixa alta acima de título, palavra destacada em itálico ou cor no título, travessão (regra do Lucas), "o imóvel dos seus sonhos", meta com " · ", cards todos iguais com sombra.
- Hero: desktop = texto em 7 colunas + foto vertical do imóvel em destaque como janela nas colunas 9 a 12, com legenda e link pra ficha; busca em painel marfim embaixo. Celular = foto de fundo com degradê, texto, botões, busca.
- Galeria horizontal (seção Imóveis selecionados, fundo marfim): seção fixada, cards passam de lado com o scroll (desktop e celular), barra dourada de progresso + contador "03 / 12", último card escuro "Ver os 2.523 imóveis do catálogo". Sem JS ou com reduzir movimento: rolagem lateral nativa com snap (o CSS já trata com `.js-horizontal`).
- Bairros: cards tipográficos (sem foto, não há foto autorizada), o 1º grande e escuro, com a contagem real do catálogo ("68 imóveis no catálogo") e link pro catálogo filtrado.
- Construtoras: seção escondida até o Paulo autorizar as marcas (PENDING).

## Falta construir

1. `src/js/motion.js` (GSAP + ScrollTrigger, Lenis só com ponteiro fino):
   - sai cedo se `prefers-reduced-motion`; marca `html.motion-ready` (o `main.js` remove a classe `js` se isso não acontecer, pra nada ficar escondido);
   - entrada do hero (h1, texto, botões, busca, atraso máximo 160 ms; foto visível na hora);
   - `.reveal` em lote, uma vez, ao entrar 12%; `.img-reveal .curtain` (cortina sobe, foto de 1.055 a 1);
   - parallax `[data-parallax]` até 24 px desktop e 12 px celular;
   - galeria: adicionar `.js-horizontal` na seção, pin em `.gallery-pin`, mover `.gallery-track` pelo excesso de largura, `scrub: 0.6`, atualizar `.gallery-progress span` (scaleX) e `.gallery-count`; `ScrollTrigger.config({ ignoreMobileResize: true })`; `refresh` depois das fontes e imagens;
   - `window.GCmotion.menuIn(menu)` (itens do menu com stagger de 40 ms) e `window.GClenis` (usado pelo botão "Encontrar meu imóvel").
2. `scripts/build.mjs`: gera `dist/` com caminhos relativos (funciona em `/grande-conquista-preview/` e no domínio). Páginas: `/`, `/comprar/`, `/bairros/`, `/anuncie-seu-imovel/`, `/financiamento/`, `/sobre/`, `/contato/`, `/politica-de-privacidade/`, `/area-do-corretor/` (noindex: botão "Cadastrar imóvel na Chave7" pro painel `grandeconquista.com/admin`, explica que o site atualiza sozinho e como fixar destaques), `404.html`. Copia `public/`, `src/`, `gsap.min.js`, `ScrollTrigger.min.js`, `lenis.min.js` pra `assets/vendor/`. Injeta `window.GC = { whatsapp, catalog, filters }`. Todo link de WhatsApp sai pronto no HTML (`https://wa.me/5534998298918?text=...`) com mensagem por seção (lista no briefing, seção 5.5). JSON-LD `RealEstateAgent` sem AggregateRating, FAQPage só onde há FAQ, Open Graph, `robots.txt` (preview: Disallow tudo + meta noindex), `sitemap.xml`, `llms.txt`. Selo "Prévia" no canto quando `business.preview = true`.
3. Favicon a partir da casinha do logo (`public/img/marca/quadrado.png` é o logo inteiro em fundo preto: recortar só o ícone).
4. `.github/workflows/deploy.yml`: em push e a cada 6 horas, `npm ci`, `node scripts/sync-chave7.mjs` (se falhar, segue com o último `data/imoveis.json`), `node scripts/build.mjs`, commit do `data/` se mudou, deploy no Pages.
5. Conferir no Playwright em 390x844 e 1440x900 (primeira dobra, menu aberto, galeria no meio do scroll, formulário com erro, calculadora com resultado), teclado e reduzir movimento.
6. Criar o repositório público `grande-conquista-preview` (Lucas aprovou em 24/12), ligar o Pages pelo Actions e mandar o link pro Lucas.
7. Docs curtos: `docs/PENDING-CLIENT.md` (marcadores [AGUARDANDO FORMULÁRIO] do briefing, seção 08) e como atualizar imóveis.

## Comandos

- Atualizar imóveis: `node scripts/sync-chave7.mjs`
- Gerar o site: `node scripts/build.mjs` (a fazer)
