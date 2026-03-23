# Revisão da aba Orçamentos e sugestões de melhoria

## Resumo executivo
A aba **Orçamentos** está funcional e cobre um fluxo importante (cadastro de cliente, composição de itens, cálculo, histórico e PDF), mas o componente está grande e acumula muitas responsabilidades. A principal oportunidade é melhorar **confiabilidade do dado**, **usabilidade operacional** e **manutenibilidade do código**.

## Pontos positivos atuais
- Fluxo completo no mesmo lugar (criar, editar, listar, exportar PDF).
- Cálculo financeiro transparente (material, empresa, marceneiro, vendedor, desconto).
- Organização por ambientes com subtotal visual.
- Integração de melhoria de descrição com IA.

## Achados e melhorias sugeridas

### 1) Estrutura e manutenibilidade do componente
**Achado**
- `Orcamentos.tsx` concentra estado, regras de negócio, renderização e ações de histórico/material no mesmo arquivo.

**Sugestão**
- Dividir em subcomponentes:
  - `OrcamentoClienteForm`
  - `OrcamentoItensForm`
  - `OrcamentoResumoFinanceiro`
  - `OrcamentoHistoricoTable`
  - `MateriaisManager`
- Extrair regras para hooks/utilitários (`useOrcamentoCalculations`, `buildVersaoOrcamento`, `nextOrcamentoNumber`).

**Impacto esperado**
- Código mais fácil de testar e evoluir.

---

### 2) Risco de inconsistência por usar índice de material no select
**Achado**
- O item selecionado usa `materialIdx` baseado no índice do array, não no `id` do material.
- Se a ordem dos materiais mudar, o índice pode apontar para item diferente.

**Sugestão**
- Trocar `materialIdx` por `materialId`.
- No `addItem`, buscar por `materiais.find(m => m.id === materialId)`.

**Impacto esperado**
- Reduz bugs silenciosos ao editar/remover/reordenar materiais.

---

### 3) Versionamento de orçamento sem metadados de auditoria
**Achado**
- Ao salvar edição, a versão é adicionada, mas sem metadados úteis de rastreio (motivo da revisão, usuário, diff resumido).

**Sugestão**
- Adicionar no modelo da versão:
  - `motivoRevisao` (texto curto)
  - `revisao` incremental
  - `updatedAt` ISO
- Exibir “Última revisão” no histórico.

**Impacto esperado**
- Melhor governança e histórico comercial.

---

### 4) Campos de cliente parcialmente desacoplados do cadastro
**Achado**
- O select de cliente preenche nome/telefone/email, mas o orçamento mantém cópia parcial e vários campos estruturais vazios.

**Sugestão**
- Definir estratégia explícita:
  1) **Snapshot completo** do cliente na versão (recomendado para histórico fiel), ou
  2) referência por `clienteId` + snapshot mínimo.
- Mostrar aviso visual quando orçamento não estiver ligado a cliente cadastrado.

**Impacto esperado**
- Menos ambiguidades entre cadastro de cliente e dados do orçamento.

---

### 5) Experiência de uso no histórico
**Achado**
- Há filtro por status, mas falta busca por número/nome do cliente e ordenação.

**Sugestão**
- Incluir:
  - campo de busca (nº orçamento / cliente),
  - ordenação por data e valor,
  - paginação simples para listas maiores.

**Impacto esperado**
- Ganho de produtividade no dia a dia comercial.

---

### 6) Validações de formulário e mensagens
**Achado**
- Existem validações básicas, porém sem padronização de mensagens nem feedback por campo.

**Sugestão**
- Introduzir validação com schema (`zod`) para:
  - cliente,
  - item,
  - percentuais,
  - forma de pagamento.
- Exibir erros próximos aos campos e prevenir salvamento com estado inválido.

**Impacto esperado**
- Menos erros de entrada e retrabalho.

---

### 7) Cálculos financeiros precisam de testes
**Achado**
- Cálculos estão no componente e sem teste automatizado dedicado.

**Sugestão**
- Extrair fórmula para função pura e criar testes unitários cobrindo:
  - sem desconto,
  - com desconto,
  - extremos de percentual,
  - arredondamento.

**Impacto esperado**
- Segurança para evoluir regras comerciais sem regressão.

---

### 8) Fluxo de IA (melhoria de descrição)
**Achado**
- A ação está boa, mas pode melhorar observabilidade e custo.

**Sugestão**
- Adicionar:
  - limite de caracteres,
  - debounce/retry básico,
  - fallback de template local quando função estiver indisponível.

**Impacto esperado**
- UX mais robusta e previsível.

## Priorização recomendada

### Fase 1 (rápida)
1. Trocar índice de material por `id`.
2. Adicionar busca no histórico.
3. Extrair cálculos para função utilitária + testes unitários.

### Fase 2
1. Refatorar aba em subcomponentes/hook.
2. Melhorar versionamento com metadados de revisão.
3. Validar formulário com schema.

### Fase 3
1. Aprimorar integração IA (limites, fallback e telemetria).
2. Evoluir UX de histórico (ordenação/paginação).

---

Se quiser, no próximo passo eu implemento a **Fase 1** direto no código com mudanças pequenas e de baixo risco.
