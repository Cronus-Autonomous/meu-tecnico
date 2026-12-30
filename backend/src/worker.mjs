import {config} from './config.mjs';
import {db} from './db.mjs';
import {classify,send,providerDetails,showTyping} from './ai.mjs';
import {decisionReply,estimateFor,redact} from './core.mjs';
export async function handle(m,c,store=db(c),infer=classify,deliver=send,typing=showTyping){
 const customer=await store.customer(m.from);
 let row=await store.inbound(customer.id,m);
 if(['sent','needs_review','ignored'].includes(row.status))return;
 if(row.status==='sending'){await store.message(m.id,customer.id,{status:'needs_review'},'sending');await store.handoff(customer.id);return;}
 if(customer.human_handoff&&row.status==='received'){await store.message(m.id,customer.id,{status:'ignored'},'received');return;}
 // Do not send unsolicited non-template replies outside the Meta service window.
 if(!m.timestamp||Date.now()/1000-m.timestamp>23.5*3600){await store.message(m.id,customer.id,{status:'needs_review'});await store.handoff(customer.id);return;}
 if(row.status==='received'){
  await typing(c,m.id);
  const context=await store.context(customer.id);
  const d=await infer(c,m,context);
  if(d.intent==='followup'){
   const target=context.requests.find(r=>r.id===d.request_id&&r.status==='pending_review'&&(!d.service_slug||r.service_slug===d.service_slug));
   const detail=redact(m.text||d.mediaContext||d.description).replace(/\s+/g,' ').trim().slice(0,500);
   d.followupSaved=!!(target&&detail&&await store.supplement(customer.id,target,detail));
  }
  const service=context.catalog.find(s=>s.slug===d.service_slug);
  const range=estimateFor(service);
  if(['quote','schedule','handoff'].includes(d.intent)){
   await store.request({customer_id:customer.id,source_message_id:m.id,request_kind:d.intent==='handoff'?'support':'service',service_slug:service?.slug||null,description:redact(d.description)||'Solicitação de atendimento',estimate_min_cents:range?.min??null,estimate_max_cents:range?.max??null});
  }
  const reply=decisionReply(d,context.catalog,context.requests);
  const updated=await store.message(m.id,customer.id,{status:'prepared',reply,...(d.mediaContext?{body:d.mediaContext}: {})},'received');if(!updated.length)return;row=updated[0];
  if(d.intent==='handoff')await store.handoff(customer.id);
 }
 if(row.status!=='prepared')return;
 const claimed=await store.message(m.id,customer.id,{status:'sending'},'prepared');if(!claimed.length)return;
 let stage='send_to_meta',replyId;
 try { replyId=await deliver(c,m.from,row.reply);stage='persist_send_confirmation';const saved=await store.message(m.id,customer.id,{status:'sent',reply_meta_id:replyId},'sending');if(!saved.length)throw Error('Send confirmation was not saved'); }
 catch(e){ // Ambiguous provider result: never blindly repeat a message.
  console.error('delivery requires review',JSON.stringify({stage,...providerDetails(e),providerAccepted:!!replyId}));
  await store.message(m.id,customer.id,{status:'needs_review',...(replyId?{reply_meta_id:replyId}:{})},'sending');await store.handoff(customer.id);
 }
}
export async function handler(event){const c=await config();for(const r of event.Records||[])await handle(JSON.parse(r.body),c);}
