'use strict';
const {todayBahia,eligible,dueBills,safeEndpoint,payload,fingerprint}=require('./reminder-core.cjs');
const PROJECT='orbiz-facility',API='https://firestore.googleapis.com/v1/projects/'+PROJECT+'/databases/(default)/documents';
function decode(value){if('stringValue'in value)return value.stringValue;if('booleanValue'in value)return value.booleanValue;if('integerValue'in value)return Number(value.integerValue);if('timestampValue'in value)return value.timestampValue;return null;}
function row(document){return {...Object.fromEntries(Object.entries(document.fields||{}).map(([key,value])=>[key,decode(value)])),_name:document.name};}
async function run({env=process.env,fetchImpl=fetch,send,now=new Date(),dry=true}={}){
  if(!env.ORBIZ_FIREBASE_API_KEY||!env.ORBIZ_SENDER_EMAIL||!env.ORBIZ_SENDER_PASSWORD)throw Error('Configure as credenciais da conta técnica nas Secrets do GitHub.');
  const request=async(url,body,token)=>{const response=await fetchImpl(url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(20000)});if(response.status===404)return null;if(!response.ok)throw Error('Solicitação recusada (HTTP '+response.status+').');return response.json();};
  const auth=await request('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(env.ORBIZ_FIREBASE_API_KEY),{email:env.ORBIZ_SENDER_EMAIL,password:env.ORBIZ_SENDER_PASSWORD,returnSecureToken:true});
  const token=auth.idToken,read=async name=>{const value=await request(API+'/'+name,null,token);return value?row(value):null;};
  const actor=await read('users/'+encodeURIComponent(auth.localId));if(actor?.role!=='notificador'||actor.ativo!==true||actor.excluido===true)throw Error('Use exclusivamente a conta técnica de papel notificador, ativa.');
  const query=async collection=>{const values=await request(API+':runQuery',{structuredQuery:{from:[{collectionId:collection}],where:{fieldFilter:{field:{fieldPath:collection==='agendaBoletos'?'pago':'enabled'},op:'EQUAL',value:{booleanValue:collection!=='agendaBoletos'}}}}},token);return values.filter(r=>r.document).map(r=>row(r.document));};
  const bills=await query('agendaBoletos'),today=todayBahia(now),due=dueBills(bills,today);if(!due.length)return {due:0,eligible:0,sent:0};
  const subscriptions=await query('pushSubscriptions'),users=new Map();let recipientCount=0,sent=0,failures=0;
  for(const sub of subscriptions){
    if(!safeEndpoint(sub.endpoint)||sub.lastSentDay===today)continue;
    if(!users.has(sub.uid)){const user=await read('users/'+encodeURIComponent(sub.uid)),employee=user?.role==='cliente'?await read('pontoV3Funcionarios/'+encodeURIComponent(sub.uid)):null;users.set(sub.uid,{user,employee});}
    const record=users.get(sub.uid);if(!eligible(record.user,record.employee))continue;recipientCount++;if(dry)continue;
    if(!send)throw Error('Remetente Web Push ausente.');
    try{await send({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},payload(due.length));
      await request(API+':commit',{writes:[{update:{name:sub._name,fields:{lastSentDay:{stringValue:today}}},updateMask:{fieldPaths:['lastSentDay']},updateTransforms:[{fieldPath:'lastSentAt',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:true}}]},token);sent++;
    }catch(error){if([404,410].includes(error.statusCode))await request(API+':commit',{writes:[{delete:sub._name}]},token);else{failures++;console.error('Falha em um aparelho '+fingerprint(sub._name)+'. Código: '+(Number(error.statusCode)||'sem resposta'));}}
  }
  if(failures)throw Error('Há '+failures+' falha(s) de entrega. Verifique o estado do workflow; nenhuma credencial foi registrada.');
  return {due:due.length,eligible:recipientCount,sent};
}
if(require.main===module){
  const dry=!process.argv.includes('--send');
  (async()=>{let send;
    if(!dry){if(process.env.ORBIZ_NOTIFICACOES_ATIVAS!=='true')throw Error('Ative a variável do repositório somente depois da configuração e teste.');const webpush=require('web-push');webpush.setVapidDetails('https://orbiz-facility.web.app',process.env.ORBIZ_VAPID_PUBLIC_KEY,process.env.ORBIZ_VAPID_PRIVATE_KEY);send=(sub,body)=>webpush.sendNotification(sub,body,{TTL:86400,urgency:'normal',timeout:15000});}
    const result=await run({dry,send});console.log(JSON.stringify({modo:dry?'simulacao':'envio',...result}));
  })().catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports={run};
