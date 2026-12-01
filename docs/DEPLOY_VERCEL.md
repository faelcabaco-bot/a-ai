# Guia de Publicação na Vercel — Top Açaíteria

Este guia cobre a publicação da **Top Açaíteria** com **Vercel + Neon PostgreSQL**. Mercado Pago e Vercel Blob são opcionais para o primeiro lançamento.

## 1. GitHub e Vercel

Publique o código em um repositório GitHub e importe esse repositório na Vercel. Antes de enviar, confirme que `.env` não está sendo rastreado e não inclua arquivos com credenciais. O `.gitignore` exclui `.env`, `node_modules/`, `.next/` e `.pglite-data/`.

O workspace precisa estar conectado ao repositório correto antes de fazer commit ou push; não use `git init` em uma pasta que deveria ser uma cópia de um repositório existente.

## 2. Banco Neon

Crie um banco PostgreSQL no Neon e conecte-o ao projeto Vercel. Configure a string de conexão com SSL em `DATABASE_URL` (por exemplo, `postgresql://usuario:senha@host/neondb?sslmode=require`). Nunca use o endereço local `127.0.0.1` em produção.

## 3. Variáveis de ambiente na Vercel

Em **Project Settings → Environment Variables**, configure para **Production**:

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | Conexão pooled do Neon para a aplicação |
| `DIRECT_URL` | Conexão direta do Neon para comandos Prisma |
| `AUTH_SECRET` | Segredo aleatório forte com 32+ caracteres |
| `NEXT_PUBLIC_APP_URL` | URL final da loja, por exemplo `https://top-acaiteria.vercel.app` |
| `PIX_WEBHOOK_SECRET` | Segredo HMAC para confirmação Pix por webhook |
| `BLOB_READ_WRITE_TOKEN` | Opcional: token do Vercel Blob para uploads |
| `MERCADOPAGO_ACCESS_TOKEN` | Opcional: habilita cobrança Pix dinâmica pelo Mercado Pago |
| `MERCADOPAGO_WEBHOOK_SECRET` | Opcional: segredo de webhook do Mercado Pago |

Não compartilhe valores dessas variáveis no GitHub ou em mensagens. Cadastre-as no painel da Vercel. `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` não devem ser adicionadas à Vercel: são usadas somente localmente ao criar a conta inicial do administrador.

## 4. Primeiro deploy e banco

1. Importe o repositório na Vercel (**Add New... → Project**). Ela detectará Next.js e executará `npm run build`.
2. Depois de criar o projeto e cadastrar as variáveis de ambiente, use as conexões Neon para aplicar o schema e fazer o seed uma única vez. Digite os valores nos prompts seguros do PowerShell; eles não devem ser enviados em mensagens nem salvos no Git:

```powershell
$env:NODE_ENV = "production"
function Read-SecretText($prompt) {
  $secure = Read-Host $prompt -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}
$env:DATABASE_URL = Read-SecretText "Neon pooled connection string"
$env:DIRECT_URL = Read-SecretText "Neon direct connection string"
$env:SEED_ADMIN_EMAIL = Read-Host "E-mail do administrador"
$env:SEED_ADMIN_PASSWORD = Read-SecretText "Senha forte do administrador (16+ caracteres)"
npx prisma db push
npm run db:seed
Remove-Item Env:DATABASE_URL, Env:DIRECT_URL, Env:SEED_ADMIN_EMAIL, Env:SEED_ADMIN_PASSWORD, Env:NODE_ENV
```

O seed de produção exige credenciais privadas, cria apenas a conta do administrador, não inclui contas, avaliações nem despesas de demonstração e deixa a loja fechada. Depois do deploy, entre no painel com o administrador, confira produtos, preços, zonas, contatos e chave Pix, e só então abra a loja.

## 5. Pix e uploads

Sem `MERCADOPAGO_ACCESS_TOKEN`, o checkout gera um QR Pix vinculado à chave cadastrada e o administrador precisa conferir o recebimento no banco antes de usar **“Confirmar Pix Recebido”**. Essa modalidade não confirma pagamentos automaticamente. Configure uma chave Pix real antes de aceitar pedidos.

Sem `BLOB_READ_WRITE_TOKEN`, o site e os assets existentes em `public/` funcionam, mas os uploads pelo painel ficam indisponíveis. Para habilitá-los, crie um recurso Blob no projeto Vercel e adicione o token às variáveis.

## 6. Itens pendentes antes de divulgar

- O fluxo de recuperação de senha ainda não envia e-mails; configure um provedor de e-mail e o envio dos links antes de divulgar essa funcionalidade.
- Revise dados comerciais, itens e preços de demonstração, taxa/áreas de entrega e chave Pix.
- Se usar Mercado Pago, configure a URL pública de webhook `https://SEU_DOMINIO/api/webhooks/pix` no painel do gateway.
- Em **Settings → Domains**, adicione o domínio próprio; a Vercel provisiona HTTPS automaticamente.
