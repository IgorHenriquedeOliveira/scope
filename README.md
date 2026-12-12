# Scope

**Meeting Execution Compiler & Financial Telemetry.**
A 100% client-side, local-first web workspace that compiles raw meeting notes and transcripts into cost telemetry, accountable action plans, blind-spot diagnostics, and zero-server shareable links.

[![Deploy to GitHub Pages](https://github.com/IgorHenriquedeOliveira/scope/actions/workflows/deploy.yml/badge.svg)](https://github.com/IgorHenriquedeOliveira/scope/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](./LICENSE)
![Local-First](https://img.shields.io/badge/Architecture-Local--First-111827.svg)
![Zero Backend](https://img.shields.io/badge/Backend-Zero%20Server-111827.svg)
![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Vite%20%7C%20Tailwind-262930.svg)

[Live Demo (Zero Login)](https://igorhenriquedeoliveira.github.io/scope/) · [Architecture](#architecture) · [Quick Start](#quick-start) · [Versao em Portugues](#versao-em-portugues)

![Scope Workflow Demo](docs/demo.gif)

<details>
<summary>Static Interface Snapshot (1280x800 Dark Mode)</summary>

![Scope Interface Preview](docs/preview.png)

</details>

---

## Why Scope Is Not Another AI Wrapper

Most meeting tools wrap a prompt box around a chat model and output static paragraphs that nobody tracks after the call ends. Scope separates deterministic operational metrics from language extraction and turns every call into an editable execution table.

| Dimension | Generic Chat Wrapper | Scope |
| :--- | :--- | :--- |
| **Accountability** | Static bullet points in prose | Inline-editable table (deliverable, owner, deadline, priority, owner filter) |
| **Meeting Cost** | Invisible | Real-time burn (`Participants x Duration x Rate` + cost/min) |
| **Execution Health** | None | Live execution score (`%`) + verdict calibrated to call size |
| **Blind-Spot Detection** | Rarely flagged explicitly | Dedicated risk scanner for unassigned tasks, missing deadlines, and blockers |
| **Transcript Cleanup** | Manual copy/paste cleanup | Deterministic `.vtt`, `.srt`, and `.txt` parser (Meet, Teams, Zoom) |
| **Follow-up Handoff** | Lock-in SaaS database or login | Stateless compressed URL (`#s=`), RFC 5545 `.ics` calendar export, and Markdown |
| **Data Residency** | Third-party cloud storage | 100% browser memory and `localStorage`; zero backend |

---

## Core Capabilities

- **Zero-Key Offline & Local Heuristic Engine:** Open the workspace with three built-in scenarios (*Engineering Daily*, *Product Sync*, *Sales Call*) or paste any raw meeting notes to compile owners, deadlines, blockers, and blind spots locally with zero API key required.
- **Deterministic Financial Telemetry:** Live calculation of meeting cost, burn rate per minute, execution completion score (`0%` to `100%`), and executive traction verdict.
- **Inline Execution Desk:** Edit any deliverable, owner, deadline (with quick presets), or priority inline, filter by owner, add or remove rows, and watch efficiency metrics recalculate live.
- **Blind Spots & Risk Scanner:** Highlights deliverables without an assigned owner, tasks without a deadline, and critical blockers before the team leaves the call.
- **Multi-Format Export:** One-click RFC 5545 `.ics` calendar file for pending tasks, structured Markdown for Notion/GitHub/Obsidian, email executive summary, checklist, alerts, and Snapshot Mode (`Esc` to exit) for screen capture.
- **Stateless URL Sharing (`#s=`):** Compresses the entire compiled meeting state (notes, parameters, deliverables, completion state, and risks) into the URL hash using `lz-string` — nothing is sent to a server.
- **Transcript File Import:** Drag & drop or upload `.vtt`, `.srt`, and `.txt` exports from Microsoft Teams, Google Meet, or Zoom to strip timestamps and subtitle indices locally.
- **Bring Your Own Key (BYOK):** Optionally store your own free Google AI Studio key (`gemini-2.5-flash`) in `localStorage` with a built-in connection test before saving.

---

## Architecture

Scope executes completely in the user's browser. When an API key is configured, requests go directly from the client browser to the Gemini REST endpoint without touching an intermediary server.

```mermaid
flowchart LR
    A["Raw Notes or Transcript (.txt / .vtt / .srt)"] --> B["Deterministic Transcript Parser"]
    B --> C{"Processing Mode"}
    C -- "No Key" --> D["Offline Demos & Local Heuristic Parser"]
    C -- "BYOK" --> E["Browser -> Gemini 2.5 Flash REST"]
    D --> F["Editable Execution State"]
    E --> F
    P["Participants / Duration / Rate"] --> G["Financial Telemetry & Score"]
    F --> G
    F --> H["Export: .ics / Markdown / Clipboard"]
    F --> I["LZ-Compressed URL Hash (#s=)"]
```

---

## Quick Start

```bash
git clone https://github.com/IgorHenriquedeOliveira/scope.git
cd scope
npm install
npm run dev
```

Build and run unit tests:

```bash
npm test
npm run build
```

### Using Live Notes (Optional BYOK)

1. Generate a free API key in [Google AI Studio](https://aistudio.google.com/).
2. Open **Settings** in the top-right bar of Scope.
3. Paste your key, click **Test Key**, and save (persisted only in your browser's `localStorage`).
4. Paste your notes or drop a `.vtt` / `.srt` transcript and press `Ctrl+Enter` (`Cmd+Enter` on macOS).

---

## Tech Stack

- **UI & Build:** React 18, Vite, Tailwind CSS, Lucide React
- **State Compression:** `lz-string` (stateless `#s=` hash serialization)
- **Typography:** Inter & JetBrains Mono
- **Testing:** Vitest (parser, `.ics` export, URL round-trip, and formatting tests)
- **Hosting:** Static bundle deployed via GitHub Actions to GitHub Pages

---

## Versao em Portugues

O **Scope** e um compilador de execucao e telemetria de reunioes **100% Local-First** (sem backend, sem login e sem envio de dados para servidores proprios).

- **Teste imediato sem API Key:** Explore os cenarios reais (*Daily Engenharia*, *Alinhamento Produto*, *Call Comercial*) em PT ou EN direto no navegador: [igorhenriquedeoliveira.github.io/scope](https://igorhenriquedeoliveira.github.io/scope/)
- **Raio-X financeiro e tracao:** Calcula custo estimado (`Participantes x Duracao x Valor/hora`), taxa de queima por minuto, score de execucao e veredito automatico.
- **Mesa de execucao editavel:** Edite tarefas, responsaveis, prazos e prioridades inline, filtre por dono e exporte em `.ics` (calendario), Markdown ou link sem servidor (`#s=`).
- **Sua propria chave (BYOK):** Conecte sua chave gratuita do Google AI Studio (`gemini-2.5-flash`) salva apenas no `localStorage` do seu navegador para compilar notas reais ou transcricoes `.vtt` / `.srt` / `.txt`.

---

## License

Released under the [MIT License](./LICENSE).
