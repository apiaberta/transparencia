---
name: cruzar-fundos-e-contratos
description: Cruza contratos públicos de um NIF com fundos europeus reais (PT2020, REACT-EU, MAR 2020, PT2030, PRR). Usa quando alguém perguntar por apoios, PRR, PT2030 ou fundos europeus de uma entidade ou empresa.
---

# Cruzar fundos e contratos

1. Obtém os contratos do NIF com `ficha_entidade` ou na página do portal.
2. Chama `fundos_europeus` com o mesmo NIF. Sem NIF, a ferramenta devolve os totais nacionais de projetos, beneficiários e empresas.
3. Para procurar por nome, fonte, programa ou concelho, chama `pesquisar_fundos`.
4. Se a ferramenta devolver `indisponivel`, diz que a API `/v1/fundos-eu` não respondeu. Se devolver `sem_registo`, o NIF não está nas listas identificadas.
5. Não inventes montantes, projetos nem beneficiários. Os totais nacionais de montante, os rankings por valor e os totais por região ainda não existem na API.
6. Cita a fonte oficial devolvida e separa contratos públicos de apoios.
7. Um cruzamento é um sinal a verificar, nunca uma acusação.
8. Não copies contratos nem fundos para outra base. Uma submissão guarda só NIFs, o identificador do contrato e o URL oficial.
9. Para submeter, a pessoa gera um token em `/conta` e a IA chama `submeter_analise` ou `submeter_ligacao`.
