# HelpDesk — contrato da API (backend ⇄ frontend)

Base: `VITE_API_URL` (dev: http://localhost:3333). Todas as respostas JSON.
Erros: `{ "status": <http>, "message": "<texto>" }` (+ `issues` nas validações Zod).
Auth: header `Authorization: Bearer <JWT>`. Token retorna em login/cadastro.

## Perfis
`role`: `"admin" | "technician" | "customer"`

## Endpoints

### Públicos
- `GET /health` → `{ status: "ok", service: "helpdesk-api" }`
- `POST /users` — cadastro de cliente `{ name, email, password }` → 201 `{ user, token }`
- `POST /sessions` — login `{ email, password }` → `{ user, token }`

`user`: `{ id, name, email, role, avatarUrl (string|null), availability (string|null, só técnico), createdAt }`

### Autenticados
- `GET /users/me` → `{ user }`
- `PATCH /users/avatar` — multipart campo `avatar` (imagem ≤ 2MB, jpg/png/webp) → `{ user }` com `avatarUrl` tipo `/uploads/<arquivo>`
- `GET /technicians` → `{ technicians: [user...] }` (qualquer perfil autenticado)
- `POST /technicians` — admin cria técnico `{ name, email, password, availability }` → 201 `{ technician }`
- `PUT /technicians/:id` — admin edita `{ name?, availability? }` → `{ technician }`

### Serviços
- `GET /services` → `{ services: [{ id, name, price: "150.00", createdAt }] }` (price como string decimal)
- `POST /services` — admin `{ name, price }` → 201 `{ service }`
- `PUT /services/:id` — admin → `{ service }`
- `DELETE /services/:id` — admin → 204

### Chamados
`ticket`: `{ id, title, description, status: "open"|"in_progress"|"closed", total: "350.00", customer: {id,name,avatarUrl}, technician: {id,name,avatarUrl}|null, services: [{ id, name, price }], createdAt, updatedAt }`

- `POST /tickets` — cliente `{ title, description, serviceIds: [] }` (≥1 serviço) → 201 `{ ticket }` (total calculado no servidor)
- `GET /tickets?status=open` → `{ tickets: [...] }` — cliente: só os dele; técnico: atribuídos a ele + abertos sem técnico; admin: todos
- `GET /tickets/:id` → `{ ticket }` (403 se não tiver acesso)
- `PATCH /tickets/:id/status` — `{ status }`; transições válidas: open→in_progress, in_progress→closed. Técnico dono do chamado ou admin. Transição inválida → 400
- `PATCH /tickets/:id/assign` — `{ technicianId }`; admin atribui qualquer técnico; técnico pode assumir para si (technicianId = próprio id). Só em chamado não encerrado
- `POST /tickets/:id/services` — `{ serviceId }`; cliente dono ou admin; chamado não encerrado; recalcula total → `{ ticket }`

## Seed (credenciais demo, documentadas no README)
- admin@helpdesk.dev / admin123 (admin)
- tecnico1@helpdesk.dev / tecnico123 (Seg–Sex 08h–12h)
- tecnico2@helpdesk.dev / tecnico123 (Seg–Sex 13h–18h)
- tecnico3@helpdesk.dev / tecnico123 (Seg–Sáb 09h–17h)
- cliente@helpdesk.dev / cliente123 (cliente demo, 2 chamados)
- 5 serviços: Formatação e instalação R$ 150,00 · Remoção de vírus R$ 120,00 · Upgrade de SSD R$ 250,00 · Configuração de rede Wi-Fi R$ 180,00 · Backup e recuperação de dados R$ 200,00
