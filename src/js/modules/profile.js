// modules/profile.js
const COR = ["#2563c9", "#0e8a9c", "#1f8a4c", "#6a4fb5", "#c2570f", "#b8346a"];
const first = (n) => String(n || "").trim().split(/\s+/)[0];
function defPerfil() {
  return { nome: "", cargo: "", email: "", tel: "", foto: "", tema: "auto", cor: "", valPad: 15, pagPad: "" };
}
function applyPerf() {
  const p = D.perfil, r = document.documentElement;
  p.tema && p.tema != "auto" ? r.dataset.theme = p.tema : delete r.dataset.theme;
  if (p.cor) {
    r.style.setProperty("--pri", p.cor);
    r.style.setProperty("--act", p.cor);
  } else {
    r.style.removeProperty("--pri");
    r.style.removeProperty("--act");
  }
  const hv = $("#hav");
  if (hv) hv.innerHTML = (p.foto ? `<img class="pfa" src="${p.foto}" alt="">` : `<span class="pfa">${esc((p.nome || "S")[0].toUpperCase())}</span>`) + `<span class="hn">${esc(first(p.nome)) || "Meu perfil"}</span>`;
}
document.addEventListener("click", (e) => {
  if (!e.target.closest("#headerTheme") || !ME) return;
  D.perfil.tema = getComputedStyle(document.documentElement).colorScheme === "dark" ? "light" : "dark";
  applyPerf();
  persist();
});
function showPerfil() {
  const p = D.perfil;
  $("#app").innerHTML = `<div class="pcover"><div class="pav">${p.foto ? `<img src="${p.foto}" alt="Foto de perfil">` : `<span>${esc((p.nome || "S")[0].toUpperCase())}</span>`}<label class="cam" title="Alterar foto"><input type="file" id="pfoto" accept="image/*" hidden>${'<svg viewBox="0 0 24 24">' + IC.cam + "</svg>"}</label></div>
  <div class="pid"><div class="pnm">${esc(p.nome) || "Seu nome"}</div><div class="pcg">${esc(p.cargo) || "Adicione seu cargo"}</div><div class="pch"><span>${IS_ADMIN ? "Administrador" : "Cliente"}</span><span>${esc(ME && ME.email)}</span></div></div></div>
  <div class="pgrid2"><div>
  <div class="card"><div class="ctt">Informações pessoais</div>
  <label>Nome completo<input data-p="nome" value="${esc(p.nome)}" autocomplete="name" placeholder="Seu nome"></label>
  <label>Cargo ou função<input data-p="cargo" value="${esc(p.cargo)}" placeholder="Ex.: Diretor comercial"></label>
  <label>E-mail<input data-p="email" type="email" inputmode="email" value="${esc(p.email)}" autocomplete="email" placeholder="voce@empresa.com"></label>
  <label>Telefone / WhatsApp<input data-p="tel" type="tel" inputmode="tel" value="${esc(p.tel)}" autocomplete="tel" placeholder="(00) 00000-0000"></label>
  <div class="row"><label class="btn-ic" style="margin:0"><input type="file" id="pfoto2" accept="image/*" hidden><svg viewBox="0 0 24 24">${IC.cam}</svg>${p.foto ? "Trocar foto" : "Adicionar foto"}</label>${p.foto ? '<button class="dg" data-a="pfrm">Remover foto</button>' : ""}</div></div>
  <div class="card"><div class="ctt">Preferências de orçamento</div>
  <div class="mut" style="margin:-6px 0 12px">Valores iniciais de todo novo orçamento.</div>
  <label>Validade padrão (dias)<input data-p="valPad" inputmode="numeric" value="${esc(p.valPad)}"></label>
  <label>Condição de pagamento padrão<input data-p="pagPad" value="${esc(p.pagPad)}" placeholder="Ex.: 50% entrada + 50% na entrega"></label></div></div><div>
  <div class="card"><div class="ctt">Aparência</div>
  <label>Tema</label><div class="seg">${[["auto", "Automático"], ["light", "Claro"], ["dark", "Escuro"]].map(([v, l]) => `<button data-a="ptema" data-v="${v}" class="${(p.tema || "auto") == v ? "on" : ""}">${l}</button>`).join("")}</div>
  <label>Cor de destaque</label><div class="sw"><button data-a="pcor" data-v="" class="${!p.cor ? "on" : ""}" style="background:linear-gradient(135deg,#0f2447,#1a4fa8)" aria-label="Padrão"></button>${COR.map((c) => `<button data-a="pcor" data-v="${c}" class="${p.cor == c ? "on" : ""}" style="background:${c}" aria-label="${c}"></button>`).join("")}</div></div>
  <div class="card"><div class="ctt">Dados e privacidade</div>
  <p style="margin-top:0">Seus dados ficam salvos <b>na nuvem, na sua conta</b>. Você também pode baixar um backup.</p><div class="row" style="margin-bottom:10px"><button data-a="pwreset">Alterar senha</button><button data-a="logout">Sair da conta</button></div>
  <div class="row"><button class="pri" data-a="exp">⬇ Baixar backup</button><button class="dg" data-a="wipe">${arm == "wipe" ? "Confirmar: apagar tudo" : "Apagar todos os dados"}</button></div></div></div></div>`;
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a;
  if (a == "ptema") {
    D.perfil.tema = b.dataset.v;
    persist();
    applyPerf();
    showPerfil();
  } else if (a == "pcor") {
    D.perfil.cor = b.dataset.v;
    persist();
    applyPerf();
    showPerfil();
  } else if (a == "pfrm") {
    D.perfil.foto = "";
    persist();
    applyPerf();
    showPerfil();
    toast("Foto removida");
  } else if (a == "wipe") {
    if (arm != "wipe") {
      arm = "wipe";
      showPerfil();
      return;
    }
    arm = null;
    try {
      localStorage.removeItem(KEY);
    } catch (e) {
    }
    D = { cat: [], orc: [], emp: defEmp(), perfil: defPerfil() };
    persist();
    applyPerf();
    tab = "home";
    render();
    toast("Dados apagados");
  }
});
document.addEventListener("change", async (ev) => {
  const t = ev.target;
  if (!/^pfoto/.test(t.id) || !t.files[0]) return;
  try {
    const du = await new Promise((ok, no) => {
      const f = new FileReader();
      f.onload = () => ok(f.result);
      f.onerror = no;
      f.readAsDataURL(t.files[0]);
    });
    const im = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = du;
    });
    const s = 256, cv = document.createElement("canvas");
    cv.width = cv.height = s;
    const k = Math.max(s / im.width, s / im.height), w = im.width * k, hh = im.height * k;
    cv.getContext("2d").drawImage(im, (s - w) / 2, (s - hh) / 2, w, hh);
    D.perfil.foto = cv.toDataURL("image/jpeg", 0.85);
    persist();
    applyPerf();
    showPerfil();
    toast("Foto atualizada ✓");
  } catch (e) {
    toast("Não foi possível usar esta imagem");
  }
});
