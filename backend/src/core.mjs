import {createHmac, timingSafeEqual,createHash} from 'node:crypto';
export const hash=s=>createHash('sha256').update(s).digest('hex');
export function verifySignature(raw,provided,secret){
 if(!/^sha256=[a-f0-9]{64}$/i.test(provided||'')) return false;
 const expected=createHmac('sha256',secret).update(raw).digest();
 return timingSafeEqual(expected,Buffer.from(provided.slice(7),'hex'));
}
export function normalize(payload,phoneId){
 const out=[];
 if(payload?.object!=='whatsapp_business_account')return out;
 for(const entry of payload.entry||[])for(const change of entry.changes||[]){
  if(change.field!=='messages')continue;
  const v=change.value;
  if(String(v?.metadata?.phone_number_id)!==String(phoneId))continue;
  for(const msg of v.messages||[]){
   if(!msg.id||!/^\d{8,20}$/.test(msg.from||''))continue;
   const type=String(msg.type||'unknown');const text=type==='text'?msg.text?.body:type==='image'?msg.image?.caption:type==='interactive'?msg.interactive?.button_reply?.title:null;
   out.push({id:msg.id,from:msg.from,type,text:typeof text==='string'?text.slice(0,4000):'',media_id:['image','audio'].includes(type)?msg[type]?.id:null, timestamp:Number(msg.timestamp)||0});
  }
 }
 return out;
}
export const safeReply=s=>String(s||'').trim().slice(0,1400);
export function estimateFor(service){
 if(!service?.active||service.qualification!=='estimate'||!Number.isInteger(service.min_cents)||!Number.isInteger(service.max_cents)||service.min_cents<0||service.max_cents<service.min_cents)return null;
 return {min:service.min_cents,max:service.max_cents};
}
export const money=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
const historyStatus={pending_review:'aguardando avaliação',quoted:'orçamento registrado',approved:'aprovado',scheduled:'agendado',completed:'concluído',cancelled:'cancelado'};
// Prices and booking promises are composed only from server-side facts.
function consultativeReply(text){
 const t=redact(text).trim().slice(0,350);
 if(/(?:R\$|\b(?:reais|real|BRL)\b|\b\d+[,.]\d{2}\b|(?:agendamento|visita|horário|reserva|serviço)\s+(?:confirmad[oa]|garantid[oa])|\b(?:já agendei|já confirmei)\b)/i.test(t))return '';
 return t;
}
const questions={'instalacao-de-suporte-tv':'Qual é o tamanho da TV e o tipo de parede onde será instalada?','encanador':'O vazamento acontece o tempo todo ou apenas quando utiliza a água?'};
export function decisionReply(decision,catalog,requests=[]){
 if(decision.intent==='followup'){
  if(!decision.followupSaved)return 'Para associar essa informação ao pedido correto, pode me confirmar a qual serviço se refere?';
  return consultativeReply(decision.reply)||'Esse detalhe pode influenciar o orçamento. A equipe avaliará o escopo antes de confirmar o valor.';
 }
 if(decision.intent==='history'){
  const request=decision.service_slug?requests.find(r=>r.service_slug===decision.service_slug):requests[0];
  if(!request)return 'Não encontrei esse serviço entre seus pedidos recentes.';
  const description=redact(request.description).trim().slice(0,250)||catalog.find(s=>s.slug===request.service_slug)?.name||'Serviço solicitado';
  const status=historyStatus[request.status]||'status não disponível';
  return safeReply('Seu pedido mais recente'+(decision.service_slug?' nessa categoria':'')+' foi: '+description+'. Status: '+status+'.'+(request.status==='pending_review'?' Ainda não há horário confirmado.':''));
 }
 if(decision.intent==='handoff') return 'Vou encaminhar seu pedido para nossa equipe. Um atendente dará continuidade assim que estiver disponível.';
 if(decision.intent==='quote'||decision.intent==='schedule'){
  const service=catalog.find(s=>s.slug===decision.service_slug);
  const range=estimateFor(service);
  if(range && decision.intent==='quote')return 'Registrei seu pedido de '+service.name+'. Estimativa inicial de mão de obra: '+money(range.min)+' a '+money(range.max)+'. '+(service.conditions||'')+' O valor e a disponibilidade serão confirmados pela equipe.';
  if(decision.intent==='schedule')return 'Registrei seu pedido para avaliação. A equipe verificará escopo, orçamento e disponibilidade; nenhum horário está confirmado ainda.';
  const specific=consultativeReply(decision.reply);
  const question=specific.endsWith('?')?specific:questions[service?.slug]||'Pode me contar mais detalhes sobre o que precisa?';
  return 'Registrei seu pedido'+(service?' de '+service.name:'')+' para avaliação. O valor depende do escopo. '+question;
 }
 return consultativeReply(decision.reply)||'Como podemos ajudar? Conte qual reparo ou instalação você precisa.';
}
export function redact(text){return String(text||'').replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g,'[CPF omitido]').replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi,'[e-mail omitido]').replace(/\b\+?\d[\d() -]{8,}\d\b/g,'[telefone omitido]').slice(0,4000);}
