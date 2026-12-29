# Transparência

Observatório e auditoria de contratos públicos portugueses. O site cruza entidades, fornecedores e procedimentos com fontes oficiais. Um sinal de risco descreve um facto a verificar. Não é uma acusação.

## O que já faz

- Observatório com KPIs, filtros de ano, distrito e procedimento, evolução, rankings e sinais da janela recente
- Fundos europeus em destaque: totais por fonte, pesquisa por empresa ou NIF, lista e ficha de projeto
- Pesquisa por nome de entidade, empresa ou NIF
- Ficha de entidade adjudicante e ficha de empresa, com cruzamento de contratos, concentração e fundos europeus reais
- Ficha de contrato, com link para o BASE
- Auditoria: missões geradas a partir de sinais reais, com texto pronto a copiar para uma IA
- Contas com email confirmado e passkey, submissões, votos, correções, reputação e moderação
- Página Para IAs, `/llms.txt`, skills em `/skills` e servidor MCP em `/mcp`
- Página de metodologia e página de dados abertos

## Dados

A fonte é a [API Aberta](https://api.apiaberta.pt), que sincroniza o BASE todos os dias às 03:00, hora de Lisboa.

Endpoints usados:

- `GET /v1/base/meta`
- `GET /v1/base/contracts`
- `GET /v1/base/contracts/search`
- `GET /v1/base/contracts/lookup/:id`
- `GET /v1/base/aggregations/overview`
- `GET /v1/base/aggregations/timeline?granularity=month|day`
- `GET /v1/base/aggregations/rankings?by=entity|supplier&limit=`
- `GET /v1/base/aggregations/districts` (`level=municipality` quando há distrito)
- `GET /v1/fundos-eu/stats`
- `GET /v1/fundos-eu/fontes`
- `GET /v1/fundos-eu/beneficiarios?nif=&nome=&fonte=&periodo=&tipo=`
- `GET /v1/fundos-eu/beneficiarios/:nif`
- `GET /v1/fundos-eu/projetos?nif=&fonte=&programa=&concelho=`
- `GET /v1/fundos-eu/projetos/:id`
- `GET /v1/fundos-eu/agregados/resumo`
- `GET /v1/fundos-eu/agregados/ranking?por=beneficiario&tipo=&limit=`
- `GET /v1/fundos-eu/agregados/regioes?nivel=nuts2|concelho`
- `GET /v1/fundos-eu/agregados/programas`
- `GET /v1/fundos-eu/agregados/serie?granularidade=ano`

O Observatório usa estes agregados para o universo completo: valor, entidades, fornecedores, série, rankings e distritos. Se o endpoint falhar ou ainda não tiver dados, a página recua para a janela recente e diz essa cobertura. As fichas de NIF pedem os contratos desse NIF e os fundos europeus desse NIF.

A página de fundos europeus usa os agregados pré-calculados: montantes aprovado, fundo UE e pago, ranking, regiões, programas e série. A ficha de um NIF lê os totais em `GET /v1/fundos-eu/beneficiarios?nif=`. A ficha completa `GET /v1/fundos-eu/beneficiarios/:nif` falha nos maiores beneficiários, por isso o portal não depende dela para mostrar os montantes. A cache no servidor é curta. Os contratos e os fundos não são copiados para a base desta aplicação.

A base MongoDB desta aplicação guarda só contas, sessões, passkeys, submissões, votos, correções, reputação, tokens MCP e referências (NIF e identificador de contrato). Os contratos públicos e os fundos europeus não são copiados para essa base. Sem `MONGODB_URI`, o site continua só de leitura.

Documentação: [https://app.apiaberta.pt/docs](https://app.apiaberta.pt/docs)

## Como correr

Precisas de Node.js 22 ou mais recente.

```bash
cp .env.example .env
npm install
npm run build
npm start
```

O servidor fica em `http://localhost:3021`, ou na porta definida em `PORT`.

`GET /healthz` responde `{"ok":true}` sem consultar a API. A página inicial devolve o HTML de imediato; os indicadores carregam a seguir.

Variáveis:

- `API_BASE_URL` — URL da API. Por omissão, `https://api.apiaberta.pt`
- `PORT` — porta do processo Node. Por omissão, `3021`
- `MONGODB_URI` — ligação à base própria desta aplicação. Sem esta variável, contas e submissões ficam desligadas
- `MONGODB_DB` — nome da base. Por omissão, `apiaberta-transparencia`
- `WEBAUTHN_RP_ID` — domínio das passkeys. Em produção, `transparencia.apiaberta.pt`
- `WEBAUTHN_ORIGIN` — origem esperada. Em produção, `https://transparencia.apiaberta.pt`
- `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `MAILGUN_REGION`, `MAILGUN_FROM` — envio do código de confirmação pelo Mailgun. Se `MAILGUN_API_KEY` existir, este provider é escolhido automaticamente. `MAILGUN_REGION=eu` usa `https://api.eu.mailgun.net`; `us` usa `https://api.mailgun.net`. Por omissão a região é `eu` e o domínio é `apiaberta.pt`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — alternativa SMTP. Sem Mailgun e sem `SMTP_HOST`, o código é escrito no log

Em desenvolvimento:

```bash
npm run dev
```

Testes e lint:

```bash
npm test
npm run lint
```

## Produção com PM2

O processo previsto chama-se `apiaberta-transparencia` e corre atrás de nginx, sem Docker.

```bash
npm ci
npm run build
pm2 start ecosystem.config.cjs
```

O nginx deve encaminhar o subdomínio para a porta do processo.

Variáveis novas a definir no servidor antes de ligar a comunidade: `MONGODB_URI`, `MONGODB_DB`, `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN`. Para o email de confirmação: `MAILGUN_API_KEY`, `MAILGUN_DOMAIN=apiaberta.pt`, `MAILGUN_REGION=eu`, `MAILGUN_FROM=Transparência <nao-responder@apiaberta.pt>`. O SMTP continua disponível com `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.

## Contribuir

1. Abre um issue a descrever o problema ou a melhoria.
2. Cria um ramo a partir de `main`.
3. Mantém o código em JavaScript, com módulos ES e indentação de 4 espaços.
4. Não inventes números: cada valor mostrado tem de vir da API.
5. Não copies contratos nem fundos para a base desta aplicação.
6. Nos indicadores, usa linguagem neutra e aponta sempre a fonte oficial.
7. Corre `npm test`, `npm run lint` e `npm run build` antes do pull request.

## Licença

MIT. Ver [LICENSE](LICENSE).
