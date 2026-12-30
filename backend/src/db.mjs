export function supabaseHeaders(key){
 const headers={apikey:key,'Content-Type':'application/json'};
 // New secret API keys authenticate via apikey; only JWT-based legacy keys use Bearer.
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
 return headers;
}
export function db(c){
 const root=c.SUPABASE_URL+'/rest/v1/';
 const hdr=supabaseHeaders(c.SUPABASE_SERVICE_ROLE_KEY);
 async function call(path,method='GET',body,prefer){
  const r=await fetch(root+path,{method,headers:{...hdr,...(prefer?{Prefer:prefer}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Database operation failed: '+r.status);
  const t=await r.text();return t?JSON.parse(t):[];
 }
 const filter=(key,val)=>key+'=eq.'+encodeURIComponent(val);
 return {
  async customer(wa){const found=await call('mt_customers?'+filter('whatsapp_id',wa)+'&select=id,human_handoff');if(found.length)return found[0];const rows=await call('mt_customers?on_conflict=whatsapp_id','POST',{whatsapp_id:wa},'resolution=merge-duplicates,return=representation');return rows[0];},
  async inbound(customer,m){await call('mt_messages?on_conflict=meta_id','POST',{meta_id:m.id,customer_id:customer,direction:'in',message_type:m.type,body:m.text||null},'resolution=ignore-duplicates,return=minimal');const rows=await call('mt_messages?'+filter('meta_id',m.id)+'&'+filter('customer_id',customer));if(!rows.length)throw Error('message identity mismatch');return rows[0];},
  async message(id,customer,patch,expected){const q='mt_messages?'+filter('meta_id',id)+'&'+filter('customer_id',customer)+(expected?'&'+filter('status',expected):'');return call(q,'PATCH',{...patch,updated_at:new Date().toISOString()},'return=representation');},
  async context(customer){const [catalog,history,requests]=await Promise.all([call('mt_service_catalog?select=slug,name,active,qualification,min_cents,max_cents,conditions'),call('mt_messages?'+filter('customer_id',customer)+'&select=body,reply,created_at,status&order=created_at.desc&limit=8'),call('mt_requests?'+filter('customer_id',customer)+'&request_kind=eq.service&select=id,service_slug,description,status,scheduled_at,created_at&order=created_at.desc,id.desc&limit=5')]);return {catalog,history,requests};},
  async supplement(customer,request,detail){
   const note='Complemento: '+detail;
   const current=String(request.description||'');
   if(current.split('\n').includes(note))return true;
   if(current.length+note.length>4000)return false;
   const path='mt_requests?'+filter('id',request.id)+'&'+filter('customer_id',customer)+'&request_kind=eq.service&status=eq.pending_review&'+filter('description',current);
   const rows=await call(path,'PATCH',{description:current+'\n'+note,updated_at:new Date().toISOString()},'return=representation');return rows.length===1;
  },
  request:async (row)=>call('mt_requests?on_conflict=source_message_id','POST',row,'resolution=ignore-duplicates,return=minimal'),
  handoff:async id=>call('mt_customers?'+filter('id',id),'PATCH',{human_handoff:true,updated_at:new Date().toISOString()},'return=minimal')
 };
}
