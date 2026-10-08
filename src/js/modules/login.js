// modules/login.js
function gate(v) {
  const pw = (id, lab, ac) => `<label>${lab}<div class="pw"><input id="${id}" type="password" autocomplete="${ac}" placeholder="••••••••"><button type="button" data-g="eye" data-for="${id}">Mostrar</button></div></label>`;
  const V = {
    login: `<p class="overline">SEU ESPAÇO DE TRABALHO</p><h1>Bem-vindo de volta.</h1><div class="gs">Entre na sua conta para continuar de onde parou.</div>
  <label>Usuário ou e-mail<input id="gu" autocomplete="username" autocapitalize="none" inputmode="email"></label>${pw("gp", "Senha", "current-password")}
  <label class="chk"><input id="gr" type="checkbox" checked> Manter conectado</label>
  <button class="pri" data-g="login">Entrar na minha conta →</button><div class="or">ou</div><button class="btn-ic" data-g="google">Continuar com Google</button>
  <div class="gf"><button class="lnk" data-g="v:reset">Esqueci minha senha</button><button class="lnk" data-g="v:reg">Criar conta</button></div>`,
    reg: `<h1>Criar conta</h1><div class="gs">Você receberá um e-mail para confirmar o cadastro.</div>
  <label>Nome completo<input id="rn" autocomplete="name"></label><label>E-mail<input id="re" type="email" inputmode="email" autocomplete="email" autocapitalize="none"></label>${pw("rp", "Senha (8+ caracteres, letras e números)", "new-password")}${pw("rp2", "Confirmar senha", "new-password")}
  <button class="pri" data-g="reg">Criar conta</button><div class="gf"><button class="lnk" data-g="v:login">← Já tenho conta</button></div>`,
    reset: `<h1>Recuperar senha</h1><div class="gs">Enviaremos um link para você criar uma nova senha.</div><label>E-mail<input id="rse" type="email" inputmode="email" autocomplete="email" autocapitalize="none"></label><button class="pri" data-g="reset">Enviar link</button><div class="gf"><button class="lnk" data-g="v:login">← Voltar</button></div>`,
    verify: `<h1>Confirme seu e-mail</h1><div class="gs">Enviamos um link de confirmação para <b>${esc(ME && ME.email)}</b>. Abra o e-mail, toque no link e volte aqui.</div><button class="pri" data-g="check">Já confirmei</button><div class="gf"><button class="lnk" data-g="resend">Reenviar e-mail</button><button class="lnk" data-g="out">Usar outra conta</button></div><div class="mut" style="text-align:center;margin-top:10px">Não chegou? Veja a caixa de spam.</div>`,
    blocked: `<h1>Conta bloqueada</h1><div class="gs">Seu acesso foi desativado pelo administrador.</div><button class="pri" data-g="out">Sair</button>`,
    setup: `<h1>Configurar o Firebase</h1><div class="gs">Cole as chaves do seu projeto em <b>FIREBASE_CONFIG</b> no arquivo index.html. O passo a passo está no LEIA-ME.</div>`
  };
  G().hidden = false;
  document.body.classList.add("locked");
  G().innerHTML = `<section class="login"><div class="login-left"><div class="login-brand"><div class="wordmark">orbiz<b>.</b></div><p>STUDIO ZHEN · SEU ESPAÇO DE TRABALHO</p></div><div class="hero-copy"><div class="eyebrow">Clareza para o seu dia a dia</div><h1>Seu negócio.<br><em>Mais organizado.</em></h1><p>Vendas, estoque e equipe conectados em um só lugar. Menos esforço para controlar. Mais espaço para crescer.</p><div class="hero-modules"><div class="module-row"><div class="module-icon">↗</div><div><b>Vendas & orçamentos</b><small>Do primeiro contato à aprovação.</small></div><span>↗</span></div><div class="module-row"><div class="module-icon">▤</div><div><b>Estoque da loja</b><small>Seus produtos. Seu saldo. Seu controle.</small></div><span>↗</span></div><div class="module-row"><div class="module-icon">◷</div><div><b>Ponto & equipe</b><small>Uma rotina mais simples e organizada.</small></div><span>↗</span></div></div></div><div class="login-foot"><span>Feito para sua rotina</span><span>Criado por Vitor Gabriel</span></div></div><div class="login-right"><div class="gbox login-form"><div class="wordmark mobile-wordmark">orbiz<b>.</b></div>${V[v]}</div><div class="login-bottom">Orbiz · Organização que acompanha você.</div></div></section>`;
}
