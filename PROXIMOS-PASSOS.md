# Site da Grande Conquista · próximos passos

Retomar também por `G:\Meu Drive\02 - Profissional\Lucas Holanda\clientes\grande-conquista\RETOMAR.md` (decisões de Lucas) e `site/prompt-do-chatgpt.md` da mesma pasta (briefing completo).

## Blog (28/12/2026)
- Tudo em `scripts/blog.mjs`: artigo novo = um objeto em `POSTS`. Página, listagem, home, sitemap, llms.txt e imagem de compartilhamento saem sozinhos no `npm run build`.
- Peças do texto: `frase` (acende ao rolar), `hl` (grifo dourado), `dica`, `figura`, `lista`, `chamada`, `imovel` (puxa do catálogo atual; se o preferido foi vendido, entra outro) e `bairros`.
- Fotos em `public/img/blog/` (`-800.webp` e `-1600.webp`). Foto de fora só com licença livre e crédito em `FOTOS`; nunca foto solta do Google.
- Corrigido no site todo: o bloco que entrava animado pulava 22 px no fim; o CSS e o JS agora mudam de versão no endereço a cada alteração.

## Estado em 24/12/2026 (noite, 2ª sessão): site pronto, falta publicar

Feito e conferido no Playwright (1440x900 e 390x844):
- `src/js/motion.js`: entrada do hero, galeria horizontal fixada com barra dourada e contador (desktop e celular), cortina nas fotos, parallax leve, entradas em lote, botões magnéticos, Lenis só no desktop com mouse. Respeita "reduzir movimento".
- `scripts/build.mjs`: gera `dist/` com home e 8 páginas internas (comprar, bairros, anuncie, financiamento, sobre, contato, política, área do corretor) + 404, favicon da casinha, `og.jpg`, robots (prévia bloqueia tudo), sitemap, llms.txt, JSON-LD sem AggregateRating, selo "Prévia".
- Testes: menu abre com foco no fechar e fecha no Esc; formulário mostra os 5 erros e foca o 1º; calculadora certa (350 mil − 70 mil − 15 mil = 265 mil) e leva os valores pro WhatsApp só se marcar; nenhum arquivo faltando; sem rolagem lateral no celular.
- Corrigido: foto da seção Anuncie não ficava fixa; validação roubava o foco ao sair de um campo; legenda e moldura do hero.
- `docs/PENDING-CLIENT.md` (o que o Paulo precisa confirmar) e `README.md`.
- 1º commit feito na branch `main` (sem o workflow).

## Prévia NO AR (24/12/2026, 18h)
https://eusoulucasholanda.github.io/grande-conquista-preview/ · repositório público `eusoulucasholanda/grande-conquista-preview` (main = código, gh-pages = `dist/`). Conferido em 390 e 1440: sem erro no console, sem imagem quebrada, sem rolagem lateral, noindex ativo.
**Robô ligado (24/12, 18h50):** `.github/workflows/deploy.yml` roda a cada 6 horas e a cada push na `main`: copia os imóveis da Chave7, gera o site e publica (Pages em modo GitHub Actions; a branch `gh-pages` foi apagada). 1ª execução: 12 na vitrine, 2.524 no catálogo. Atualizar na hora: `gh workflow run deploy.yml -R eusoulucasholanda/grande-conquista-preview` ou só dar push na `main`. Antes de mexer no código, `git pull` (o robô faz commit dos imóveis).

24/12: galeria corrigida, o card cabe sempre inteiro na tela (só a foto encolhe; medido em 9 tamanhos, de 360x640 a 1920x1080).

## Falta
1. ~~Criar o repositório e publicar a prévia~~ feito em 24/12.
2. ~~Robô de atualização a cada 6 horas~~ ligado em 24/12.
3. Mandar o link pro Paulo.
4. Quando o formulário do Paulo chegar: trocar os dados em `data/business.json` e os textos no `build.mjs` (lista em `docs/PENDING-CLIENT.md`).
5. Depois: Lighthouse no celular, páginas próprias de bairro (só com conteúdo validado), seção de construtoras (quando autorizar), publicação na Hostinger.

## Comandos
- Atualizar imóveis: `npm run sync`
- Gerar o site: `npm run build` (sai em `dist/`)
- Ver local: qualquer servidor estático apontando pra `dist/` (o 404 só fica com estilo no Pages, porque usa o caminho da prévia)
