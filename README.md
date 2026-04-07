# Prism Intelligence Platform

**Domain**: [arcaneprism.com](https://arcaneprism.com)  
**Lovable Project**: [View in Lovable](https://lovable.dev/projects/9c2f3620-5009-4c60-8fd8-ba299b52d48b)

---

## Brand Identity

- **Company**: Prism Intelligence LLC
- **Brand Colors**: Navy (`#0A1628`), Orange, White
- **Module Names**: Extracta (estimates), Axiom (proposals), Kratos GPT (AI assistant), Prometheus (supplements), Arcane University (learning center)
- **Copyright**: © 2026 Prism Intelligence LLC

---

## Core Modules

| Module | Internal Prefix | Description |
|--------|----------------|-------------|
| **Extracta** | JobEditor | Insurance estimate parsing & editing |
| **Axiom** | RetailProposalEditor | Retail roofing proposals |
| **Kratos GPT** | KronosDashboard | AI-powered claims assistant |
| **Prometheus** | AtlantisDashboard | Automated supplement generation |
| **Arcane University** | LearningCenter | Training & reference materials |

---

## Tech Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend**: Lovable Cloud (Edge Functions, Database, Auth, Storage)
- **Payments**: Stripe integration
- **AI**: Lovable AI (Kratos GPT assistant, Prometheus supplement engine)
- **PDF**: Client-side PDF generation and extraction (`pdfjs-dist`)

---

## Technical Notes

- Database table names retain legacy prefixes (`kronos_*`, `atlantis_*`) intentionally for stability
- Internal subscription plan identifiers (e.g., `pro_scopecoach`) unchanged for backward compatibility
- CSS design tokens use module-specific prefixes (`--extracta-*`, `--prometheus-*`, etc.)

---

## Local Development

```sh
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>
npm i
npm run dev
```

Requires Node.js & npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).
