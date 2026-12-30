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

import {classify,showTyping} from '../src/ai.mjs';
const mediaConfig={META_PHONE_NUMBER_ID:'123',META_GRAPH_VERSION:'v25.0',META_ACCESS_TOKEN:'test-meta',OPENAI_API_KEY:'test-ai',OPENAI_MODEL:'gpt-4.1-mini'};
const emptyContext={catalog:[],history:[],requests:[]};
const modelResult=(reply='O que precisa reparar?')=>new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({intent:'reply',service_slug:null,reply,description:''})}]}]}));
test('image metadata permits Meta lookaside host and passes binary image to vision',async(t)=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  calls.push(String(url));
  if(calls.length===1){assert.match(String(url),/phone_number_id=123/);return new Response(JSON.stringify({url:'https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=42',file_size:'3',mime_type:'image/jpeg'}));}
  if(calls.length===2){assert.equal(init.headers.Authorization,'Bearer test-meta');assert.equal(init.redirect,'error');return new Response(Uint8Array.from([1,2,3]));}
  const body=JSON.parse(init.body);assert.equal(body.input[0].content[1].image_url,'data:image/jpeg;base64,AQID');return modelResult();
 });
 const d=await classify(mediaConfig,{type:'image',media_id:'42'},emptyContext);
 assert.equal(d.intent,'reply');assert.equal(calls.length,3);
});
test('media URL on unapproved host is blocked without pausing the customer',async(t)=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response(JSON.stringify({url:'https://lookaside.fbsbx.com.evil.test/file',file_size:3,mime_type:'image/jpeg'}));});
 const s=memory();await handle({...msg,type:'image',media_id:'42'},mediaConfig,s,classify,async(_c,_to,body)=>{assert.match(body,/reenviá-la/);return 'wamid.out';},async()=>{});
 assert.equal(calls,1);assert.equal(s.requests.length,0);assert.equal((await s.customer()).human_handoff,false);assert.equal(s.state.status,'sent');
});
test('WhatsApp audio is sent to transcription as OGG and transcript is classified',async(t)=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  calls++;
  if(calls===1)return new Response(JSON.stringify({url:'https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=42',file_size:3,mime_type:'audio/ogg; codecs=opus'}));
  if(calls===2)return new Response(Uint8Array.from([1,2,3]));
  if(calls===3){assert.match(String(url),/audio\/transcriptions$/);assert.equal(init.body.get('file').name,'audio.ogg');assert.equal(init.body.get('model'),'gpt-transcribe');return new Response(JSON.stringify({text:'Instalar suporte de TV'}));}
  assert.match(JSON.parse(init.body).input[0].content[1].text,/Instalar suporte de TV/);return modelResult();
 });
 assert.equal((await classify(mediaConfig,{type:'audio',media_id:'42'},emptyContext)).intent,'reply');assert.equal(calls,4);
});
test('image model failure returns a recoverable media reply',async(t)=>{
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;if(calls===1)return new Response(JSON.stringify({url:'https://lookaside.fbsbx.com/media',file_size:3,mime_type:'image/png'}));if(calls===2)return new Response(Uint8Array.from([1,2,3]));return new Response(JSON.stringify({error:{code:'invalid_request_error'}}),{status:400});});
 const d=await classify(mediaConfig,{type:'image',media_id:'42'},emptyContext);assert.equal(d.intent,'reply');assert.match(d.reply,/foto/);
});
test('typing uses native read receipt and failure does not stop processing',async(t)=>{
 let calls=0;t.mock.method(globalThis,'fetch',async(url,init)=>{calls++;assert.match(String(url),/123\/messages$/);assert.deepEqual(JSON.parse(init.body),{messaging_product:'whatsapp',status:'read',message_id:msg.id,typing_indicator:{type:'text'}});return new Response(JSON.stringify({error:{code:190}}),{status:400});});
 const s=memory();await handle(msg,mediaConfig,s,infer,async()=>'wamid.out',showTyping);
 assert.equal(calls,1);assert.equal(s.state.status,'sent');assert.equal((await s.customer()).human_handoff,false);
});
test('typing is not triggered for paused or duplicate messages',async()=>{
 let calls=0;const typing=async()=>{calls++;};
 await handle(msg,{},memory('received',true),infer,async()=>'x',typing);
 await handle(msg,{},memory('sent'),infer,async()=>'x',typing);
 assert.equal(calls,0);
});

