'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),F=require('firebase/firestore');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {create}=require('../src/js/services/timeclock-api');
const C=require('../src/js/core/timeclock');
async function main(){
 const env=await initializeTestEnvironment({projectId:'orbiz-seven',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync('firestore.rules','utf8')}});let checks=0;
 const ok=async p=>{const r=await assertSucceeds(p);checks++;return r;},no=async p=>{await assertFails(p);checks++;};
 const apiNo=async p=>{await assert.rejects(p,e=>e.code==='permission-denied'||/Sequência inválida|GPS obrigatório|Jornada já encerrada|Ocorrência não está pendente/.test(e.message));checks++;};
 try{
 await env.withSecurityRulesDisabled(async ctx=>{for(const [uid,role]of[['spark-admin','admin'],['spark-employee','cliente'],['spark-other','cliente']])await F.setDoc(F.doc(ctx.firestore(),'users',uid),{role,ativo:true});});
 const a=env.authenticatedContext('spark-admin').firestore(),e=env.authenticatedContext('spark-employee').firestore(),o=env.authenticatedContext('spark-other').firestore(),anon=env.unauthenticatedContext().firestore(),admin=create(F,a,'spark-admin'),emp=create(F,e,'spark-employee');
 await no(F.setDoc(F.doc(e,'pontoV3Funcionarios','spark-employee'),{nome:'Teste',funcao:'auxiliar',ativo:true}));
 await ok(admin.call('salvarFuncionario',{uid:'spark-employee',nome:'Funcionário Spark',funcao:'auxiliar',ativo:true,motivo:'Cadastro para testar segurança'}));
 await ok(admin.call('salvarUnidade',{id:'unidade2',lat:-12.97,lng:-38.5,raioMetros:100,motivo:'GPS validado para homologação'}));
 await no(F.updateDoc(F.doc(a,'pontoV3Unidades','unidade2'),{raioMetros:999}));
 const clock=await ok(emp.call('relogio')),day=clock.epochDay;
 await no(F.setDoc(F.doc(e,'pontoV3Relogio','spark-employee'),{at:F.Timestamp.fromMillis(0)}));
 await no(F.getDoc(F.doc(anon,'pontoV3Funcionarios','spark-employee')));
 const gps={lat:-12.97,lng:-38.5,accuracy:10};
 if(C.plan('auxiliar',day).week===0)throw Error('Execute suíte de jornada real em dia útil; fixture domingo será testada isoladamente');
 const plan=C.plan('auxiliar',day);
 await apiNo(emp.call('registrarPonto',{tipo:'saida',gps}));
 await no(emp.call('registrarPonto',{tipo:'entrada',gps:{...gps,lat:0}}));
 await apiNo(emp.call('registrarPonto',{tipo:'entrada',gps:{...gps,accuracy:51}}));
 for(const tipo of plan.types){await ok(emp.call('registrarPonto',{tipo,gps}));await apiNo(emp.call('registrarPonto',{tipo,gps}));}
 const did='spark-employee_'+day,dr=F.doc(e,'pontoV3Dias',did),raw=F.doc(e,'pontoV3Marcacoes',did+'_1');
 await no(F.updateDoc(raw,{tipo:'saida'}));await no(F.deleteDoc(raw));await no(F.deleteDoc(F.doc(a,'pontoV3Marcacoes',did+'_1')));
 await no(F.updateDoc(dr,{expectedMinutes:0}));await no(F.getDoc(F.doc(o,'pontoV3Dias',did)));await no(F.getDocs(F.collection(e,'pontoV3Dias')));
 const snap=await F.getDoc(dr);assert.equal(snap.data().count,plan.types.length);
 const oc=await ok(emp.call('solicitarOcorrencia',{dia:C.dayString(day),tipo:'atraso',motivo:'Solicitação válida de ocorrência'}));
 await no(emp.call('tratarOcorrencia',{id:oc.id,status:'aprovada',motivo:'Tentativa de decisão sem privilégio'}));
 await ok(admin.call('tratarOcorrencia',{id:oc.id,status:'aprovada',motivo:'Aprovação auditada pelo administrador'}));
 await apiNo(admin.call('tratarOcorrencia',{id:oc.id,status:'rejeitada',motivo:'Não pode decidir duas vezes'}));
 await no(F.updateDoc(F.doc(a,'pontoV3Ocorrencias',oc.id),{uid:'spark-other'}));
 const report=await ok(emp.call('gerarRelatorio',{uid:'spark-employee',inicio:C.dayString(day),fim:C.dayString(day)}));assert.equal(report.rows[0].marcas.length,plan.types.length);
 await no(create(F,o,'spark-other').call('gerarRelatorio',{uid:'spark-employee',inicio:C.dayString(day),fim:C.dayString(day)}));
 console.log('PASS: '+checks+' verificações Spark iniciais: Rules compiladas, Auth/roles, cadastros atômicos, GPS, sequência, horários, imutabilidade, decisões e relatórios.');
 }finally{await env.cleanup();}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
