'use strict';
function guard(){if(process.env.GCLOUD_PROJECT!=='orbiz-seven'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9199'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8180')throw Error('Apenas emuladores locais orbiz-seven');}
async function authApi(action,data,admin=true){guard();const url='http://127.0.0.1:9199/identitytoolkit.googleapis.com/v1/'+(admin?'projects/orbiz-seven/':'')+'accounts'+(action==='create'?'':':'+action)+'?key=local-only';const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{})},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});const result=await r.json();if(!r.ok)throw Error(result.error?.message||'Falha Auth local');return result;}
module.exports={guard,authApi};
