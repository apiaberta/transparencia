# Transparência

Portal aberto para ver, com fontes oficiais, para onde vai o dinheiro público em Portugal. Esta é a fase 1: um protótipo só de leitura, centrado nos contratos públicos do Portal BASE.

O site mostra quem gasta, quem recebe, quanto e por que procedimento. Os indicadores de risco descrevem factos e ligam à ficha oficial. Não são acusações.

## O que já faz

- Pesquisa por nome de entidade, empresa ou NIF
- Ficha de entidade adjudicante
- Ficha de empresa adjudicatária
- Ficha de contrato, com link para o BASE e uma missão pronta a copiar para auditar com IA
- Página de metodologia, com a regra e os limites de cada indicador
- Página de dados abertos, com ligação à documentação da API

A submissão de resultados de auditoria fica para uma fase seguinte.

## Dados

A fonte é a [API Aberta](https://api.apiaberta.pt), que sincroniza o BASE todos os dias às 03:00, hora de Lisboa.

Endpoints usados:

- `GET /v1/base/meta`
- `GET /v1/base/contracts`
- `GET /v1/base/contracts/search`
- `GET /v1/base/contracts/lookup/:id`

Não há endpoints de agregação. Os totais nacionais de 2026 usam os filtros de ano e de tipo. Os rankings da página inicial usam uma amostra dos contratos mais recentes, com o período indicado no ecrã. As fichas de NIF pedem os contratos desse NIF. Nada é escrito numa base de dados.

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
