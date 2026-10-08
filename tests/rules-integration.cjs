'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,getDoc,setDoc,updateDoc,collection,getDocs,query,where,deleteDoc}=require('firebase/firestore');
module.exports=async function rulesTest(){
 const env=await initializeTestEnvironment({projectId:'orbiz-seven',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync('firestore.rules','utf8')}});
 let checks=0;const ok=async p=>{await assertSucceeds(p);checks++;};const no=async p=>{await assertFails(p);checks++;};
 try{
  const suffix=Date.now().toString(),user='rules-user-'+suffix,admin='rules-admin-'+suffix,other='rules-other-'+suffix,newUser='rules-new-'+suffix;
  await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();for(const [id,role,ativo] of [[user,'cliente',true],[admin,'admin',true],[other,'cliente',false]])await setDoc(doc(db,'users',id),{role,ativo});for(const col of ['pontoDias','pontoAjustes','pontoOcorrencias','pontoFuncionarios','pontoCadastroLogs'])await setDoc(doc(db,col,col==='pontoFuncionarios'?user:'test-'+suffix),{uid:user,day:'2026-10-05',marcas:[]});await setDoc(doc(db,'pontoUnidades','unidade1'),{lat:0,lng:0});});
  const db=env.authenticatedContext(user).firestore(),adb=env.authenticatedContext(admin).firestore(),inactive=env.authenticatedContext(other).firestore(),anon=env.unauthenticatedContext().firestore(),fresh=env.authenticatedContext(newUser).firestore();
  await ok(getDoc(doc(db,'users',user)));await no(getDoc(doc(db,'users',admin)));await ok(getDoc(doc(adb,'users',user)));await no(getDoc(doc(inactive,'users',other)));await no(getDoc(doc(anon,'users',user)));
  await ok(getDoc(doc(fresh,'users',newUser)));await no(setDoc(doc(fresh,'users',newUser),{role:'admin',ativo:true}));await no(setDoc(doc(fresh,'users',newUser),{role:'cliente',ativo:false}));await ok(setDoc(doc(fresh,'users',newUser),{role:'cliente',ativo:true,nome:'Cliente novo'}));
  await no(updateDoc(doc(db,'users',user),{role:'admin'}));await no(updateDoc(doc(db,'users',user),{ativo:false}));await ok(updateDoc(doc(db,'users',user),{empresa:{nome:'Orbiz local'}}));await ok(updateDoc(doc(adb,'users',newUser),{ativo:false}));
  await no(setDoc(doc(db,'users',user,'data','orc'),{json:'[]'}));await no(getDoc(doc(adb,'users',user,'data','orc')));await no(setDoc(doc(db,'users',admin,'data','orc'),{json:'[]'}));await no(setDoc(doc(inactive,'users',other,'data','orc'),{json:'[]'}));
  await no(setDoc(doc(db,'users',user,'produtoOverrides','local'),{preco:10}));await no(setDoc(doc(db,'users',admin,'produtoOverrides','local'),{preco:10}));
  for(const col of ['produtosCatalogo','fornecedores','marcas']){await ok(setDoc(doc(adb,col,'local'),{nome:'Teste'}));await ok(getDoc(doc(db,col,'local')));await no(setDoc(doc(db,col,'local'),{nome:'Alteração'}));await no(getDoc(doc(inactive,col,'local')));await no(getDoc(doc(anon,col,'local')));}
  await ok(setDoc(doc(adb,'fornecedores','local','produtos','p'),{nome:'Produto'}));await ok(getDoc(doc(db,'fornecedores','local','produtos','p')));await no(setDoc(doc(db,'fornecedores','local','produtos','p'),{}));
  for(const col of ['pontoDias','pontoAjustes','pontoOcorrencias']){const id='test-'+suffix;await ok(getDoc(doc(db,col,id)));await ok(getDoc(doc(adb,col,id)));await no(getDoc(doc(inactive,col,id)));await no(setDoc(doc(adb,col,id),{uid:user}));await no(deleteDoc(doc(adb,col,id)));await ok(getDocs(query(collection(db,col),where('uid','==',user))));await no(getDocs(collection(db,col)));}
  await ok(getDoc(doc(db,'pontoFuncionarios',user)));await no(setDoc(doc(adb,'pontoFuncionarios',user),{}));await ok(getDoc(doc(db,'pontoUnidades','unidade1')));await no(setDoc(doc(adb,'pontoUnidades','unidade1'),{}));await no(getDoc(doc(db,'pontoCadastroLogs','test-'+suffix)));await ok(getDoc(doc(adb,'pontoCadastroLogs','test-'+suffix)));await no(setDoc(doc(adb,'pontoCadastroLogs','test-'+suffix),{}));await no(setDoc(doc(adb,'colecaoDesconhecida','x'),{}));
  assert(checks>=60);console.log('PASS: '+checks+' verificações de regras compiladas: módulos Orbiz, criação cliente, isolamento, bloqueio, privilégios e Ponto sem escrita direta.');
 }finally{await env.cleanup();}
};

