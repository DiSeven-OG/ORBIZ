'use strict';
const {authApi,guard}=require('./auth-local.cjs');const F=require('firebase/firestore');const {initializeTestEnvironment}=require('@firebase/rules-unit-testing');const {create}=require('../src/js/services/timeclock-api');
async function main(){guard();const env=await initializeTestEnvironment({projectId:'orbiz-seven',firestore:{host:'127.0.0.1',port:8180}});
 try{
 for(const [uid,email,role,nome] of [['homolog-admin','admin@orbiz.local','admin','Administrador local'],['homolog-employee','funcionario@orbiz.local','cliente','Funcionário de teste'],['homolog-supervisor','supervisor@orbiz.local','cliente','Supervisor de teste'],['homolog-auxadmin','auxadmin@orbiz.local','cliente','Auxiliar administrativo de teste'],['homolog-vendedor','vendedor@orbiz.local','cliente','Vendedor de teste'],['homolog-tecnico','tecnico@orbiz.local','cliente','Técnico de teste']]){
 await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore(),ref=F.doc(db,'users',uid),old=await F.getDoc(ref);if(old.exists()&&old.data().demoLocal!==true)throw Error('Perfil existente sem marcador demoLocal');
 const found=await authApi('lookup',{localId:[uid]});if(found.users?.length&&!old.exists())throw Error('Conta existente sem perfil demonstrativo');
 if(!found.users?.length){await authApi('create',{localId:uid,email,password:'OrbizLocal123!',displayName:nome,emailVerified:true});}
 if(!old.exists())await F.setDoc(ref,{nome,email,role,ativo:true,demoLocal:true});});
 }
 const api=create(F,env.authenticatedContext('homolog-admin').firestore(),'homolog-admin');
 const adb=env.authenticatedContext('homolog-admin').firestore();if(!(await F.getDoc(F.doc(adb,'pontoV3Funcionarios','homolog-employee'))).exists())await api.call('salvarFuncionario',{uid:'homolog-employee',nome:'Funcionário de teste',funcao:'auxiliar',ativo:true,motivo:'Cadastro demonstrativo auditado'});
 for(const [uid,nome,funcao]of[['homolog-supervisor','Supervisor de teste','supervisor_vendedor'],['homolog-auxadmin','Auxiliar administrativo de teste','auxiliar_administrativo'],['homolog-vendedor','Vendedor de teste','vendedor'],['homolog-tecnico','Técnico de teste','tecnico']])if(!(await F.getDoc(F.doc(adb,'pontoV3Funcionarios',uid))).exists())await api.call('salvarFuncionario',{uid,nome,funcao,ativo:true,motivo:'Cadastro demonstrativo auditado'});
 for(const id of ['unidade1','unidade2'])if(!(await F.getDoc(F.doc(adb,'pontoV3Unidades',id))).exists())await api.call('salvarUnidade',{id,lat:-12.97,lng:-38.5,raioMetros:100,motivo:'Unidade demonstrativa auditada'});
 console.log('PASS: demonstração Spark preparada em Auth e Firestore locais, cadastros com Rules e auditoria.');
 }finally{await env.cleanup();}
}main().catch(e=>{console.error(e.stack);process.exitCode=1;});
