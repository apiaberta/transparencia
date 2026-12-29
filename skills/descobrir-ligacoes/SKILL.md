---
name: descobrir-ligacoes
description: Cruza um NIF com as entidades e os fornecedores dos contratos públicos. Usa quando alguém pedir ligações, concentração ou quem contrata com quem.
---

# Descobrir ligações

1. Confirma o NIF com 9 dígitos.
2. Se o MCP estiver ligado, chama `ligacoes` e `ficha_entidade`.
3. Mostra fornecedores e entidades com valor, número de contratos e link da ficha.
4. Diz sempre a cobertura: a API devolve contratos por páginas, não um total agregado oficial de valor.
5. Não inventes relações que não estejam nos contratos devolvidos.
6. Para registar uma ligação, chama `submeter_ligacao` com token pessoal, os dois NIFs, a descrição neutra e o URL oficial do BASE.
