import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {verifySignature,normalize,estimateFor,decisionReply,redact} from '../src/core.mjs';
import {handle} from '../src/worker.mjs';
test('webhook HMAC validates original bytes and rejects mutations',()=>{
 const input=Buffer.from('{"object":"whatsapp_business_account"}');const sig='sha256='+createHmac('sha256','secret').update(input).digest('hex');
 assert.equal(verifySignature(input,sig,'secret'),true);
 assert.equal(verifySignature(Buffer.concat([input,Buffer.from(' ')]),sig,'secret'),false);
 assert.equal(verifySignature(input,'sha256=xx','secret'),false);
});
test('normalizer ignores wrong number, statuses, malformed sender',()=>{
 const event={object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:'123'},messages:[{id:'m1',from:'5543999999999',type:'text',timestamp:'10',text:{body:'oi'}},{id:'m2',from:'bad',type:'text'}]}}]}]};
 assert.equal(normalize(event,'999').length,0);assert.equal(normalize(event,'123').length,1);
});
test('no invented price or scheduled time',()=>{
 assert.equal(estimateFor({active:false,qualification:'estimate',min_cents:50,max_cents:80}),null);
 assert.match(decisionReply({intent:'schedule',service_slug:'tv'},[{slug:'tv',name:'TV',active:true,qualification:'estimate',min_cents:10000,max_cents:15000}]),/nenhum horário está confirmado/);
 assert.match(decisionReply({intent:'quote',service_slug:'tv'},[{slug:'tv',name:'TV',active:true,qualification:'estimate',min_cents:10000,max_cents:15000}]),/100,00/);
 assert.equal(redact('CPF 123.456.789-10 x@y.com').includes('123.456'),false);
});
function memory(initial='received',handoff=false){
 const state={status:initial,reply:'Oi'},requests=[],customer={id:'c',human_handoff:handoff};
 return {state,requests,customer:async()=>customer,inbound:async()=>state,context:async()=>({catalog:[],history:[],requests:[]}),request:async d=>requests.push(d),handoff:async()=>{customer.human_handoff=true},message:async(_id,_c,patch,expected)=>{if(expected&&state.status!==expected)return [];Object.assign(state,patch);return [{...state}];}};
}
const msg={id:'id1',from:'5543999999999',type:'text',text:'instalar tv',timestamp:Math.floor(Date.now()/1000)};
const infer=async()=>({intent:'quote',service_slug:null,reply:'invented quote',description:'instalar tv'});
test('valid requests persist before replying, repeat does not resend',async()=>{
 const s=memory();let sends=0;const deliver=async()=>{sends++;return 'wamid.out'};
 await handle(msg,{},s,infer,deliver);await handle(msg,{},s,infer,deliver);
 assert.equal(s.requests.length,1);assert.equal(sends,1);assert.equal(s.state.status,'sent');
});
test('ambiguous delivery and old messages are never resent',async()=>{
 const s=memory('sending');let sends=0;await handle(msg,{},s,infer,async()=>{sends++;return 'x'});assert.equal(sends,0);assert.equal(s.state.status,'needs_review');
 const old=memory();await handle({...msg,timestamp:1},{},old,infer,async()=>{sends++;return 'x'});assert.equal(sends,0);assert.equal(old.state.status,'needs_review');
});
test('human takeover pauses the automatic responder',async()=>{
 const s=memory('received',true);await handle(msg,{},s,()=>{throw Error('unexpected inference')},()=>{throw Error('unexpected delivery')});assert.equal(s.state.status,'ignored');
});
test('send timeout is recorded for manual review',async()=>{const s=memory();await handle(msg,{},s,infer,async()=>{throw Error('timeout')});assert.equal(s.state.status,'needs_review');});

import {supabaseHeaders} from '../src/db.mjs';
test('new secret keys use apikey only, legacy JWTs retain bearer header',()=>{
 const modern=supabaseHeaders('sb_secret_example');assert.equal(modern.apikey,'sb_secret_example');assert.equal(modern.Authorization,undefined);
 const legacy=supabaseHeaders('legacy-test-value');assert.equal(legacy.Authorization,'Bearer legacy-test-value');
});

import {send,providerDetails,resolveMetaRecipient} from '../src/ai.mjs';
test('Meta provider failure keeps machine-readable codes and excludes sensitive error text',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({error:{code:190,error_subcode:463,message:'DO_NOT_LOG',is_transient:false}}),{status:400}));
 await assert.rejects(send({META_GRAPH_VERSION:'v27.0',META_PHONE_NUMBER_ID:'123',META_ACCESS_TOKEN:'test-only'},'5543999999999','test'),e=>{
  const d=providerDetails(e);assert.deepEqual(d,{errorType:'ProviderError',provider:'meta',httpStatus:400,providerCode:190,providerSubcode:463,transient:false});assert(!JSON.stringify(e).includes('DO_NOT_LOG'));return true;
 });
});

test('sandbox override affects only verified Brazilian recipient and explicit test sender ID',()=>{
 const config={META_PHONE_NUMBER_ID:'123',META_TEST_PHONE_NUMBER_ID:'123',META_TEST_RECIPIENT:'5543991234567'};
 assert.equal(resolveMetaRecipient(config,'554391234567'),'5543991234567');
 assert.equal(resolveMetaRecipient(config,'5543991234567'),'5543991234567');
 assert.equal(resolveMetaRecipient(config,'554391234568'),'554391234568');
 assert.equal(resolveMetaRecipient({...config,META_PHONE_NUMBER_ID:'456'},'554391234567'),'554391234567');
 assert.equal(resolveMetaRecipient({},'554391234567'),'554391234567');
});

test('history reply is grounded in actual orders, including status and missing history',()=>{
 const requests=[{service_slug:'shelf',description:'Instalação de prateleira na parede',status:'pending_review'},{service_slug:'tv',description:'Instalação de TV',status:'completed'}];
 assert.match(decisionReply({intent:'history',service_slug:null},[],requests),/Instalação de prateleira na parede.*aguardando avaliação/);
 assert.match(decisionReply({intent:'history',service_slug:'tv'},[],requests),/Instalação de TV.*concluído/);
 assert.match(decisionReply({intent:'history',service_slug:'other'},[],requests),/Não encontrei/);
 assert.match(decisionReply({intent:'history'},[],[]),/Não encontrei/);
});
test('history query sends reply without creating an order or pausing the customer',async()=>{
 const s=memory();s.context=async()=>({catalog:[],history:[],requests:[{description:'Instalação de prateleira na parede',status:'pending_review'}]});
 await handle({...msg,text:'Qual foi o último serviço que solicitei?'},{},s,async()=>({intent:'history',service_slug:null,description:'consulta',reply:'invented'}),async(_c,_to,body)=>{assert.match(body,/prateleira/);return 'wamid.out';});
 assert.equal(s.requests.length,0);assert.equal((await s.customer()).human_handoff,false);assert.equal(s.state.status,'sent');
});
test('human handoff remains a support request and pauses the customer',async()=>{
 const s=memory();await handle(msg,{},s,async()=>({intent:'handoff',service_slug:null,description:'Solicitação humana',reply:''}),async()=>'wamid.out');
 assert.equal(s.requests[0].request_kind,'support');assert.equal((await s.customer()).human_handoff,true);
});