test('new quotes are service-specific while unconfigured prices stay unquoted',()=>{
 const d={intent:'quote',service_slug:'instalacao-de-suporte-tv',reply:'Qual o tamanho da TV?'};
 const catalog=[{slug:d.service_slug,name:'Instalação de TV',active:false,qualification:'manual'}];
 const answer=decisionReply(d,catalog);assert.match(answer,/Instalação de TV/);assert.match(answer,/Qual o tamanho/);assert.doesNotMatch(answer,/R\$/);
 assert.doesNotMatch(decisionReply({...d,reply:'R$ 100,00, tudo bem?'},catalog),/R\$/);
});
test('followup saves details to an owned pending request, never creates duplicate',async()=>{
 const s=memory();const existing={id:'req-1',service_slug:'instalacao-de-suporte-tv',description:'Instalação de TV',status:'pending_review'};
 s.context=async()=>({catalog:[],history:[],requests:[existing]});let saved=0;
 s.supplement=async(c,r,detail)=>{assert.equal(c,'c');assert.equal(r.id,'req-1');assert.match(detail,/55 polegadas/);saved++;return true;};
 const m={...msg,text:'A televisão tem 55 polegadas. Isso altera o orçamento?'};
 await handle(m,{},s,async()=>({intent:'followup',request_id:'req-1',service_slug:existing.service_slug,reply:'O tamanho e peso da TV podem influenciar. Qual o tipo de parede?',description:'TV de 55 polegadas'}),async(_c,_to,body)=>{assert.match(body,/tamanho e peso/);return 'wamid.out';});
 await handle(m,{},s,infer,async()=>'duplicate');
 assert.equal(saved,1);assert.equal(s.requests.length,0);
});
test('followup rejects unknown request ID and does not create a request',async()=>{
 const s=memory();s.supplement=async()=>{throw Error('unexpected update');};
 await handle(msg,{},s,async()=>({intent:'followup',request_id:'other-customer',service_slug:null,reply:'Já registrei',description:'x'}),async(_c,_to,body)=>{assert.match(body,/pedido correto/);return 'wamid.out';});
 assert.equal(s.requests.length,0);
});
test('media understanding is retained as redacted text in message history',async()=>{
 const s=memory();
 await handle({...msg,type:'audio',text:''},{},s,async()=>({intent:'reply',service_slug:null,reply:'Qual o tipo de parede?',description:'TV',mediaContext:'Instalar suporte de TV'}),async()=>'wamid.out');
 assert.equal(s.state.body,'Instalar suporte de TV');
});
test('photo without caption does not create a quote even if model infers one',async(t)=>{
 let n=0;t.mock.method(globalThis,'fetch',async()=>{n++;if(n===1)return new Response(JSON.stringify({url:'https://lookaside.fbsbx.com/media',file_size:3,mime_type:'image/jpeg'}));if(n===2)return new Response(Uint8Array.from([1,2,3]));return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({intent:'quote',service_slug:'encanador',request_id:null,description:'Cano enferrujado com vazamento',reply:'Parece haver vazamento no cano. Está vazando constantemente?'})}]}]}));});
 const s=memory();s.context=async()=>({catalog:[{slug:'encanador'}],history:[],requests:[]});
 await handle({...msg,type:'image',text:'',media_id:'42'},mediaConfig,s,classify,async(_c,_to,body)=>{assert.match(body,/vazamento/);return 'wamid.out';},async()=>{});
 assert.equal(s.requests.length,0);assert.match(s.state.body,/enferrujado/);
});
