'use strict';const fs=require('node:fs'),a=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const exe=process.env.ORBIZ_BROWSER_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
 const b=await chromium.launch({...(exe?{executablePath:exe}:{}),headless:true});
 try{
  for(const [email,sales,edit,admin] of [['admin@orbiz.local',true,true,true],['supervisor@orbiz.local',true,true,false],['vendedor@orbiz.local',true,true,false],['auxadmin@orbiz.local',false,true,false],['tecnico@orbiz.local',false,false,false],['funcionario@orbiz.local',false,false,false]]){
   const ctx=await b.newContext(),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>{const u=new URL(r.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)&&u.protocol==='http:'?r.continue():r.abort();});
   await p.goto('http://127.0.0.1:5100');await p.locator('#gu').fill(email);await p.locator('#gp').fill('OrbizLocal123!');await p.locator('[data-g=login]').click();await p.locator('#gate').waitFor({state:'hidden'});
   for(const t of ['orc','cat'])a.equal(await p.locator('nav [data-t='+t+']').isVisible(),sales,email+' '+t);
   await p.locator('#hav').click();a.equal(await p.locator('#accountItems [data-t=cfg]').isVisible(),sales);a.equal(await p.locator('#navusr').isVisible(),admin);await p.locator('#accountClose').click();
   if(sales){
    await p.locator('nav [data-t=cat]').click();await p.locator('#clist .li').first().waitFor();
    await p.locator('#cn').fill('Catálogo publicado por '+email);await p.locator('#cp').fill('25');await p.locator('[data-a=csave]').click();
    await p.waitForFunction(name=>D.cat.some(x=>x.nome===name&&x.centralId),'Catálogo publicado por '+email);
    await p.locator('nav [data-t=orc]').click();await p.locator('[data-a=new]').first().click();
    await p.locator('[data-f=cliente]').fill('Orçamento autorizado '+email);
    await p.locator('[data-a=addx]').click();await p.locator('#its [data-k=nome]').fill('Produto avulso');await p.locator('#fab [data-a=save]').click();
    await p.waitForFunction(name=>D.orc.some(x=>x.cliente===name),'Orçamento autorizado '+email);
   }else{
    await p.evaluate(()=>{tab='orc';render();});a.equal(await p.locator('[data-a=new]').count(),0);
    a.equal(await p.evaluate(async()=>{try{await FB.F.setDoc(FB.F.doc(FB.db,'users',ME.uid,'data','orc'),{json:'[]'});return 'allowed';}catch(e){return e.code;}}),'permission-denied');
   }
   const stock=p.locator('nav [data-t=stock]');a(await stock.isVisible());await stock.click();await p.locator('#stockSearch').waitFor();
   await p.locator('[data-stock=history]').first().click();await p.locator('#stockHistory details summary').first().waitFor();
   if(edit){
    await p.locator('[data-stock=new]').click();await p.locator('#stockEdit [name=nome]').fill('Produto teste '+email);await p.locator('#stockEdit [name=quantidade]').fill('1');await p.locator('#stockEdit [name=motivo]').fill('Cadastro pelo perfil autorizado');await p.locator('#stockEdit [type=submit]').click();await p.getByText('Estoque atualizado com histórico.',{exact:true}).waitFor();
   }else{
    a.equal(await p.locator('[data-stock=new],[data-stock=edit],[data-stock=entrada],[data-stock=saida],[data-stock=contagem]').count(),0);
    a.equal(await p.evaluate(async()=>{try{await stockApi().change('','cadastro',{nome:'Tentativa direta',sku:'',categoria:'',unidade:'un',local:'',minimo:0,custo:0,quantidade:0},'Sem permissão para cadastro',0);return 'allowed';}catch(e){return e.code;}}),'permission-denied');
    await p.setViewportSize({width:390,height:844});a(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await p.screenshot({path:'test-evidence/estoque-consulta-'+email.split('@')[0]+'-v4.png',fullPage:true});
   }
   await p.locator('nav [data-t=ponto]').click();await p.locator('#pontoReportForm').waitFor();
   a.equal(await p.locator('#pontoEmployee').isVisible(),admin);a.equal(await p.locator('#pontoDecision').isVisible(),admin);
   a.equal(await p.locator('#pontoOccurrence').isVisible(),true);
   a.deepEqual(errors,[],email);await ctx.close();
  }
  console.log('PASS: navegador nos seis perfis: vendas/catálogo, estoque com edição ou somente consulta, consulta móvel e administração do Ponto exclusiva do administrador.');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
