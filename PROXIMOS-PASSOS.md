# Site da Grande Conquista · próximos passos

Retomar também por `G:\Meu Drive\02 - Profissional\Lucas Holanda\clientes\grande-conquista\RETOMAR.md` (decisões de Lucas) e `site/prompt-do-chatgpt.md` da mesma pasta (briefing completo).

## Estado em 24/12/2026 (noite, 2ª sessão): site pronto, falta publicar

Feito e conferido no Playwright (1440x900 e 390x844):
- `src/js/motion.js`: entrada do hero, galeria horizontal fixada com barra dourada e contador (desktop e celular), cortina nas fotos, parallax leve, entradas em lote, botões magnéticos, Lenis só no desktop com mouse. Respeita "reduzir movimento".
- `scripts/build.mjs`: gera `dist/` com home e 8 páginas internas (comprar, bairros, anuncie, financiamento, sobre, contato, política, área do corretor) + 404, favicon da casinha, `og.jpg`, robots (prévia bloqueia tudo), sitemap, llms.txt, JSON-LD sem AggregateRating, selo "Prévia".
- Testes: menu abre com foco no fechar e fecha no Esc; formulário mostra os 5 erros e foca o 1º; calculadora certa (350 mil − 70 mil − 15 mil = 265 mil) e leva os valores pro WhatsApp só se marcar; nenhum arquivo faltando; sem rolagem lateral no celular.
- Corrigido: foto da seção Anuncie não ficava fixa; validação roubava o foco ao sair de um campo; legenda e moldura do hero.
- `docs/PENDING-CLIENT.md` (o que o Paulo precisa confirmar) e `README.md`.
- 1º commit feito na branch `main` (sem o workflow).

## Falta
1. **Criar o repositório público `grande-conquista-preview`** e publicar a prévia. Comando pronto (barrado pela checagem automática em 24/12, precisa do ok do Lucas na hora):
   `gh repo create eusoulucasholanda/grande-conquista-preview --public --source . --remote origin --push`, depois subir `dist/` numa branch `gh-pages` e ligar o Pages nela.
2. **Robô de atualização a cada 6 horas** (`.github/workflows/deploy.yml`, pronto, fora do commit): o gh do Lucas não tem a permissão `workflow`. Lucas roda uma vez `gh auth refresh -s workflow` (abre o navegador), aí faz commit do workflow, troca o Pages pra "GitHub Actions" e apaga a branch `gh-pages`.
3. Mandar o link pro Paulo.
4. Quando o formulário do Paulo chegar: trocar os dados em `data/business.json` e os textos no `build.mjs` (lista em `docs/PENDING-CLIENT.md`).
5. Depois: Lighthouse no celular, páginas próprias de bairro (só com conteúdo validado), seção de construtoras (quando autorizar), publicação na Hostinger.

## Comandos
- Atualizar imóveis: `npm run sync`
- Gerar o site: `npm run build` (sai em `dist/`)
- Ver local: qualquer servidor estático apontando pra `dist/` (o 404 só fica com estilo no Pages, porque usa o caminho da prévia)
