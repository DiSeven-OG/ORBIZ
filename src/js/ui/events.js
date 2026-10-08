// ui/events.js
document.addEventListener("click", async (ev) => {
  const row = ev.target.closest(".forn-row");
  if (row && !ev.target.closest("input,button,a")) {
    const cb = row.querySelector(".chk-item-forn");
    if (cb) {
      cb.checked = !cb.checked;
      const all = [...document.querySelectorAll(".chk-item-forn")];
      const h = $("#chk-todos-forn");
      if (h) h.checked = all.length > 0 && all.every((x) => x.checked);
    }
  }
  ;
  const b = ev.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a, id = b.dataset.id;
  if (!CAN_SALES && ["new", "open", "save", "pdf", "wa", "dup", "rm", "addc", "addx", "del", "cedit", "ccancel", "crmimg", "csave", "cdel", "cclear", "exp", "imp", "impgo", "impno", "wipe"].includes(a)) {
    toast("Sua função não permite operações de vendas.");
    return;
  }
  if (a == "tab") {
    tab = b.dataset.t;
    cur = null;
    ed = null;
    arm = null;
    cimg = "";
    pend = [];
    render();
  } else if (a == "new") {
    tab = "orc";
    cur = blank();
    render();
    scrollTo(0, 0);
  } else if (a == "open") {
    tab = "orc";
    cur = JSON.parse(JSON.stringify(D.orc.find((x) => x.id == id)));
    render();
    scrollTo(0, 0);
  } else if (a == "back") {
    cur = null;
    arm = null;
    render();
  } else if (a == "save") save();
  else if (a == "pdf") pdf();
  else if (a == "wa") wa();
  else if (a == "dup") {
    cur = { ...JSON.parse(JSON.stringify(cur)), id: null, numero: blank().numero, status: "Rascunho", criado: Date.now() };
    render();
    toast("Cópia criada — salve para guardar");
  } else if (a == "rm") {
    cur.itens.splice(+b.dataset.n, 1);
    items();
  } else if (a == "addc") {
    const c = D.cat.find((x) => x.id == id);
    if (!c) return;
    const la = cur.itens.length ? cur.itens[cur.itens.length - 1].amb : "";
    cur.itens.push({ nome: c.nome, qtd: 1, preco: c.preco, un: c.un || "un", img: c.img || "", amb: la || "", tipo: c.cat == "Mão de obra" ? "Serviço" : "Produto" });
    items();
    toast(c.nome + " adicionado ✓");
  } else if (a == "addx") {
    const la = cur.itens.length ? cur.itens[cur.itens.length - 1].amb : "";
    cur.itens.push({ nome: "", qtd: 1, preco: 0, un: "un", img: "", amb: la || "", tipo: "Produto" });
    items();
  } else if (a == "del") {
    if (arm != "o") {
      arm = "o";
      render();
      return;
    }
    D.orc = D.orc.filter((x) => x.id != cur.id);
    persist();
    cur = null;
    arm = null;
    render();
    toast("Orçamento excluído");
  } else if (a == "cedit") {
    ed = id;
    cimg = (D.cat.find((x) => x.id == id) || {}).img || "";
    showCat();
    scrollTo(0, 0);
  } else if (a == "ccancel") {
    ed = null;
    cimg = "";
    showCat();
  } else if (a == "crmimg") {
    cimg = "";
    prevImg();
  } else if (a == "impno") {
    pend = [];
    $("#impprev").innerHTML = "";
  } else if (a == "impgo") impGo();
  else if (a == "cclear") {
    if (arm != "clear") {
      arm = "clear";
      showCat();
      return;
    }
    arm = null;
    ed = null;
    D.cat = [];
    persist();
    showCat();
    toast("Catálogo limpo ✓");
  } else if (a == "cdel") {
    if (arm != id) {
      arm = id;
      fillCat();
      return;
    }
    arm = null;
    D.cat = D.cat.filter((x) => x.id != id);
    persist();
    fillCat();
  } else if (a == "csave") {
    const nome = $("#cn").value.trim();
    if (!nome) return toast("Informe o nome");
    const d = { nome, cat: $("#cc").value.trim() || "Outros", un: $("#cu").value.trim() || "un", preco: num($("#cp").value), img: cimg };
    const atual = ed ? D.cat.find((x) => x.id == ed) : null;
    if (atual?.centralId) {
      try {
        if (CAN_SALES) await salvarProdutoCentral(atual, d);
        else await salvarOverrideProduto(atual, d);
        const i = D.cat.findIndex((x) => x.id == ed);
        if (i >= 0) D.cat[i] = { ...D.cat[i], ...d };
        if (CAN_SALES) {
          const ci = CENTRAL_PRODUCTS.findIndex((x) => x.id == atual.centralId);
          if (ci >= 0) CENTRAL_PRODUCTS[ci] = { ...CENTRAL_PRODUCTS[ci], nome: d.nome, categoria: d.cat, unidade: d.un, preco: d.preco, img: d.img };
        }
      } catch (e) {
        toast("Não foi possível salvar o produto");
        return;
      }
    } else if (ed) {
      const i = D.cat.findIndex((x) => x.id == ed);
      if (i >= 0) D.cat[i] = { ...D.cat[i], ...d };
      if (CAN_SALES) {
        try {
          await salvarProdutoCentral({ ...atual, centralId: atual?.centralId || atual?.id }, d);
        } catch (e) {
          console.error(e);
          toast("Não foi possível publicar o produto: " + (e.code || "erro"));
          return;
        }
      }
    } else if (CAN_SALES) {
      try {
        const id2 = produtoCatalogoId(nome);
        await salvarProdutoCentral({ id: id2 }, d);
        D.cat.push({ id: id2, centralId: id2, ...d });
        CENTRAL_PRODUCTS.push({ id: id2, centralId: id2, ...d, categoria: d.cat, unidade: d.un });
      } catch (e) {
        toast("Não foi possível publicar o produto");
        return;
      }
    } else {
      D.cat.push({ id: uid(), ...d });
    }
    ed = null;
    cimg = "";
    await persist();
    showCat();
    toast(CAN_SALES ? "Produto publicado ✓" : "Produto salvo na sua conta ✓");
  } else if (a == "exp") {
    const nm = "studio-zhen-backup-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json";
    let dl = null;
    try {
      dl = await claude.use("downloads");
    } catch (e) {
    }
    if (dl) {
      try {
        await dl.save({ filename: nm, data: JSON.stringify(D) });
      } catch (e) {
      }
      return;
    }
    const u = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: "application/json" }));
    const l = document.createElement("a");
    l.href = u;
    l.download = "studio-zhen-backup-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json";
    l.click();
    setTimeout(() => URL.revokeObjectURL(u), 500);
  } else if (a == "imp") $("#bk").click();
});
document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id == "q") {
    q = t.value;
    return fillOrc();
  }
  if (t.id == "cq") return fillCat();
  if (t.id == "ps") return fillPick();
  if (t.dataset.p) {
    D.perfil[t.dataset.p] = t.dataset.p == "valPad" ? +t.value || 15 : t.value;
    clearTimeout(sv);
    sv = setTimeout(persist, 500);
    applyPerf();
    const n = $(".pnm"), g = $(".pcg");
    if (n) n.textContent = D.perfil.nome || "Seu nome";
    if (g) g.textContent = D.perfil.cargo || "Adicione seu cargo";
    return;
  }
  if (t.dataset.e) {
    D.emp[t.dataset.e] = t.value;
    clearTimeout(sv);
    sv = setTimeout(persist, 500);
    return;
  }
  if (!cur) return;
  if (t.dataset.f) {
    const f = t.dataset.f;
    cur[f] = f == "mo" || f == "desc" || f == "val" ? num(t.value) : t.value;
    tot();
  } else if (t.dataset.i) {
    const n = +t.dataset.i, i = cur.itens[n], k = t.dataset.k;
    i[k] = k == "nome" || k == "amb" || k == "tipo" || k == "un" ? t.value : num(t.value);
    if (k === "nome") itemSearch(t);
    const l = $("#lt" + n);
    if (l) l.textContent = brl(i.qtd * i.preco);
    tot();
  }
});
document.addEventListener("change", async (ev) => {
  const t = ev.target;
  if (t.classList.contains("chk-item-forn")) {
    const all = [...document.querySelectorAll(".chk-item-forn")];
    const h = $("#chk-todos-forn");
    if (h) h.checked = all.length > 0 && all.every((x) => x.checked);
    return;
  }
  if (t.id == "fs") {
    fs = t.value;
    return fillOrc();
  }
  if (t.id == "bk" && t.files[0]) {
    try {
      const x = JSON.parse(await t.files[0].text());
      if (!x.cat || !x.orc) throw 0;
      D = x;
      D.emp = Object.assign(defEmp(), D.emp || {});
      D.perfil = Object.assign(defPerfil(), D.perfil || {});
      persist();
      showCfg();
      toast("Backup restaurado ✓");
    } catch (e) {
      toast("Arquivo de backup inválido");
    }
    t.value = "";
    return;
  }
  if (t.id == "cimgf" && t.files[0]) {
    const f = t.files[0];
    t.value = "";
    cimg = await shrink(await new Promise((r) => {
      const fr = new FileReader();
      fr.onload = () => r(fr.result);
      fr.readAsDataURL(f);
    }));
    prevImg();
    return;
  }
  if (t.id == "imp" && t.files[0]) {
    const f = t.files[0];
    t.value = "";
    await impRead(f);
  }
});
