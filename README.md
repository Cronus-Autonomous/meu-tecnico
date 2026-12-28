# Meu Técnico

Site de aquisição local em Next.js App Router + TypeScript e backend isolado para atendimento no WhatsApp. POC: imagens ilustrativas, estimativas do site demonstrativas; validar oferta e preços antes de lançamento comercial.

## Desenvolvimento
- Node.js 22, npm ci, npm run dev
- npm run build gera exportação estática em out/
- cd backend && npm ci && npm test

## Estrutura
- app/ — páginas locais, guias, condomínios, privacidade, sitemap e robots.
- components/analytics.tsx — consentimento, GA4/GTM e Clarity.
- database/schema.sql — migração relacional com RLS (já aplicada ao projeto designado).
- backend/ — AWS SAM, webhook Meta, fila FIFO, worker de IA, Supabase e bucket S3 privado.
- [Guia de implantação](docs/DEPLOY.md) — configurações e teste de ponta a ponta.

Não incluir chaves, tokens, dados reais de clientes ou conteúdo de atendimento no repositório. Configurações privadas exclusivamente no Secrets Manager.
