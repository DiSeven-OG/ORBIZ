'use strict';
const crypto=require('node:crypto');
const todayBahia=date=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bahia',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
function eligible(user,employee){return user?.ativo===true&&user.excluido!==true&&(user.role==='admin'||user.role==='cliente'&&employee?.ativo===true&&['vendedor','auxiliar_administrativo'].includes(employee.funcao));}
function dueBills(bills,today){const limit=Date.parse(today+'T00:00:00Z')+3*86400000;return bills.filter(b=>b.pago===false&&Number.isFinite(Date.parse(b.vencimento))&&Date.parse(b.vencimento.slice(0,10)+'T00:00:00Z')<=limit);}
function safeEndpoint(endpoint){try{const url=new URL(endpoint),host=url.hostname;return url.protocol==='https:'&&!url.username&&!url.password&&(host==='fcm.googleapis.com'||host==='web.push.apple.com'||host.endsWith('.push.services.mozilla.com')||host.endsWith('.notify.windows.com'));}catch{return false;}}
function payload(count){return JSON.stringify({title:'Orbiz · Boletos',body:count===1?'Há um boleto próximo do vencimento ou vencido. Abra o Orbiz para conferir.':'Há '+count+' boletos próximos do vencimento ou vencidos. Abra o Orbiz para conferir.',url:'/?agenda=boletos'});}
const fingerprint=value=>crypto.createHash('sha256').update(value).digest('hex').slice(0,12);
module.exports={todayBahia,eligible,dueBills,safeEndpoint,payload,fingerprint};
