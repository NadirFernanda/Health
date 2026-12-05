# Piloto comercial MedFreela — Luanda

## Âmbito

A plataforma aceita registos e plantões em todas as províncias de Angola. Luanda é apenas o foco inicial das entrevistas e da aquisição comercial. Não restringir registos ou pesquisa por localização. Medir a procura e o preenchimento por província, município e especialidade no painel `/admin/funil` antes de concentrar investimento comercial.

O produto principal do piloto é a contratação de profissionais para plantões de clínicas. O aluguer de salas continua disponível, mas a equipa comercial deve medir os dois fluxos separadamente.

## Próximos 30 dias

1. **Semana 1 — Preparar a operação.** Confirmar as contas bancárias, o processo de verificação profissional, o responsável por confirmar transferências e o responsável por disputas e reembolsos. Rever os Termos de Serviço com assessoria jurídica em Angola antes de os usar como base contratual.
2. **Semana 1–2 — Entrevistar procura.** Falar com clínicas de diferentes zonas de Luanda. Registar especialidade, horários difíceis de preencher, valor habitual por vaga, antecedência da necessidade, requisitos de credenciais e razões para repetir ou abandonar a plataforma.
3. **Semana 2–3 — Preparar oferta.** Recrutar e verificar profissionais das especialidades efetivamente pedidas. Acompanhar manualmente o primeiro plantão de cada clínica e profissional. Não prometer disponibilidade onde ainda não há profissionais verificados.
4. **Semana 3–4 — Repetição.** Contactar clínicas após o plantão, recolher problemas e pedir nova publicação. Comparar tempo até à primeira candidatura, preenchimento e repetição por zona e especialidade.

## Processo de pagamento manual

- A clínica vê **valor por profissional × número de vagas** antes de publicar. O plantão só fica aberto após confirmação da transferência integral.
- Confirmar o crédito no extrato bancário, valor e referência. Um comprovativo enviado pelo utilizador, isoladamente, não confirma pagamento.
- A equipa financeira confirma o pagamento no painel administrativo. Cada vaga aceite recebe uma parcela individual vinculada ao pagamento de origem.
- Antes de libertar uma parcela, confirmar o serviço concluído e verificar disputas. Parcelas com disputa aberta permanecem pendentes.
- Após conclusão ou cancelamento de um plantão com vagas não ocupadas, consultar `/admin/reconciliacao`. O valor não alocado exige análise e eventual devolução bancária manual; a plataforma não executa reembolsos automaticamente.
- Registar a referência externa e a decisão de cada devolução no processo financeiro da empresa. Não usar ajustes de carteira para simular uma transferência bancária.

## Indicadores e definições

| Indicador | Definição |
| --- | --- |
| Visualizações | Acessos às páginas públicas. Não representam pessoas únicas e podem incluir robôs. |
| Ativação de clínica | Primeiro plantão publicado com transferência confirmada. |
| Liquidez | Vagas preenchidas / vagas publicadas; acompanhar também o tempo até à primeira candidatura. |
| Qualidade | Profissionais verificados, disputas e cancelamentos por plantão concluído. |
| Retenção | Clínicas que publicam pelo menos um segundo plantão no período. |
| Volume confirmado | Soma dos pagamentos confirmados; não inclui anúncios aguardando transferência. |
| Receita bruta | Comissão sobre pagamentos confirmados. Não equivale a lucro. |

## Economia por transação

Para um plantão: `receita bruta = comissão de 10% × valor confirmado`. Registrar também custos de gateway ou banco, verificação, suporte, disputas, reembolsos e aquisição de clientes. A margem de contribuição é a receita bruta menos esses custos variáveis. Reavaliar preço ou taxa mínima somente com dados do piloto.

## Dependências externas

- **Pagamentos automáticos:** aguardam contrato com um prestador e credenciais de teste. Até lá, manter apenas transferência bancária confirmada manualmente.
- **Operação comercial:** entrevistas, parcerias e recrutamento dependem de pessoas e contactos reais; o painel mostra onde atuar, mas não substitui essa execução.
- **Termos e retenção de valores:** validação jurídica local antes de ampliar volume financeiro.
