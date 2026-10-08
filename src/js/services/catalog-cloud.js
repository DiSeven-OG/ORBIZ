// services/catalog-cloud.js
async function carregarCatalogoCentral() {
  if (!FB || !ME) return;
  const { F, db } = FB;
  try {
    const [ps, os] = await Promise.all([
      F.getDocs(F.collection(db, "produtosCatalogo")),
      F.getDocs(F.collection(db, "users", ME.uid, "produtoOverrides"))
    ]);
    const centraisFirestore = ps.docs.map((d) => ({ id: d.id, centralId: d.id, ...d.data() || {} }));
    let baseCatalogo = [];
    try {
      const resp = await fetch("./catalogo_studio_zhen.csv", { cache: "no-store" });
      if (resp.ok) {
        const csv = await resp.text();
        const itens = parseFornecedorCsv(csv) || [];
        baseCatalogo = itens.map((p, idx) => ({ id: produtoCatalogoId(p.nome), centralId: produtoCatalogoId(p.nome), ...p, ordem: idx + 1 }));
      }
    } catch (e) {
      console.warn("Catálogo base local indisponível", e);
    }
    const porId = new Map(baseCatalogo.map((x) => [x.id, x]));
    centraisFirestore.forEach((x) => porId.set(x.id, { ...porId.get(x.id) || {}, ...x, centralId: x.id, id: x.id }));
    CENTRAL_PRODUCTS = Array.from(porId.values());
    USER_OVERRIDES = {};
    os.docs.forEach((d) => USER_OVERRIDES[d.id] = d.data() || {});
    const locais = (D.cat || []).filter((c) => !c.centralId);
    const centrais = CENTRAL_PRODUCTS.map((base) => {
      const ov = USER_OVERRIDES[base.id] || {};
      return {
        ...base,
        ...ov,
        centralId: base.id,
        id: base.id,
        nome: ov.nome ?? base.nome,
        cat: ov.cat ?? base.categoria ?? "Outros",
        un: ov.un ?? base.unidade ?? "un",
        preco: ov.preco ?? base.preco ?? 0,
        img: ov.img ?? base.img ?? "",
        fornecedorCnpj: base.fornecedorCnpj || "",
        fornecedorNome: base.fornecedorNome || base.fornecedor || ""
      };
    });
    D.cat = [...centrais, ...locais.filter((c) => !CENTRAL_PRODUCTS.some((x) => String(x.nome || "").trim().toLowerCase() === String(c.nome || "").trim().toLowerCase()))];
  } catch (e) {
    console.warn("Falha ao carregar catálogo central", e);
  }
}
async function salvarOverrideProduto(c, d) {
  if (!FB || !ME || !c?.centralId) return;
  const { F, db } = FB, base = CENTRAL_PRODUCTS.find((x) => x.id === c.centralId) || {};
  const ov = {};
  for (const k of ["nome", "cat", "un", "preco", "img"]) if (d[k] !== void 0 && d[k] !== base[k] && d[k] !== base.categoria && d[k] !== base.unidade) ov[k] = d[k];
  if (d.nome === base.nome) delete ov.nome;
  if (d.cat === base.categoria) delete ov.cat;
  if (d.un === base.unidade) delete ov.un;
  if (d.preco === base.preco) delete ov.preco;
  if (d.img === base.img) delete ov.img;
  const ref = F.doc(db, "users", ME.uid, "produtoOverrides", c.centralId);
  if (Object.keys(ov).length) await F.setDoc(ref, { ...ov, atualizado: F.serverTimestamp() }, { merge: true });
  else await F.deleteDoc(ref);
  USER_OVERRIDES[c.centralId] = ov;
}
async function salvarProdutoCentral(c, d) {
  if (!FB || !CAN_SALES) return;
  const { F, db } = FB, id = c?.centralId || c?.id || produtoCatalogoId(d.nome);
  const data = { nome: d.nome, categoria: d.cat || "Outros", unidade: d.un || "un", preco: num(d.preco), img: d.img || "", origem: "admin", atualizadoEm: Date.now() };
  if (d.fornecedorCnpj !== void 0) data.fornecedorCnpj = d.fornecedorCnpj || "";
  if (d.fornecedorNome !== void 0) data.fornecedorNome = d.fornecedorNome || "";
  await F.setDoc(F.doc(db, "produtosCatalogo", id), data, { merge: true });
}
function mergeCentralNaTela() {
  const locais = (D.cat || []).filter((c) => !c.centralId);
  D.cat = CENTRAL_PRODUCTS.map((base) => {
    const ov = USER_OVERRIDES[base.id] || {};
    return { ...base, ...ov, centralId: base.id, id: base.id, nome: ov.nome ?? base.nome, cat: ov.cat ?? base.categoria ?? "Outros", un: ov.un ?? base.unidade ?? "un", preco: ov.preco ?? base.preco ?? 0, img: ov.img ?? base.img ?? "", fornecedorCnpj: base.fornecedorCnpj || "", fornecedorNome: base.fornecedorNome || base.fornecedor || "" };
  }).concat(locais.filter((c) => !CENTRAL_PRODUCTS.some((x) => String(x.nome || "").trim().toLowerCase() === String(c.nome || "").trim().toLowerCase())));
}
