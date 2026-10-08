'use strict';
const path=require('node:path');const root=path.resolve(__dirname,'..');
if(process.env.GCLOUD_PROJECT!=='orbiz-seven'||!process.argv.slice(2).some(a=>['emulators:start','emulators:exec'].includes(a)))throw Error('Somente emuladores orbiz-seven');
// Fornece à CLI as configurações que ela normalmente tentaria buscar remotamente.
const config={projectId:'orbiz-seven',databaseURL:'http://127.0.0.1:9000?ns=orbiz-seven',storageBucket:'orbiz-seven.local',apiKey:'local-only',appId:'orbiz-local',authDomain:'127.0.0.1'};
const admin=require(require.resolve('firebase-tools/lib/emulator/adminSdkConfig.js', {paths: [root]}));
console.log('ORBIZ: configuração SDK dos emuladores carregada.');
admin.getProjectAdminSdkConfigOrCached=async project=>{if(project!=='orbiz-seven')throw Error('Projeto bloqueado');return config;};
const web=require(require.resolve('firebase-tools/lib/fetchWebSetup.js', {paths: [root]}));
web.fetchWebSetup=async()=>config;web.getCachedWebSetup=()=>config;
console.log('ORBIZ: iniciando CLI local, sem consulta de configuração remota.');
require(require.resolve('firebase-tools/lib/bin/firebase.js', {paths: [root]}));
