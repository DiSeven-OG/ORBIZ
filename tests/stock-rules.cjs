'use strict';const fs=require('node:fs'),a=require('node:assert/strict'),F=require('firebase/firestore'),{initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing'),{create}=require('../src/js/services/stock-api');
(async()=>{const env=await initializeTestEnvironment({projectId:'orbiz-seven',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync('firestore.rules','utf8')}}),admin='stock-admin-'+Date.now(),other=admin+'b',user=admin+'u';let checks=0;const no=async p=>{await assertFails(p);checks++;};try{await env.withSecurityRulesDisabled(async c=>{for(const [uid,role]of[[admin,'admin'],[other,'admin'],[user,'cliente']])await F.setDoc(F.doc(c.firestore(),'users',uid),{role,ativo:true});});const db=env.authenticatedContext(admin).firestore(),udb=env.authenticatedContext(user).firestore(),api=create(F,db,admin),data={nome:'Cabo HDMI',sku:'HDMI-01',categoria:'Cabos',unidade:'un',local:'Prateleira A',minimo:2,custo:20,quantidade:5,catalogoId:''};
const {id}=await api.change('','cadastro',data,'Inventário inicial',0);checks++;const ref=F.doc(db,'estoqueLoja',id);a.equal((await F.getDoc(ref)).data().quantidade,5);checks++;
await no(F.getDoc(F.doc(udb,'estoqueLoja',id)));await no(F.getDocs(F.collection(udb,'estoqueLoja')));await no(F.updateDoc(ref,{quantidade:100}));await no(F.deleteDoc(ref));
await api.change(id,'entrada',{quantidade:3},'Compra NF 123',1);checks++;await api.change(id,'saida',{quantidade:2},'Retirada instalação',2);checks++;a.equal((await F.getDoc(ref)).data().quantidade,6);checks++;
await a.rejects(api.change(id,'saida',{quantidade:7},'Retirada acima do saldo',3),/Saldo insuficiente/);checks++;
await api.change(id,'contagem',{quantidade:4},'Contagem física corrigida',3);checks++;const current=(await F.getDoc(ref)).data();await api.change(id,'edicao',{...current,nome:'Cabo HDMI 2m'},'Descrição conferida',4);checks++;a.equal((await F.getDoc(ref)).data().quantidade,4);checks++;
await a.rejects(api.change(id,'entrada',{quantidade:1},'Revisão desatualizada',4),/atualizado/);checks++;
const outcomes=await Promise.allSettled([api.change(id,'saida',{quantidade:3},'Instalação cliente A',5),create(F,env.authenticatedContext(other).firestore(),other).change(id,'saida',{quantidade:3},'Instalação cliente B',5)]);a.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);a.equal((await F.getDoc(ref)).data().quantidade,1);checks+=2;
const history=await api.history(id);a.equal(history.length,6);a.equal(history[0].antes.quantidade,4);a.equal(history[0].depois.quantidade,1);checks+=3;
await no(F.deleteDoc(F.doc(db,'estoqueMovimentos',id+'_1')));await no(F.updateDoc(F.doc(db,'estoqueMovimentos',id+'_1'),{motivo:'Ocultar motivo'}));await no(F.getDocs(F.collection(udb,'estoqueMovimentos')));
const latest=(await F.getDoc(ref)).data(),mid=id+'_7',after={...latest,quantidade:9,revision:7,movimentoId:mid,updatedAt:F.serverTimestamp(),autorUid:admin};const fake=F.writeBatch(db);fake.set(ref,after);fake.set(F.doc(db,'estoqueMovimentos',mid),{produtoId:id,tipo:'edicao',delta:8,revision:7,autorUid:admin,at:F.serverTimestamp(),motivo:'Fraude na edição',antes:latest,depois:after});await no(fake.commit());
const forged=F.writeBatch(db),bad={...latest,revision:7,movimentoId:mid,updatedAt:F.Timestamp.fromMillis(0),autorUid:admin};forged.set(ref,bad);forged.set(F.doc(db,'estoqueMovimentos',mid),{produtoId:id,tipo:'edicao',delta:0,revision:7,autorUid:admin,at:F.Timestamp.fromMillis(0),motivo:'Horário adulterado',antes:latest,depois:bad});await no(forged.commit());
await a.rejects(api.change(id,'edicao',{...latest,ativo:false},'Arquivo com saldo',6),/Zere/);checks++;await api.change(id,'contagem',{quantidade:0},'Saldo físico esgotado',6);checks++;const zero=(await F.getDoc(ref)).data();await api.change(id,'edicao',{...zero,ativo:false},'Produto descontinuado',7);checks++;await a.rejects(api.change(id,'entrada',{quantidade:1},'Entrada arquivada',8),/arquivado/);checks++;a.equal((await create(F,env.authenticatedContext(other).firestore(),other).list()).find(p=>p.id===id).ativo,false);checks++;
for(const [funcao,ativo,view,write] of [['supervisor_vendedor',true,true,true],['auxiliar_administrativo',true,true,true],['vendedor',true,true,true],['tecnico',true,true,false],['auxiliar',true,true,false],['supervisor_vendedor',false,false,false]]){
 const rid=admin+'-'+funcao+'-'+ativo;
 await env.withSecurityRulesDisabled(async c=>{await F.setDoc(F.doc(c.firestore(),'users',rid),{role:'cliente',ativo:true,nome:'Perfil teste'});await F.setDoc(F.doc(c.firestore(),'pontoV3Funcionarios',rid),{nome:'Perfil teste',funcao,ativo,revision:1});});
 const rdb=env.authenticatedContext(rid).firestore(),rApi=create(F,rdb,rid);
 if(view){await rApi.list();await rApi.history(id);checks+=2;}else{await no(F.getDocs(F.collection(rdb,'estoqueLoja')));await no(F.getDocs(F.collection(rdb,'estoqueMovimentos')));}
 if(write){const result=await rApi.change('','cadastro',{...data,quantidade:0},'Cadastro pelo perfil autorizado',0);checks++;await rApi.change(result.id,'edicao',{...data,ativo:false},'Arquivar produto zerado',1);checks++;}
 else{
  await no(rApi.change('','cadastro',{...data,quantidade:0},'Cadastro sem permissão',0));
  if(view){const readonly=(await F.getDoc(ref)).data();await no(rApi.change(id,'edicao',{...readonly,nome:'Alteração sem permissão'},'Tentativa por acesso direto',readonly.revision));}
  await no(F.updateDoc(F.doc(rdb,'pontoV3Funcionarios',rid),{funcao:'vendedor'}));
  await F.updateDoc(F.doc(rdb,'users',rid),{funcao:'vendedor'});
  await no(rApi.change('','cadastro',{...data,quantidade:0},'Função adulterada no perfil',0));
 }
}

const branded=await api.change('','cadastro',{...data,quantidade:0,marca:'JBL'},'Cadastro com marca',0);checks++;
const brandRef=F.doc(db,'estoqueLoja',branded.id);let brandBefore=(await F.getDoc(brandRef)).data();a.equal(brandBefore.marca,'JBL');checks++;
for(const marca of [7,{},'X'.repeat(81)]){const bid=branded.id+'_2',badBrand={...brandBefore,marca,revision:2,movimentoId:bid,updatedAt:F.serverTimestamp()};const batch=F.writeBatch(db);batch.set(brandRef,badBrand);batch.set(F.doc(db,'estoqueMovimentos',bid),{produtoId:branded.id,tipo:'edicao',delta:0,revision:2,autorUid:admin,at:F.serverTimestamp(),motivo:'Tentativa de marca inválida',antes:brandBefore,depois:badBrand});await no(batch.commit());}
await api.change(branded.id,'edicao',{...brandBefore,marca:'Bowers & Wilkins'},'Marca conferida',1);checks++;
a.equal((await F.getDoc(brandRef)).data().marca,'Bowers & Wilkins');checks++;
const legacyId=admin+'-legacy',legacy={...(await F.getDoc(brandRef)).data(),movimentoId:admin+'-legacy_2'};delete legacy.marca;
await env.withSecurityRulesDisabled(c=>F.setDoc(F.doc(c.firestore(),'estoqueLoja',legacyId),legacy));
await api.change(legacyId,'edicao',{...legacy,marca:'Marca adicionada'},'Marca em produto existente',2);checks++;
const upgraded=(await F.getDoc(F.doc(db,'estoqueLoja',legacyId))).data();a.equal(upgraded.quantidade,0);a.equal(upgraded.marca,'Marca adicionada');checks+=2;
await api.change(legacyId,'entrada',{quantidade:2},'Entrada preserva marca',3);checks++;a.equal((await F.getDoc(F.doc(db,'estoqueLoja',legacyId))).data().marca,'Marca adicionada');checks++;
// Os produtos de compatibilidade ficam arquivados, mantendo vazia a lista ativa para a regressão de navegador.
await api.change(branded.id,'edicao',{...(await F.getDoc(brandRef)).data(),ativo:false},'Arquivo do teste',2);
await api.change(legacyId,'contagem',{quantidade:0},'Encerrar teste legado',4);
await api.change(legacyId,'edicao',{...(await F.getDoc(F.doc(db,'estoqueLoja',legacyId))).data(),ativo:false},'Arquivo do teste legado',5);

console.log('PASS: '+checks+' verificações de estoque: cadastro/movimentos atômicos, saldo não negativo, concorrência, histórico imutável, relógio servidor, permissões e compartilhamento entre administradores.');
}finally{await env.cleanup();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
