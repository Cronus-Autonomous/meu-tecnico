import {SQSClient,SendMessageCommand} from '@aws-sdk/client-sqs';
import {config} from './config.mjs';
import {verifySignature,normalize,hash} from './core.mjs';
const sqs=new SQSClient({});
const res=(statusCode,body='')=>({statusCode,headers:{'Content-Type':'text/plain; charset=utf-8'},body});
export async function handler(event){
 try{
  const method=event.requestContext?.http?.method||event.httpMethod;
  if(event.rawPath==='/health')return res(200,'operational');
  const c=await config();
  if(method==='GET'){const q=event.queryStringParameters||{};return q['hub.mode']==='subscribe'&&q['hub.verify_token']===c.META_VERIFY_TOKEN?res(200,q['hub.challenge']||''):res(403,'Forbidden');}
  if(method!=='POST')return res(405,'Method not allowed');
  const raw=Buffer.from(event.body||'',event.isBase64Encoded?'base64':'utf8');
  if(raw.length>1000000)return res(413,'Payload too large');
  const sig=Object.entries(event.headers||{}).find(([k])=>k.toLowerCase()==='x-hub-signature-256')?.[1];
  if(!verifySignature(raw,sig,c.META_APP_SECRET))return res(403,'Forbidden');
  let body;try{body=JSON.parse(raw.toString('utf8'))}catch{return res(400,'Invalid JSON')}
  const messages=normalize(body,c.META_PHONE_NUMBER_ID);
  for(const m of messages)await sqs.send(new SendMessageCommand({QueueUrl:process.env.QUEUE_URL,MessageBody:JSON.stringify(m),MessageGroupId:hash(m.from),MessageDeduplicationId:hash(m.id)}));
  return res(200,'EVENT_RECEIVED');
 }catch(e){console.error('webhook failed',e?.name||'Error');return res(503,'Try again');}
}
