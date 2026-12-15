# HelpDesk · caucode_

Frontend do projeto final da formação FullStack da Rocketseat: um HelpDesk para abertura e acompanhamento de chamados de suporte técnico, com perfis de **administrador**, **técnico** e **cliente**.

> códigos, energético e vida real ☕ — identidade visual **caucode_** (musgo + amarelo assinatura 💛)

## Identidade visual

| Token | Cor | Uso |
|---|---|---|
| `fundo` | `#1E2619` | Fundo musgo profundo |
| `superficie` | `#2A3521` | Cards e superfícies |
| `borda` | `#3D4D2E` | Bordas e divisores |
| `verde-suave` | `#A8C686` | Detalhes, brilhos ✦ e status em atendimento |
| `amarelo` | `#FFC93C` | Assinatura: ações primárias, foco e status aberto |
| `creme` | `#F6F1E3` | Texto principal |

- Fonte **Nunito** (Google Fonts), cantos arredondados (12–16px) e botões em pílula.
- Logo textual `caucode_` com o `_` em amarelo.
- Acessibilidade: foco visível de 2px em amarelo, alvos de toque ≥ 44px, texto base 16px, `prefers-reduced-motion` respeitado e status sempre com símbolo + rótulo em PT-BR (Aberto / Em atendimento / Encerrado) — a cor nunca é o único sinal.

## Stack

- React + Vite + TypeScript (modo estrito)
- Tailwind CSS (cores da marca no `tailwind.config.js`)
- Axios (JWT em `localStorage`, interceptor com logout em 401)
- React Router DOM (rotas protegidas por perfil)

## Como rodar

Pré-requisitos: Node.js 18+ e o backend do HelpDesk rodando (contrato em `../CONTRATO-API.md`).

```bash
npm install
cp .env.example .env   # ajuste a URL da API se necessário
npm run dev
```

A aplicação sobe em `http://localhost:5173`.

### Variáveis de ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `VITE_API_URL` | URL base da API do HelpDesk | `http://localhost:3333` |

### Build de produção

```bash
npm run build    # tsc + vite build → dist/
npm run preview  # serve o build localmente
```

## Contas demo (seed)

Listadas também na tela de login — basta tocar para preencher:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@helpdesk.dev` | `admin123` |
| Técnico 1 (Seg–Sex 08h–12h) | `tecnico1@helpdesk.dev` | `tecnico123` |
| Técnico 2 (Seg–Sex 13h–18h) | `tecnico2@helpdesk.dev` | `tecnico123` |
| Técnico 3 (Seg–Sáb 09h–17h) | `tecnico3@helpdesk.dev` | `tecnico123` |
| Cliente | `cliente@helpdesk.dev` | `cliente123` |

## Telas

| Rota | Quem acessa | O que faz |
|---|---|---|
| `/login` | Público | Entrar com e-mail e senha; contas demo clicáveis |
| `/cadastro` | Público | Criar conta de cliente (entra direto após o cadastro) |
| `/` | Todos | Dashboard com contagem por status (cards clicáveis) e chamados recentes |
| `/chamados` | Todos | Lista com filtro por status (chips), valores em R$ e estados vazio/erro/carregando |
| `/chamados/novo` | Cliente | Abrir chamado: título, descrição, serviços com preço e total ao vivo |
| `/chamados/:id` | Todos (com acesso) | Detalhe: serviços, total, pessoas envolvidas e ações por perfil (assumir, atribuir, iniciar, encerrar, adicionar serviço) com confirmações |
| `/servicos` | Admin | CRUD de serviços (nome e preço) |
| `/tecnicos` | Todos (edição só admin) | Lista de técnicos com horários; admin cria e edita nome/horário |
| `/perfil` | Todos | Dados da conta e upload de foto (prévia + validação de tipo/tamanho no cliente) |

Regras de perfil aplicadas na interface: cliente só vê e abre os próprios chamados; técnico assume chamados abertos e gerencia os seus; admin atribui técnicos, gerencia serviços e técnicos. Ações não permitidas são escondidas e rotas restritas redirecionam para o início — a API continua sendo a fonte final de autorização.

## Estrutura

```
src/
  components/   Button, Input, Card, StatusBadge, Spinner, EmptyState, Avatar, Alert, Logo, Layout, TicketCard, ProtectedRoute
  contexts/     AuthContext (sessão, login, cadastro, logout)
  lib/          api.ts (Axios + endpoints), types.ts, format.ts (moeda BRL e datas pt-BR)
  pages/        Login, Register, Dashboard, Tickets, NewTicket, TicketDetail, Services, Technicians, Profile, NotFound
```

Valores monetários chegam da API como strings decimais (`"150.00"`) e são formatados com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`; datas usam `Intl.DateTimeFormat('pt-BR')`.
