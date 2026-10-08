'use strict';
process.env.GCLOUD_PROJECT='orbiz-seven';process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8180';process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9199';
const {authApi}=require('./auth-local.cjs'),F=require('firebase/firestore'),{initializeTestEnvironment}=require('@firebase/rules-unit-testing');
async function main(){let input='';for await(const chunk of process.stdin){input+=chunk;if(input.length>4096)throw Error('Entrada inválida');}const d=JSON.parse(input);
if(typeof d.nome!=='string'||d.nome.trim().length<2||d.nome.length>120||typeof d.email!=='string'||!/^\S+@\S+\.\S+$/.test(d.email)||typeof d.password!=='string'||d.password.length<8||d.password.length>128)throw Error('Informe nome, e-mail e senha de 8 a 128 caracteres.');
const account=await authApi('create',{email:d.email,password:d.password,displayName:d.nome.trim(),emailVerified:true});
const env=await initializeTestEnvironment({projectId:'orbiz-seven',firestore:{host:'127.0.0.1',port:8180}});try{await env.withSecurityRulesDisabled(ctx=>F.setDoc(F.doc(ctx.firestore(),'users',account.localId),{nome:d.nome.trim(),email:d.email,role:'cliente',ativo:true,homologacaoLocal:true}));}finally{await env.cleanup();}
console.log('Conta cliente criada somente no emulador. UID: '+account.localId);console.log('Use este UID em Ponto > Administração > Salvar funcionário.');}
main().catch(e=>{console.error('Falha: '+e.message);process.exitCode=1;});
