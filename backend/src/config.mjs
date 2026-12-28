import {SecretsManagerClient,GetSecretValueCommand} from '@aws-sdk/client-secrets-manager';
let cache;
export async function config(){
 if(cache)return cache;
 const arn=process.env.SECRET_ARN;
 if(!arn)throw Error('SECRET_ARN not configured');
 const data=await new SecretsManagerClient({}).send(new GetSecretValueCommand({SecretId:arn}));
 const c=JSON.parse(data.SecretString||'{}');
 for(const k of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','META_APP_SECRET','META_VERIFY_TOKEN','META_PHONE_NUMBER_ID','META_ACCESS_TOKEN','META_GRAPH_VERSION','OPENAI_API_KEY','OPENAI_MODEL'])if(typeof c[k]!=='string'||!c[k])throw Error('Missing config: '+k);
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.SUPABASE_URL)||!/^v\d+\.\d+$/.test(c.META_GRAPH_VERSION))throw Error('Invalid provider endpoint');
 cache=c;return c;
}
