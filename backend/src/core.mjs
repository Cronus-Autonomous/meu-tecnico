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
export function decisionReply(decision,catalog){
 if(decision.intent==='handoff') return 'Vou encaminhar seu pedido para nossa equipe. Um atendente dará continuidade assim que estiver disponível.';
 if(decision.intent==='quote'||decision.intent==='schedule'){
  const service=catalog.find(s=>s.slug===decision.service_slug);
  const range=estimateFor(service);
  if(range && decision.intent==='quote')return 'Registrei seu pedido de '+service.name+'. Estimativa inicial de mão de obra: '+money(range.min)+' a '+money(range.max)+'. '+(service.conditions||'')+' O valor e a disponibilidade serão confirmados pela equipe.';
  return 'Registrei seu pedido para avaliação. A equipe verificará escopo, orçamento e disponibilidade; nenhum horário está confirmado ainda.';
 }
 return safeReply(decision.reply)||'Como podemos ajudar? Conte qual reparo ou instalação você precisa.';
}
export function redact(text){return String(text||'').replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g,'[CPF omitido]').replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi,'[e-mail omitido]').replace(/\b\+?\d[\d() -]{8,}\d\b/g,'[telefone omitido]').slice(0,4000);}
