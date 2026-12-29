---
name: auditar-contrato
description: Audita um contrato público português com a ficha oficial do BASE e os dados do portal Transparência. Usa quando alguém pedir para verificar um contrato, um ID BASE ou um sinal de risco.
---

# Auditar um contrato

1. Pede o ID BASE ou o link `https://transparencia.apiaberta.pt/contrato/<id>`.
2. Lê a ficha oficial em `https://www.base.gov.pt/Base4/pt/detalhe/?type=contratos&id=<id>`.
3. Compara objeto, entidade, fornecedor, valor, data e procedimento com a fonte.
4. Se o MCP de Transparência estiver ligado, chama `contratos` e `sinais_de_risco`.
5. Responde só com factos, links e o que não conseguiste confirmar.
6. Não uses palavras de acusação. Um sinal de risco não é uma conclusão.
7. Para submeter a análise, a pessoa gera um token em `/conta` e a IA chama `submeter_analise` com `token`, `contrato_id`, `relatorio` e `fonte_oficial` do BASE.
