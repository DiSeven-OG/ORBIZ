// ui/auth-events.js
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-g],[data-a]");
  if (!b || !FB) return;
  const g = b.dataset.g, a = b.dataset.a, { Au, auth, F, db } = FB;
  try {
    if (a == "logout") await Au.signOut(auth);
    else if (a == "pwreset") {
      await Au.sendPasswordResetEmail(auth, ME.email);
      toast("Link enviado para " + ME.email);
    } else if (a == "urole") {
      await F.updateDoc(F.doc(db, "users", b.dataset.id), { role: b.dataset.v == "admin" ? "cliente" : "admin" });
      showUsers();
    } else if (a == "uact") {
      await F.updateDoc(F.doc(db, "users", b.dataset.id), { ativo: b.dataset.v == "1" });
      showUsers();
    }
  } catch (e) {
    toast(em(e));
  }
});
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-g]");
  if (!b) return;
  const g = b.dataset.g, v = (id) => ($("#" + id) || {}).value || "";
  if (g.startsWith("v:")) return gate(g.slice(2));
  if (g == "eye") {
    const i = $("#" + b.dataset.for);
    i.type = i.type == "password" ? "text" : "password";
    b.textContent = i.type == "password" ? "Mostrar" : "Ocultar";
    return;
  }
  try {
    const { Au, auth, F, db } = await fb();
    b.disabled = true;
    if (g == "login") {
      let u = v("gu").trim();
      const p = v("gp");
      if (!u || !p) {
        b.disabled = false;
        return ge("Preencha usuário e senha.");
      }
      if (!u.includes("@")) u = u.toLowerCase() + "@" + ADMIN_DOMAIN;
      await Au.setPersistence(auth, $("#gr").checked ? Au.browserLocalPersistence : Au.browserSessionPersistence);
      await Au.signInWithEmailAndPassword(auth, u, p);
    } else if (g == "google") {
      await Au.setPersistence(auth, $("#gr").checked ? Au.browserLocalPersistence : Au.browserSessionPersistence);
      await Au.signInWithPopup(auth, new Au.GoogleAuthProvider());
    } else if (g == "reg") {
      const n = v("rn").trim(), e = v("re").trim(), p = v("rp");
      if (n.length < 2) {
        b.disabled = false;
        return ge("Informe seu nome.");
      }
      if (p.length < 8 || !/[A-Za-z]/.test(p) || !/\d/.test(p)) {
        b.disabled = false;
        return ge("A senha precisa ter 8+ caracteres, com letras e números.");
      }
      if (p !== v("rp2")) {
        b.disabled = false;
        return ge("As senhas não conferem.");
      }
      const c = await Au.createUserWithEmailAndPassword(auth, e, p);
      await Au.updateProfile(c.user, { displayName: n });
      await F.setDoc(F.doc(db, "users", c.user.uid), { nome: n, email: e, role: "cliente", ativo: true, criado: F.serverTimestamp() });
      await Au.sendEmailVerification(c.user);
    } else if (g == "reset") {
      const e = v("rse").trim();
      if (!e) {
        b.disabled = false;
        return ge("Informe seu e-mail.");
      }
      await Au.sendPasswordResetEmail(auth, e);
      ge("Se o e-mail estiver cadastrado, enviamos o link de redefinição.", 1);
    } else if (g == "resend") {
      await Au.sendEmailVerification(auth.currentUser);
      ge("E-mail reenviado.", 1);
      setTimeout(() => {
        b.disabled = false;
      }, 6e4);
      return;
    } else if (g == "check") {
      await Au.reload(auth.currentUser);
      if (!auth.currentUser.emailVerified) {
        b.disabled = false;
        return ge("Ainda não confirmado. Toque no link do e-mail primeiro.");
      }
      await auth.currentUser.getIdToken(true);
      await enter(auth.currentUser);
    } else if (g == "out") {
      await Au.signOut(auth);
    }
    b.disabled = false;
  } catch (e) {
    b.disabled = false;
    if (e && e.code == "config") gate("setup");
    else ge(em(e));
  }
});
