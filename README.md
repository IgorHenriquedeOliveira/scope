# Scope

**Local-first meeting execution compiler.** Turn raw meeting notes or `.vtt`/`.srt`/`.txt` transcripts into cost telemetry, an inline-editable action plan, blind spot audits, calendar `.ics` exports, and serverless `#s=` shareable links.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React 18](https://img.shields.io/badge/React-18-131518.svg)
![Vite](https://img.shields.io/badge/Vite-4-131518.svg)
![Local--First](https://img.shields.io/badge/Architecture-Local--First-10B981.svg)

---

[English](#english) | [Português](#português)

---

## English

### Why Scope

Most meeting tools stop at static text summaries. **Scope** audits whether a meeting actually produced execution: it exposes operational cost, flags missing owners and deadlines, lets you edit and assign tasks inline, filters follow-ups per person, and exports straight into your team's workflow without a backend, account, or database.

### Core Capabilities

- **Cost & Execution Telemetry:** Live calculation of operational cost (`participants × duration × hourly rate`, plus per-minute burn rate), task completion progress (`0%` to `100%`), and an executive traction verdict (`Low Traction`, `Partial Traction`, `High Execution`).
- **Transcript Ingestion (`.vtt`, `.srt`, `.txt`):** Drag-and-drop or file picker powered by a deterministic JavaScript parser that strips Meet/Teams/Zoom timestamps, cue numbers, and markup tags while automatically detecting unique speakers to populate participant count.
- **Interactive Action Plan:** Inline editing for deliverables, owners, deadlines (with quick presets), and priorities; owner filter chips with targeted one-click checklist copy; manual row addition/removal.
- **Blind Spot Sync:** Surfaces unassigned tasks, missing deadlines, and dependencies, automatically reflecting when gaps are resolved inline in the action plan.
- **Workflow Exports:**
  - **Calendar (`.ics`):** RFC 5545 compliant `.ics` download for all pending tasks (Google Calendar / Outlook ready).
  - **Markdown & Email:** Clean structured Markdown for Notion/GitHub Issues/Obsidian, plus plain-text executive email formatting.
  - **Snapshot Mode:** Collapses the editor into a clean presentation/screenshot layout.
- **Serverless URL Sharing (`#s=`):** Compresses the entire interactive minutes state into the URL hash via `lz-string` (with automatic transcript omission guard to stay within messenger URL limits).
- **Local History & BYOK:** Stores recent minutes in `localStorage` (`scope_history_v1`) and supports both instant offline demo scenarios (`PT` / `EN`) and custom processing directly from browser to Google Gemini (`gemini-2.5-flash`) with `AbortController` timeout/cancellation and key validation.

### Architecture

```text
Browser (React + Vite + Tailwind)
  ├── Deterministic .vtt/.srt/.txt Parser (client-side)
  ├── Telemetry & RFC 5545 .ics Generator (client-side)
  ├── LZ-String #s= URL State & localStorage History (zero backend)
  └── Optional BYOK ──HTTPS POST──> Google Gemini 2.5 Flash REST API
```

### Local Development & Tests

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run unit tests (Vitest)
npm test

# Build for production
npm run build
```

### API Key (Optional)

Scope runs out of the box with 3 built-in offline scenarios in both Portuguese and English. To process your own notes:
1. Generate a free API key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Open **API Settings** in the top bar, test your key with **Test Key**, and save it locally (`localStorage` key `scope_api_key`).
3. Press `Ctrl + Enter` (`Cmd + Enter` on macOS) to compile.

---

## Português

### Por que o Scope existe

A maioria das ferramentas de ata para em um bloco estático de texto. O **Scope** audita se a reunião gerou execução real: expõe o custo operacional da call, sinaliza tarefas sem responsável ou sem prazo, permite editar e filtrar cobranças por pessoa, exporta eventos `.ics` para a agenda e gera links compartilháveis sem servidor, cadastro ou banco de dados.

### Funcionalidades Principais

- **Telemetria Financeira e de Execução:** Cálculo em tempo real do custo da reunião (`participantes × duração × valor/hora` + custo por minuto), progresso de execução (`0%` a `100%`) e veredito automático (`Baixa Tração`, `Tração Parcial`, `Alta Execução`).
- **Importação de Transcrições (`.vtt`, `.srt`, `.txt`):** Drag & Drop ou seletor de arquivo com parser determinístico que remove timestamps, números de legenda e tags do Meet, Teams e Zoom, detectando falantes únicos para preencher **Participantes** automaticamente.
- **Plano de Ação Interativo:** Edição inline de entregável, responsável, prazo (com atalhos rápidos) e prioridade; filtro por responsável com cópia direcionada; adição e remoção manual de itens.
- **Sincronia com Pontos Cegos:** Lista riscos e pendências sem dono/prazo e sinaliza em tempo real quando um item é resolvido diretamente na tabela.
- **Exportação para Fluxo de Trabalho:**
  - **Agenda (`.ics`):** Download padrão RFC 5545 contendo todas as tarefas pendentes para Google Calendar e Outlook.
  - **Markdown & E-mail:** Relatório completo em Markdown (Notion, GitHub, Obsidian) e corpo limpo para e-mail.
  - **Modo Apresentação (`Snapshot`):** Recolhe o editor para leitura executiva e prints limpos.
- **Compartilhamento Sem Servidor (`#s=`):** Comprime o estado interativo da ata na própria hash da URL via `lz-string` (com limite seguro de tamanho para mensageiros).
- **Histórico Local & BYOK:** Salva atas recentes no `localStorage` (`scope_history_v1`), funciona sem API Key nos cenários offline (`PT` / `EN`) e suporta notas reais via chave gratuita do Google Gemini (`gemini-2.5-flash`) com validação de chave, timeout e cancelamento (`AbortController`).

### Desenvolvimento Local e Testes

```bash
# Instalar dependências
npm install

# Rodar servidor de desenvolvimento
npm run dev

# Rodar testes unitários (Vitest)
npm test

# Gerar build de produção
npm run build
```

### Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE) para mais detalhes.
