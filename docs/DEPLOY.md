# Implantação — Meu Técnico

## 1. Supabase
A migração database/schema.sql cria sete tabelas mt_*, com acesso exclusivo do backend (service_role). Não reaplicar em banco que já recebeu a migração. Execute database/verify.sql para verificar permissões e catálogo. A ausência de políticas RLS é intencional: anon e authenticated não possuem grants. Catálogo inicial: nove serviços inativos, sem preços. Habilitar apenas após definir preços, condições e cobertura operacional. O site continua com estimativas ilustrativas independentes do catálogo.

## 2. AWS
Pré-requisitos: AWS CLI autenticada em conta autorizada, SAM CLI, Node.js 22. Criar segredo dedicado meu-tecnico/production no Secrets Manager, na região escolhida, usando backend/secret.example.json como referência (substitua valores no console, nunca no Git). Usar credencial Supabase de servidor, token Meta de sistema com permissões necessárias e API key OpenAI restrita a projeto. Não reutilizar o segredo do OrganizaApp. Nunca enviar credenciais por chat.

```sh
cd backend
npm ci
npm test
sam validate
sam build
sam deploy --guided --stack-name meu-tecnico-production
```

Informar a região escolhida, ARN do segredo no parâmetro SecretArn e autorizar IAM gerenciado pelo stack. O template restringe secretsmanager:GetSecretValue ao ARN informado. Se usar KMS personalizado, conceder também decrypt somente para esse segredo conforme a política de chave. Outputs: CallbackUrl, HealthUrl, MediaBucketName, DeadLetterQueue. Validar /health. Configurar alertas CloudWatch para erros Lambda e mensagens DLQ antes da operação e acompanhar custos. Não colocar dados pessoais em logs. Bucket tem criptografia e expiração apenas no prefixo temporary/; entrega de gravação não está implementada.

## 3. Meta / WhatsApp
No app dedicado, configurar CallbackUrl do stack e mesmo META_VERIFY_TOKEN do segredo. Assinar o campo messages e confirmar inscrição da WABA correta; não substituir webhook de outros projetos. Usar Phone Number ID (não número telefônico), App Secret e token de produção autorizado. Verificar versão Graph suportada na configuração do app. Fazer primeiro teste controlado com número autorizado. Webhook valida assinatura HMAC sobre bytes originais, filtra Phone Number ID, enfileira por remetente, descarta status e é idempotente por Meta message ID. Worker recebe histórico, classifica texto, imagem ou áudio suportado, registra pedido e responde dentro da janela de atendimento. Não envia template fora da janela. Falha ambígua de envio vai para revisão, sem reenvio automático. Handoff pausa o bot e registra necessidade de atendimento, mas ainda não há caixa de entrada/alerta humano. Agenda, pagamento, orçamento definitivo, pós-venda agendado e entrega de mídia não estão ativos.

## 4. Vercel
Importar o repositório, framework Next.js, Node 22, raiz do projeto, npm ci e npm run build. O Next gera out/ para exportação estática; manter configuração conforme a integração da Vercel. Variáveis públicas em .env.example. Não definir secrets de backend na Vercel. Definir NEXT_PUBLIC_SITE_URL no domínio definitivo. Antes de indexar, revisar telefone, serviços disponíveis, estimativas, textos ilustrativos e política de privacidade. Submeter sitemap.xml ao Search Console e Bing Webmaster Tools após domínio conectado.

## 5. GA4, GTM e Clarity
Criar propriedade GA4 exclusiva, timezone Brasil, moeda BRL e stream web no domínio definitivo; criar contêiner GTM Web exclusivo e projeto Clarity exclusivo. Definir NEXT_PUBLIC_GTM_ID, NEXT_PUBLIC_GA4_ID e NEXT_PUBLIC_CLARITY_ID no ambiente de produção Vercel. IDs públicos, não tokens.

O GTM é preferencial, senão GA4 direto. Não inserir GA4 direto junto ao GTM, nem instalar Clarity novamente no GTM. O frontend carrega tags após consentimento de análise; publicidade permanece negada. No GA4, desabilitar medição avançada de cliques de saída, formulários e page views automáticos via alterações de histórico antes de publicar (evita dados pessoais nos links WhatsApp e duplicação); revisar captura de URL e referrer. Configurar no GTM Google tag com ID G-..., send_page_view=false e permitir analytics_storage; não habilitar sinais Google ou publicidade. Criar Custom Event mt_page_view → GA4 page_view com variáveis dataLayer page_location, page_path, page_title; testar uma única visualização por navegação. Criar eventos GA4 para whatsapp_clicked, price_calculator_started, price_calculator_completed e service_page_view com parâmetros opcionais source, service, services, item_count, section quando presentes. Clique WhatsApp é intenção, não lead confirmado ou venda; não atribuir receita. Criar futuras conversões confirmed_lead, quote_approved e service_completed somente quando houver evento real no backend e consentimento aplicável, sem enviar dados pessoais. Clarity em mascaramento estrito; revisar gravações de teste para garantir que nenhuma informação pessoal é capturada. Testar recusar, aceitar, revogar, Preview GTM, GA4 DebugView/Realtime e Clarity. Publicar contêiner somente após validação. Não habilitar Pixel/Ads sem decisão separada.

## 6. Critérios de aceitação
- Build do site e testes locais do backend.
- Banco acessível pelo worker; grants anon/auth negados.
- Webhook Meta verificado, mensagem real de teste com resposta; repetir ID para checar deduplicação.
- Texto, foto e áudio de teste sem dados pessoais; histórico do mesmo cliente e isolamento entre clientes.
- Preço ausente não gera estimativa inventada; pedido vai para pending_review; handoff interrompe respostas até revisão.
- Nenhuma tag antes de consentimento; eventos únicos após consentimento e sem PII.
- Definir retenção real, exclusão, aviso de privacidade e autorização específica para gravações antes de dados de produção.
