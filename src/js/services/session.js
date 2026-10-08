// services/session.js
async function enter(u) {
  const { F, db } = FB;
  ME = u;
  const ref = F.doc(db, "users", u.uid);
  let s = await F.getDoc(ref);
  if (!s.exists()) {
    await F.setDoc(ref, { nome: u.displayName || "", email: u.email || "", role: "cliente", ativo: true, criado: F.serverTimestamp() });
    s = await F.getDoc(ref);
  }
  UP = s.data();
  IS_ADMIN = UP.role == "admin";
  if (UP.ativo === false) return gate("blocked");
  if (!u.emailVerified && !IS_ADMIN) return gate("verify");
  await startApp();
}
async function startApp() {
  if (typeof stockNav === "function") await stockNav();
  const { F, db } = FB, K = CAN_SALES ? ["cat", "orc", "perfil"] : CAN_STOCK_EDIT ? ["cat", "perfil"] : ["perfil"], nd = { cat: [], orc: [], emp: defEmp(), perfil: defPerfil() };
  nd.emp = Object.assign(defEmp(), UP && UP.empresa || {});
  await Promise.all(K.map(async (k) => {
    try {
      const s = await F.getDoc(F.doc(db, "users", ME.uid, "data", k));
      if (s.exists()) {
        try {
          nd[k] = JSON.parse(s.data().json);
        } catch (e) {
        }
      }
    } catch (e) {
      console.warn("Falha ao carregar dados " + k, e);
    }
  }));
  D = nd;
  D.emp = Object.assign(defEmp(), D.emp || {});
  D.perfil = Object.assign(defPerfil(), D.perfil || {});
  if (CAN_SALES || CAN_STOCK_EDIT) await carregarCatalogoCentral();
  if (!D.perfil.nome) D.perfil.nome = UP.nome || ME.displayName || "";
  if (!D.perfil.email) D.perfil.email = ME.email || "";
  SYNC = {};
  K.forEach((k) => SYNC[k] = JSON.stringify(D[k]));
  tab = "home";
  cur = null;
  applyPerf();
  const nu = $("#navusr");
  if (nu) nu.remove();
  if (IS_ADMIN) ($(".tabs .sbx") || $(".tabs")).insertAdjacentHTML($(".tabs .sbx") ? "beforebegin" : "beforeend", '<button id="navusr" data-a="tab" data-t="usr"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M17 5a3.5 3.5 0 010 7M19 15c2 .6 3 2.2 3 5"/></svg><span>Usuários</span></button>');
  G().hidden = true;
  document.body.classList.remove("locked");
  render();
}
persist = function() {
  clearTimeout(pt2);
  pt2 = setTimeout(cloudSave, 400);
  return true;
};
async function cloudSave() {
  if (!FB || !ME) return;
  const { F, db } = FB;
  const empJson = JSON.stringify(D.emp || {});
  if (CAN_SALES && empJson !== SYNC.emp) {
    try {
      await F.setDoc(F.doc(db, "users", ME.uid), { empresa: D.emp || {} }, { merge: true });
      SYNC.emp = empJson;
    } catch (e) {
      toast("Erro ao salvar os dados da empresa (" + (e.code || "") + ")");
    }
  }
  for (const k of CAN_SALES ? ["cat", "orc", "perfil"] : ["perfil"]) {
    const value = k === "cat" ? (D.cat || []).filter((x) => !x.centralId) : D[k];
    const s = JSON.stringify(value);
    if (s === SYNC[k]) continue;
    try {
      await F.setDoc(F.doc(db, "users", ME.uid, "data", k), { json: s, atualizado: F.serverTimestamp() });
      SYNC[k] = s;
    } catch (e) {
      toast("Erro ao salvar na nuvem (" + (e.code || "") + ")");
    }
  }
}
addEventListener("pagehide", () => {
  cloudSave();
});
