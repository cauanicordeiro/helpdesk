# HelpDesk 🎧

Sistema de chamados de suporte técnico — projeto final (Nível 14) da formação FullStack da Rocketseat, com a identidade visual **caucode_** 💛 (verde musgo + amarelo).

**Deploy:**

- **Frontend:** https://helpdesk-red-rho.vercel.app
- **API:** https://devchat.alwaysdata.net/helpdesk — health check em https://devchat.alwaysdata.net/helpdesk/health

## O que é

Uma central de suporte completa com três perfis:

- **Cliente** abre chamados escolhendo serviços (com total calculado), acompanha o andamento e pode adicionar serviços
- **Técnico** assume chamados da fila, inicia o atendimento e encerra
- **Admin** gerencia técnicos (com horários de atendimento), serviços e preços, e enxerga tudo

Chamados seguem o fluxo **Aberto → Em atendimento → Encerrado**, com transições validadas no servidor. Cada usuário tem foto de perfil com upload.

## Tecnologias

| Camada | Stack |
| --- | --- |
| Backend | Node.js · TypeScript · Express · Prisma · PostgreSQL · Zod · JWT · Multer |
| Frontend | React · Vite · TypeScript · Tailwind CSS · React Router · Axios |
| Testes | Jest · Supertest (36 testes) |
| Infra | Docker · Docker Compose |
| Deploy | alwaysdata (API + PostgreSQL) · Vercel (frontend) · GitHub Actions |

## Deploy

- **Frontend (Vercel):** https://helpdesk-red-rho.vercel.app — projeto com Root Directory `frontend` e `VITE_API_URL=https://devchat.alwaysdata.net/helpdesk`
- **Backend (alwaysdata):** https://devchat.alwaysdata.net/helpdesk — PostgreSQL hospedado na alwaysdata, com migrations e seed aplicados a cada deploy
- **Pipeline do backend:** GitHub Actions (`.github/workflows/deploy-alwaysdata.yml`) — build, migrations, seed e publicação a cada push na `main`

Como a hospedagem entrega o caminho completo (`/helpdesk/...`), em produção a API é montada sob o prefixo `/helpdesk` pelo `backend/deploy-wrapper.cjs`. Localmente nada muda: `npm run dev` continua servindo na raiz.

## Como rodar

### Backend

```bash
cd backend
cp .env.example .env   # ajuste DATABASE_URL e JWT_SECRET
npm install
npx prisma migrate dev
npm run prisma:seed
npm run dev            # http://localhost:3333
```

Ou com Docker: `docker compose up --build` (sobe API + PostgreSQL e aplica o seed).

Testes: `npm test` (roda com SQLite espelhado, sem precisar de PostgreSQL).

### Frontend

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:3333
npm install
npm run dev            # http://localhost:5173
```

## Contas de demonstração (seed)

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Admin | admin@helpdesk.dev | admin123 |
| Técnico | tecnico1@helpdesk.dev | tecnico123 |
| Técnico | tecnico2@helpdesk.dev | tecnico123 |
| Técnico | tecnico3@helpdesk.dev | tecnico123 |
| Cliente | cliente@helpdesk.dev | cliente123 |

A tela de login do frontend lista essas contas com preenchimento em um clique.

## Estrutura

```
helpdesk/
├── backend/    # API REST (regras, permissões, upload, seed, testes)
├── frontend/   # Interface React Mobile First com a marca caucode_
└── CONTRATO-API.md
```

Detalhes de cada camada nos READMEs de `backend/` e `frontend/`.

## O que foi aprendido

- Autorização por perfil em duas camadas: papel (admin/técnico/cliente) + posse do recurso
- Máquina de estados simples e segura para o ciclo de vida do chamado
- Totais sempre calculados no servidor, com preços em `Decimal`
- Upload de arquivos com validação de tipo/tamanho e serviço estático
- Frontend consumindo a própria API com estados de carregamento, erro e vazio

---

Feito com 💛 por **caucode_**
