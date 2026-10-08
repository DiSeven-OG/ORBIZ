'use strict';
const fs=require('node:fs'),F=require('firebase/firestore');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {create}=require('../src/js/services/timeclock-api');
(async()=>{
 const env=await initializeTestEnvironment({projectId:'orbiz-seven',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync('firestore.rules','utf8')}});
 let checks=0;const ok=async p=>{await assertSucceeds(p);checks++;},no=async p=>{await assertFails(p);checks++;};
 const suffix=Date.now(),admin='permissions-admin-'+suffix;
 try{
  await env.withSecurityRulesDisabled(c=>F.setDoc(F.doc(c.firestore(),'users',admin),{role:'admin',ativo:true}));
  const adb=env.authenticatedContext(admin).firestore();
  for(const [funcao,activeUser,activeEmployee,sales] of [['admin',true,true,true],['vendedor',true,true,true],['supervisor_vendedor',true,true,true],['auxiliar_administrativo',true,true,false],['tecnico',true,true,false],['auxiliar',true,true,false],['vendedor',false,true,false],['supervisor_vendedor',true,false,false],['sem_cadastro',true,false,false]]){
   const uid='permissions-'+funcao+'-'+activeUser+'-'+activeEmployee+'-'+suffix;
   await env.withSecurityRulesDisabled(async c=>{
    const db=c.firestore();await F.setDoc(F.doc(db,'users',uid),{role:funcao==='admin'?'admin':'cliente',ativo:activeUser});
    if(funcao!=='sem_cadastro')await F.setDoc(F.doc(db,'pontoV3Funcionarios',uid),{nome:'Teste de permissão',funcao,ativo:activeEmployee,revision:1});
    await F.setDoc(F.doc(db,'users',uid,'data','orc'),{json:'[]'});
   });
   const db=env.authenticatedContext(uid).firestore(),check=sales?ok:no;
   await check(F.getDoc(F.doc(db,'users',uid,'data','orc')));
   await check(F.setDoc(F.doc(db,'users',uid,'data','orc'),{json:'[{"cliente":"Teste"}]'}));
   await check(F.setDoc(F.doc(db,'users',uid,'data','cat'),{json:'[]'}));
   await check(F.setDoc(F.doc(db,'users',uid,'produtoOverrides','item'),{preco:10}));
   for(const path of [['produtosCatalogo',uid],['fornecedores',uid],['fornecedores',uid,'produtos','item'],['marcas',uid]]){
    await check(F.setDoc(F.doc(db,...path),{nome:'Teste autorizado'}));
    await check(F.setDoc(F.doc(db,...path),{nome:'Edição autorizada'}));
    await check(F.deleteDoc(F.doc(db,...path)));
   }
   if(funcao!=='admin'){
    await no(F.updateDoc(F.doc(db,'users',uid),{role:'admin'}));
    await no(F.updateDoc(F.doc(db,'pontoV3Funcionarios',uid),{funcao:'supervisor_vendedor'}));
    // APIs reais com transações e auditoria válidas: vendedor/supervisor não viram administradores do Ponto.
    const api=create(F,db,uid);
    await no(api.call('salvarFuncionario',{uid,nome:'Tentativa de promoção',funcao:'supervisor_vendedor',ativo:true,motivo:'Tentativa não autorizada'}));
    await no(api.call('salvarUnidade',{id:'unidade1',lat:-12.97,lng:-38.5,raioMetros:100,motivo:'Tentativa não autorizada'}));
    if(activeUser){
     await ok(F.setDoc(F.doc(db,'users',uid),{funcao:'vendedor'},{merge:true}));
     if(!sales)await no(F.setDoc(F.doc(db,'users',uid,'data','orc'),{json:'[]'}));
     if(activeEmployee){
      const occurrence=F.doc(db,'pontoV3Ocorrencias',uid);
      await ok(F.setDoc(occurrence,{uid,epochDay:20730,tipo:'esquecimento',motivo:'Esqueci uma marcação do dia',status:'pendente',origem:'funcionario',createdAt:F.serverTimestamp(),adminUid:''}));
      await no(F.updateDoc(occurrence,{status:'aprovada',decisao:'Aprovação sem permissão',adminUid:uid,decididoEm:F.serverTimestamp()}));
      await ok(F.updateDoc(F.doc(adb,'pontoV3Ocorrencias',uid),{status:'aprovada',decisao:'Aprovação pelo administrador',adminUid:admin,decididoEm:F.serverTimestamp()}));
     }
    }
   }
  }
  console.log('PASS: '+checks+' verificações da matriz de vendas: orçamentos, catálogo, fornecedores, funções protegidas, contas inativas e administração exclusiva do Ponto.');
 }finally{await env.cleanup();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
