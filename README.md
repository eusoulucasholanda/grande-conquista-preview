# Site da Grande Conquista Negócios Imobiliários

Site institucional estático (HTML, CSS, JS, GSAP) da imobiliária em Uberlândia. O catálogo continua na Chave7: o Paulo cadastra lá e o site copia sozinho.

## Como funciona
- `data/business.json`: todos os dados da empresa num lugar só (endereço, CRECI, WhatsApp, avaliações, bairros, `preview`).
- `scripts/sync-chave7.mjs` (`npm run sync`): lê o site da Chave7, monta a vitrine de 12 (destaques do painel primeiro, depois códigos de `data/vitrine.json`, depois mistura de tipos e bairros), uma seleção de 36 e as contagens por bairro. Grava `data/imoveis.json` e as fotos em WebP.
- `scripts/build.mjs` (`npm run build`): gera `dist/` com todas as páginas, favicon, imagem de compartilhamento, `robots.txt`, `sitemap.xml` e `llms.txt`. Caminhos relativos: funciona na prévia e no domínio.
- `.github/workflows/deploy.yml`: a cada push e a cada 6 horas roda o sync, o build e publica no GitHub Pages.

## Prévia
https://eusoulucasholanda.github.io/grande-conquista-preview/ (noindex, selo "Prévia").

## Publicar no domínio (Hostinger)
1. Trocar `preview` para `false` em `data/business.json` e rodar `npm run build`.
2. Subir o conteúdo de `dist/` para `public_html`. Antes: backup do site atual e plano de redirecionamentos (ver `docs/PENDING-CLIENT.md`, seção Domínio).

## Pendências do cliente
`docs/PENDING-CLIENT.md`.
