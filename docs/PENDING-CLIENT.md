# O que falta o Paulo confirmar

Nada disto aparece no site público: onde falta dado, o site usa texto neutro, esconde o bloco ou manda pro WhatsApp.
Quando o formulário chegar, trocar em `data/business.json` (dados da empresa) ou em `scripts/build.mjs` (textos) e rodar `npm run build`.

## Empresa e Google
- [ ] Horário por dia da semana, sábado, domingo e feriados (hoje o site diz "Consulte nossos horários pelo WhatsApp"; campo `horario` em `business.json`)
- [ ] Endereço com complemento e CEP confirmados (o contrato social ainda diz Av. Floriano Peixoto, 615, Centro)
- [ ] Telefones e WhatsApp confirmados
- [ ] História e origem da imobiliária (página Sobre)
- [ ] Diferenciais reais (hoje: atendimento próximo, clareza, orientação, presença local; provisórios)
- [ ] Perguntas frequentes dos clientes (hoje são 7 genéricas)
- [ ] Número de avaliações atualizado antes de publicar no domínio (hoje 22, consulta de 24/12/2026)

## Site
- [ ] Equipe: nomes, funções, CRECI, fotos autorizadas
- [ ] Os 6 bairros prioritários (hoje: Jardim Holanda, Santa Mônica, São Jorge, Alto Umuarama, Jardim Europa, Gávea, tirados do catálogo; campo `bairros` em `business.json`)
- [ ] Imóveis para fixar na vitrine (códigos em `data/vitrine.json`: `{ "codigos": ["C7-7658"] }`)
- [ ] Construtoras autorizadas e logos (seção escondida até autorizar: MRV, Vitta, Opção, Realiza, Vivamus, WCC)
- [ ] Como ajuda no financiamento, FGTS e Minha Casa, Minha Vida; bancos
- [ ] Processo de venda para proprietários (avaliação, exclusividade, divulgação)
- [ ] Confirmar que locação continua fora
- [ ] Regras do Indicou, Ganhou (quem participa, recompensa, quando paga). Se o programa não estiver ativo, tirar a seção
- [ ] Autorização para os 3 depoimentos do Google (Adriana, Wilkelaine, Giovana)
- [ ] Fotos melhores do escritório e da fachada (as atuais são de celular)

## Privacidade
- [ ] Canal para pedidos sobre dados (hoje: WhatsApp)
- [ ] Se vai usar Google Analytics ou Pixel da Meta (aí entra o aviso de cookies)
- [ ] Quem revisa e aprova a Política de Privacidade

## Domínio (antes de sair da prévia)
- [ ] Como o domínio grandeconquista.com está ligado à Chave7 hoje
- [ ] Subdomínio do catálogo (ex.: imoveis.grandeconquista.com) com a Chave7
- [ ] Backup do site atual, mapa de URLs antigas e redirecionamentos 301
- [ ] Trocar `preview` para `false` em `business.json` (tira o noindex e o selo "Prévia")

## Blog (3 primeiros artigos, 28/12/2026)
- [ ] Ler e aprovar os 3 artigos
- [ ] Duas frases sobre cada um dos 6 bairros, para enriquecer o artigo de bairros
- [ ] Como a imobiliária ajuda no financiamento e como conduz a venda (hoje os textos só trazem o que é geral do mercado)
- [ ] Escolher os próximos temas
