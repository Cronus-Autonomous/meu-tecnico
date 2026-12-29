-- Separate service orders from support routing. Safe for existing orders.
alter table public.mt_requests add column if not exists request_kind text not null default 'service' check(request_kind in ('service','support'));
-- Preserve the prior test history query as support; do not delete service records.
update public.mt_requests
set request_kind = 'support'
where service_slug is null and status = 'pending_review'
and description = 'Consulta do último serviço solicitado; requer verificação de status por humano.'
and exists (select 1 from public.mt_messages m where m.meta_id = mt_requests.source_message_id and m.customer_id = mt_requests.customer_id and m.reply = 'Vou encaminhar seu pedido para nossa equipe. Um atendente dará continuidade assim que estiver disponível.');
