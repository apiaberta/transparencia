# Transparência

Observatório e auditoria de contratos públicos portugueses. O site cruza entidades, fornecedores e procedimentos com fontes oficiais. Um sinal de risco descreve um facto a verificar. Não é uma acusação.

## O que já faz

- Observatório com KPIs, filtros de ano, distrito e procedimento, evolução, rankings e sinais da janela recente
- Pesquisa por nome de entidade, empresa ou NIF
- Ficha de entidade adjudicante e ficha de empresa, com cruzamento de contratos, concentração e fundos europeus
- Ficha de contrato, com link para o BASE
- Auditoria: missões geradas a partir de sinais reais, com texto pronto a copiar para uma IA
- Página Para IAs, `/llms.txt`, skills em `/skills` e servidor MCP só de leitura em `/mcp`
- Página de metodologia e página de dados abertos

A submissão de análises, contas e votos fica para a fase seguinte.

## Dados

A fonte é a [API Aberta](https://api.apiaberta.pt), que sincroniza o BASE todos os dias às 03:00, hora de Lisboa.

Endpoints usados:

- `GET /v1/base/meta`
- `GET /v1/base/contracts`
- `GET /v1/base/contracts/search`
- `GET /v1/base/contracts/lookup/:id`

Não há endpoints de agregação de valor, rankings ou séries mensais do universo completo. Os totais nacionais usam os filtros de ano, distrito e tipo. Os valores, rankings e a evolução mensal da página inicial usam uma amostra dos contratos mais recentes, com o período indicado no ecrã. As fichas de NIF pedem os contratos desse NIF. O bloco de fundos europeus mostra «Em breve» enquanto `/v1/fundos-eu` não responder. Nada é escrito numa base de dados. Os contratos não são copiados para esta aplicação.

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

## Contribuir

1. Abre um issue a descrever o problema ou a melhoria.
2. Cria um ramo a partir de `main`.
3. Mantém o código em JavaScript, com módulos ES e indentação de 4 espaços.
4. Não inventes números: cada valor mostrado tem de vir da API.
5. Nos indicadores, usa linguagem neutra e aponta sempre a fonte oficial.
6. Corre `npm test`, `npm run lint` e `npm run build` antes do pull request.

## Licença

MIT. Ver [LICENSE](LICENSE).
