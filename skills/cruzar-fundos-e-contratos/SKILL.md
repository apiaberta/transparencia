---
name: cruzar-fundos-e-contratos
description: Tenta cruzar contratos públicos de um NIF com fundos europeus. Usa quando alguém perguntar por apoios, PRR, PT2030 ou fundos europeus de uma entidade ou empresa.
---

# Cruzar fundos e contratos

1. Obtém os contratos do NIF com `ficha_entidade` ou na página do portal.
2. Chama `fundos_europeus` com o mesmo NIF.
3. Se a ferramenta devolver `indisponivel`, diz que a API `/v1/fundos-eu` ainda não responde.
4. Não inventes montantes, projetos nem beneficiários.
5. Quando a API existir, cita a fonte devolvida e separa contratos públicos de apoios.
6. Não copies contratos nem fundos para outra base. Uma submissão guarda só NIFs, o identificador do contrato e o URL oficial.
