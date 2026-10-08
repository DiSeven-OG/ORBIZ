// core/bootstrap.js
async function boot() {
  G().addEventListener("keydown", (e) => {
    if (e.key == "Enter" && e.target.tagName == "INPUT") {
      const p = G().querySelector(".pri");
      p && p.click();
    }
  });
  try {
    await fb();
  } catch (e) {
    return gate("setup");
  }
  const { Au, auth } = FB;
  Au.onAuthStateChanged(auth, async (u) => {
    if (!u) {
      if (typeof stockReset === "function") stockReset();
      ME = null;
      UP = null;
      IS_ADMIN = false;
      CAN_SALES = false;
      CAN_STOCK_VIEW = false;
      CAN_STOCK_EDIT = false;
      cur = null;
      D = { cat: [], orc: [], emp: defEmp(), perfil: defPerfil() };
      applyPerf();
      return gate("login");
    }
    try {
      await enter(u);
    } catch (e) {
      console.error("Falha ao carregar sessão do usuário", e);
      gate("login");
      ge(e && e.code === "permission-denied" ? "Login autenticado, mas o Firestore recusou o acesso aos dados deste usuário." : em(e));
    }
  });
}
boot();
