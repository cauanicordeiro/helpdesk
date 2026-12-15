<div align="center">

# HelpDesk — API

**Backend do HelpDesk: sistema de chamados de suporte técnico com três perfis (admin, técnico e cliente), catálogo de serviços precificados e total calculado no servidor.**

`Node.js` · `TypeScript` · `Express` · `Prisma` · `PostgreSQL` · `Zod` · `JWT` · `Jest`

Projeto final da formação FullStack da Rocketseat, feito por **caucode_** 💛
_(o "_" do logo caucode\_ é amarelo — identidade visual da marca)_

</div>

---

## Sobre o projeto

API REST de um help desk de suporte técnico (formatação, remoção de vírus, upgrade de SSD…), pensada como produto real:

- **Três perfis**: `admin` gerencia técnicos e serviços; `technician` atende chamados; `customer` abre chamados e acompanha o andamento
- **Chamados com serviços**: o cliente monta o chamado a partir do catálogo e o **total é calculado no servidor** (Decimal, nunca float) e recalculado a cada serviço adicionado
- **Fila de atendimento**: o técnico enxerga os chamados atribuídos a ele + os abertos sem técnico; pode assumir um chamado para si, o admin pode atribuir qualquer técnico
- **Máquina de status**: `open → in_progress → closed` — qualquer outra transição é barrada com 400
- **Permissões por perfil e por dono**: cliente só vê os próprios chamados, técnico não vê o atendimento de outro técnico, serviço em uso não pode ser excluído (409, preserva o histórico)
- **Avatar com upload**: imagem JPG/PNG/WEBP até 2MB, servida em `/uploads`
- **Testes automatizados** (36 testes) cobrindo autenticação, permissões dos três perfis, transições inválidas, cálculo de total, atribuição e upload

## Tecnologias

| Camada | Ferramentas |
| --- | --- |
| Runtime e linguagem | Node.js 20+ · TypeScript |
| API | Express · Zod (validação) · JWT (jsonwebtoken) · bcryptjs · Multer (upload) |
| Banco de dados | PostgreSQL · Prisma ORM (migrations versionadas) |
| Testes | Jest · Supertest · SQLite (banco de testes) |
| Infra | Docker (multi-stage) · docker-compose |

## Como rodar

### Com Docker (recomendado)

```bash
docker compose up --build
```

Sobe o PostgreSQL e a API em `http://localhost:3333`, já aplicando as migrations. Depois, popule os dados de demonstração:

```bash
docker compose exec app npx tsx prisma/seed.ts
```

### Localmente

Pré-requisitos: Node.js 20+ e um PostgreSQL rodando.

```bash
npm install
cp .env.example .env        # ajuste DATABASE_URL e JWT_SECRET
npx prisma migrate dev      # cria as tabelas
npm run prisma:seed         # usuários, serviços e chamados de exemplo
npm run dev
```

A API sobe em `http://localhost:3333`. Confira com `GET /health`.

## Credenciais de demonstração (seed)

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Admin | `admin@helpdesk.dev` | `admin123` |
| Técnico (Seg–Sex 08h–12h) | `tecnico1@helpdesk.dev` | `tecnico123` |
| Técnico (Seg–Sex 13h–18h) | `tecnico2@helpdesk.dev` | `tecnico123` |
| Técnico (Seg–Sáb 09h–17h) | `tecnico3@helpdesk.dev` | `tecnico123` |
| Cliente | `cliente@helpdesk.dev` | `cliente123` |

O seed também cria 5 serviços (Formatação e instalação, Remoção de vírus, Upgrade de SSD, Configuração de rede Wi-Fi, Backup e recuperação de dados) e 2 chamados do cliente demo: um `open` aguardando técnico e um `in_progress` com o técnico 1.

## Endpoints

Base: `http://localhost:3333`. Autenticação via header `Authorization: Bearer <JWT>` (o token volta no cadastro e no login). Erros sempre no formato `{ "status": <http>, "message": "<texto>" }` (validações incluem `issues`). Preços e totais são strings decimais com 2 casas (`"150.00"`).

### Públicos

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/health` | Health check |
| POST | `/users` | Cadastro de cliente `{ name, email, password }` → 201 `{ user, token }` |
| POST | `/sessions` | Login `{ email, password }` → `{ user, token }` |

### Usuário e técnicos (autenticados)

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/users/me` | Usuário logado |
| PATCH | `/users/avatar` | Upload de avatar (multipart, campo `avatar`, ≤ 2MB) |
| GET | `/technicians` | Lista técnicos (qualquer perfil) |
| POST | `/technicians` | Admin cria técnico `{ name, email, password, availability }` |
| PUT | `/technicians/:id` | Admin edita `{ name?, availability? }` |

### Serviços

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/services` | Lista serviços (qualquer perfil) |
| POST | `/services` | Admin cria `{ name, price }` |
| PUT | `/services/:id` | Admin edita |
| DELETE | `/services/:id` | Admin exclui → 204 (409 se estiver em uso) |

### Chamados

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/tickets` | Cliente abre chamado `{ title, description, serviceIds }` (≥ 1 serviço) |
| GET | `/tickets?status=` | Lista conforme o perfil (cliente: os dele; técnico: os dele + fila; admin: todos) |
| GET | `/tickets/:id` | Detalhe (403 sem acesso) |
| PATCH | `/tickets/:id/status` | `{ status }` — só `open→in_progress` e `in_progress→closed`; técnico responsável ou admin |
| PATCH | `/tickets/:id/assign` | `{ technicianId }` — admin atribui qualquer técnico; técnico assume para si |
| POST | `/tickets/:id/services` | `{ serviceId }` — cliente dono ou admin; recalcula o total |

## Testes

```bash
npm test
```

Roda a suíte Jest + Supertest contra um SQLite descartável (`prisma/schema.test.prisma`, mesmos modelos do PostgreSQL) — não precisa de banco instalado. São 36 testes: autenticação e duplicidade, permissões dos três perfis, transições inválidas barradas, total recalculado, atribuição (para si ok, para outro 403), serviço em uso (409) e upload de avatar (válido, tipo inválido, > 2MB).

## Estrutura

```
src/
  controllers/   # traduz HTTP ⇄ services
  services/      # regras de negócio (permissões, transições, total)
  middlewares/   # auth (JWT + perfis), upload (Multer), erros
  schemas/       # validação Zod de body/params/query
  lib/           # Prisma, erros, constantes, serializadores do contrato
prisma/
  schema.prisma        # PostgreSQL
  schema.test.prisma   # SQLite espelhado, só para testes
  seed.ts              # dados de demonstração
tests/                 # Jest + Supertest
uploads/               # avatares enviados (servidos em /uploads)
```

## Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL |
| `JWT_SECRET` | Segredo que assina os tokens (troque em produção) |
| `PORT` | Porta da API (padrão 3333) |
| `FRONTEND_URL` | Origem autorizada no CORS (padrão `http://localhost:5173`) |

## Nota sobre uploads em produção

Os avatares são salvos em disco local (`uploads/`) e servidos pela própria API — simples e suficiente para desenvolvimento e para o escopo deste projeto. Em produção de verdade, o ideal é trocar o storage do Multer por um serviço de objetos (S3, Cloudinary, R2…): disco local não sobrevive a redeploy em plataformas efêmeras e não escala entre instâncias. O ponto de troca é único: `src/middlewares/upload.ts` (e o `avatarUrl` passaria a guardar a URL pública do arquivo).

---

Feito por **Cauani Cordeiro** — caucode\_ 💛
