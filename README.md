# Top Açaíteria — Plataforma Completa E-commerce, Delivery & Montador 3D

Plataforma comercial completa desenvolvida em **Next.js (App Router)**, **React**, **TypeScript**, **Three.js / React Three Fiber / Drei**, **Tailwind CSS**, **Prisma ORM** e **PostgreSQL**, preparada para deploy na **Vercel**.

## Identidade Oficial
- **Marca:** Top Açaíteria (`@topacaiteriaoficial`)
- **Endereço:** Praça da Emancipação, 120C, Campo Alegre, Itatiaia - RJ
- **Horário:** Terça-feira a domingo, das 15h30 às 22h

## Módulos Principais
1. **Loja & Vitrine (`/`)**: Banner oficial, categorias, destaques, promoções, combos, mais vendidos, avaliações, entrega/retirada e rodapé institucional.
2. **Sistema A — Demonstração Automática 3D com Scroll (`ScrollDemoCup3D`)**: Copo transparente animado progressivamente conforme a rolagem da página (isolado do configurador interativo).
3. **Sistema B — Configurador Interativo 3D (`/montar`)**: Copos configuráveis (300ml a 1L), clique ou arrastar-e-soltar ingredientes com animação de queda, desenho personalizado sobre a cobertura (canvas → textura 3D) e fallback automático para dispositivos sem WebGL.
4. **Cardápio (`/cardapio`), Carrinho & Checkout (`/checkout`)**: Recálculo integral de preços no servidor, cupons, zonas de entrega de Itatiaia, retirada na loja e Pix real (Mercado Pago + BR Code EMVCo com CRC16).
5. **Área do Cliente (`/conta`, `/login`, `/recuperar-senha`)**: Cadastro, login, recuperação de senha com token SHA-256, endereços, favoritos, montagens salvas e repetição de pedidos.
6. **Rastreamento (`/rastreamento`)**: Acompanhamento em tempo real dos 7 estados do pedido.
7. **Painel Operacional da Equipe (`/equipe`)**: Fluxo independente por função (**Atendente**, **Preparador**, **Entregador**) com ficha detalhada de reprodução e prévia visual do desenho na cobertura.
8. **Painel Administrativo do Proprietário (`/admin`)**: Dashboard com métricas e gráficos, gestão de pedidos, produtos, ingredientes 3D, estoque integrado com baixa atômica idempotente, finanças/despesas, cupons, exportação CSV, funcionários/permissões e configurações da loja.

## Variáveis de Ambiente Necessárias (`.env`)
Veja [`.env.example`](.env.example):
- `DATABASE_URL`: String de conexão PostgreSQL para a aplicação; no Neon, prefira a conexão pooled.
- `DIRECT_URL`: String de conexão PostgreSQL direta para operações Prisma (`db push`/migrações); no Neon, use a conexão direta, sem pooler.
- `AUTH_SECRET`: Segredo forte (mínimo 32 caracteres) para assinatura JWT dos cookies `HttpOnly`.
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`: credenciais privadas do administrador no seed de produção; a senha deve ter pelo menos 16 caracteres.
- `NEXT_PUBLIC_APP_URL`: URL pública da loja em produção.
- `MERCADOPAGO_ACCESS_TOKEN`: Token de acesso para cobrança Pix via API do Mercado Pago (opcional; se ausente, gera BR Code EMVCo oficial vinculado à chave Pix da loja).
- `PIX_WEBHOOK_SECRET` / `MERCADOPAGO_WEBHOOK_SECRET`: Segredo HMAC SHA-256 para validação real de webhooks Pix.
- `BLOB_READ_WRITE_TOKEN`: Token do **Vercel Blob** para upload externo de imagens e modelos 3D (nenhum arquivo enviado é salvo em disco local).
- O seed em produção não cria usuários de demonstração, avaliações nem despesas fictícias e deixa a loja fechada. Configure os dados comerciais e abra a loja somente após revisar produtos, preços, zonas e chave Pix.

## Comandos Úteis
```bash
# Instalar dependências
npm install

# Gerar cliente Prisma e empurrar schema para o PostgreSQL
npx prisma generate
npx prisma db push

# Popular dados iniciais
npm run db:seed

# Rodar servidor de desenvolvimento (com Postgres ativo)
npm run dev

# Build de produção e suíte completa de testes E2E
npm run build
npm test
```

## Credenciais Seed para Desenvolvimento e Testes Locais

Estas contas são somente para desenvolvimento e testes. O seed de produção não as cria; configure `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` com credenciais próprias.

- **Proprietário (Admin):** `admin@topacaiteria.com.br` / `Admin@Top2026`
- **Atendente:** `atendente@topacaiteria.com.br` / `Equipe@Top2026`
- **Preparador:** `preparador@topacaiteria.com.br` / `Equipe@Top2026`
- **Entregador:** `entregador@topacaiteria.com.br` / `Equipe@Top2026`
- **Cliente:** `cliente@topacaiteria.com.br` / `Cliente@Top2026`
