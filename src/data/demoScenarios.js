export const demoScenarios = {
  pt: [
    {
      id: 'eng-daily',
      label: 'Daily Engenharia',
      notes: `Daily 10/12:
- Marcos: PR do checkout ainda travado. Precisa de revisão do time de Core.
- Redis no staging oscilando muito desde ontem à noite. Alguém viu?
- Chave do sandbox externo expirou. Bloqueando testes de integração.
- Decidido: Code freeze começa na quinta às 18h.
- Falta documentar a nova API de Webhooks. Quem assume?`,
      output: {
        executiveSummary: [
          "Code freeze confirmado para quinta-feira às 18h.",
          "Instabilidade no Redis (staging) e expiração de chave de sandbox estão bloqueando o progresso.",
          "Necessidade urgente de revisão de PR e documentação de API."
        ],
        actionItems: [
          {
            task: "Revisar PR do checkout (bloqueado)",
            owner: "Time de Core",
            deadline: "Imediato",
            priority: "Alta"
          },
          {
            task: "Investigar oscilação do Redis no staging",
            owner: "Não atribuído",
            deadline: "Hoje",
            priority: "Alta"
          },
          {
            task: "Renovar chave do sandbox externo",
            owner: "Não atribuído",
            deadline: "Sem prazo",
            priority: "Alta"
          },
          {
            task: "Documentar nova API de Webhooks",
            owner: "Não atribuído",
            deadline: "Sem prazo",
            priority: "Normal"
          }
        ],
        blindSpots: [
          {
            category: "Sem Responsável",
            detail: "Investigação do Redis e renovação da chave sandbox não possuem donos definidos."
          },
          {
            category: "Sem Prazo",
            detail: "A documentação da API de Webhooks e a renovação da chave não possuem data de entrega."
          }
        ]
      }
    },
    {
      id: 'prod-sync',
      label: 'Alinhamento Produto',
      notes: `Sync de Produto:
- Drop-off no onboarding de CSV B2B subiu 15%. Hipótese: erro de validação.
- Preview em 3 etapas aprovado pela diretoria. Vamos pro dev.
- Timeout no backend em arquivos >50MB. Precisamos checar o limite, mas sem pressa agora.
- Exportação em PDF cortando no mobile. Bug crítico.
- Alinhamento com CS sobre novas features ainda pendente.`,
      output: {
        executiveSummary: [
          "Aprovação do novo fluxo de preview em 3 etapas pela diretoria.",
          "Aumento significativo no drop-off do onboarding CSV B2B exige investigação.",
          "Correção de bug crítico no export de PDF mobile é prioridade técnica."
        ],
        actionItems: [
          {
            task: "Corrigir corte no export de PDF em dispositivos mobile",
            owner: "Desenvolvimento",
            deadline: "Imediato",
            priority: "Alta"
          },
          {
            task: "Investigar causa do drop-off no onboarding CSV B2B",
            owner: "Produto/Engenharia",
            deadline: "Esta semana",
            priority: "Alta"
          },
          {
            task: "Verificar limite de timeout para arquivos >50MB",
            owner: "Não atribuído",
            deadline: "Sem prazo",
            priority: "Normal"
          },
          {
            task: "Agendar alinhamento com time de CS",
            owner: "Não atribuído",
            deadline: "Sem prazo",
            priority: "Média"
          }
        ],
        blindSpots: [
          {
            category: "Dependência / Risco",
            detail: "O timeout em arquivos grandes pode se tornar um problema se o volume de dados B2B crescer rápido."
          },
          {
            category: "Sem Responsável",
            detail: "Alinhamento com CS e verificação de timeout estão sem dono definido."
          }
        ]
      }
    },
    {
      id: 'sales-call',
      label: 'Call Comercial',
      notes: `Enterprise Discovery - Retail Corp:
- Oportunidade de 450 seats. Potencial gigante.
- Budget do Q1 fecha dia 28. Precisamos acelerar a proposta.
- Exigem Azure AD SSO obrigatório.
- Bloqueio: Precisam de garantias de conformidade LGPD/GDPR antes de assinar.
- Faltou marcar a demo com o arquiteto de segurança deles.`,
      output: {
        executiveSummary: [
          "Oportunidade estratégica de 450 licenças com fechamento previsto para dia 28.",
          "Azure AD SSO e conformidade LGPD/GDPR são requisitos mandatórios para o fechamento.",
          "Necessidade de envolver arquiteto de segurança para demo técnica."
        ],
        actionItems: [
          {
            task: "Enviar proposta comercial finalizada",
            owner: "Vendas",
            deadline: "Dia 28",
            priority: "Alta"
          },
          {
            task: "Providenciar documentação de conformidade LGPD/GDPR",
            owner: "Jurídico/Segurança",
            deadline: "Sem prazo",
            priority: "Alta"
          },
          {
            task: "Validar integração Azure AD SSO",
            owner: "Engenharia de Vendas",
            deadline: "Sem prazo",
            priority: "Normal"
          },
          {
            task: "Agendar demo com arquiteto de segurança",
            owner: "Não atribuído",
            deadline: "Sem prazo",
            priority: "Alta"
          }
        ],
        blindSpots: [
          {
            category: "Sem Prazo",
            detail: "Documentação de conformidade e validação de SSO não possuem datas específicas, colocando o prazo do dia 28 em risco."
          },
          {
            category: "Sem Responsável",
            detail: "Ninguém foi designado para agendar a demo técnica essencial."
          }
        ]
      }
    }
  ],
  en: [
    {
      id: 'eng-daily',
      label: 'Engineering Daily',
      notes: `Daily 10/12:
- Marcos: Checkout PR still stuck. Needs Core team review.
- Redis in staging is very unstable since last night. Anyone checked?
- External sandbox key expired. Blocking integration tests.
- Decided: Code freeze starts Thursday at 6pm.
- Still need to document the new Webhooks API. Who's taking it?`,
      output: {
        executiveSummary: [
          "Code freeze confirmed for Thursday at 6pm.",
          "Staging Redis instability and expired sandbox key are currently blocking progress.",
          "Urgent need for PR review and API documentation."
        ],
        actionItems: [
          {
            task: "Review checkout PR (blocked)",
            owner: "Core Team",
            deadline: "Immediate",
            priority: "High"
          },
          {
            task: "Investigate Redis instability in staging",
            owner: "Unassigned",
            deadline: "Today",
            priority: "High"
          },
          {
            task: "Renew external sandbox key",
            owner: "Unassigned",
            deadline: "No deadline",
            priority: "High"
          },
          {
            task: "Document new Webhooks API",
            owner: "Unassigned",
            deadline: "No deadline",
            priority: "Normal"
          }
        ],
        blindSpots: [
          {
            category: "Unassigned",
            detail: "Redis investigation and sandbox key renewal have no assigned owners."
          },
          {
            category: "No Deadline",
            detail: "Webhooks API documentation and key renewal have no due dates."
          }
        ]
      }
    },
    {
      id: 'prod-sync',
      label: 'Product Sync',
      notes: `Product Sync:
- B2B CSV onboarding drop-off increased by 15%. Hypothesis: validation error.
- 3-step preview flow approved by leadership. Moving to dev.
- Backend timeout for files >50MB. Need to check the limit, but no rush for now.
- PDF export cutting off on mobile. Critical bug.
- CS alignment on new features still pending.`,
      output: {
        executiveSummary: [
          "3-step preview flow approved by leadership for development.",
          "Significant increase in CSV onboarding drop-off requires investigation.",
          "Critical mobile PDF export bug is the top technical priority."
        ],
        actionItems: [
          {
            task: "Fix mobile PDF export cutoff",
            owner: "Engineering",
            deadline: "Immediate",
            priority: "High"
          },
          {
            task: "Investigate CSV onboarding drop-off cause",
            owner: "Product/Engineering",
            deadline: "This week",
            priority: "High"
          },
          {
            task: "Verify timeout limit for >50MB files",
            owner: "Unassigned",
            deadline: "No deadline",
            priority: "Normal"
          },
          {
            task: "Schedule alignment with CS team",
            owner: "Unassigned",
            deadline: "No deadline",
            priority: "Medium"
          }
        ],
        blindSpots: [
          {
            category: "Dependency / Risk",
            detail: "Large file timeouts could become an issue if B2B data volume scales rapidly."
          },
          {
            category: "Unassigned",
            detail: "CS alignment and timeout verification have no assigned owners."
          }
        ]
      }
    },
    {
      id: 'sales-call',
      label: 'Enterprise Discovery',
      notes: `Enterprise Discovery - Retail Corp:
- 450-seat opportunity. Massive potential.
- Q1 budget closes on the 28th. Need to accelerate the proposal.
- Mandatory Azure AD SSO requirement.
- Blocker: They need compliance guarantees (GDPR) before signing.
- Missed scheduling a demo with their security architect.`,
      output: {
        executiveSummary: [
          "Strategic 450-seat opportunity with target close by the 28th.",
          "Azure AD SSO and GDPR compliance are mandatory requirements for closing.",
          "Urgent need to involve security architect for technical demo."
        ],
        actionItems: [
          {
            task: "Send finalized commercial proposal",
            owner: "Sales",
            deadline: "28th",
            priority: "High"
          },
          {
            task: "Provide GDPR compliance documentation",
            owner: "Legal/Security",
            deadline: "No deadline",
            priority: "High"
          },
          {
            task: "Validate Azure AD SSO integration",
            owner: "Sales Engineering",
            deadline: "No deadline",
            priority: "Normal"
          },
          {
            task: "Schedule demo with security architect",
            owner: "Unassigned",
            deadline: "No deadline",
            priority: "High"
          }
        ],
        blindSpots: [
          {
            category: "No Deadline",
            detail: "Compliance docs and SSO validation have no specific dates, risking the 28th deadline."
          },
          {
            category: "Unassigned",
            detail: "No one assigned to schedule the essential security demo."
          }
        ]
      }
    }
  ]
}
