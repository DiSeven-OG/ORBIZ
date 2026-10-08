// modules/suppliers.js
function normalizeCnpj(v) {
  return String(v || "").replace(/\D/g, "");
}
function formatCnpj(v) {
  const d = normalizeCnpj(v).slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return d.slice(0, 2) + "." + d.slice(2);
  if (d.length <= 8) return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5);
  if (d.length <= 12) return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5, 8) + "/" + d.slice(8);
  return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5, 8) + "/" + d.slice(8, 12) + "-" + d.slice(12);
}
function validCnpj(v) {
  const d = normalizeCnpj(v);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  let sum = 0, weight = 5;
  for (let i = 0; i < 12; i++) {
    sum += +d[i] * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  let r = sum % 11, dig = r < 2 ? 0 : 11 - r;
  if (dig !== +d[12]) return false;
  sum = 0;
  weight = 6;
  for (let i = 0; i < 13; i++) {
    sum += +d[i] * weight;
    weight = weight === 2 ? 9 : weight - 1;
  }
  r = sum % 11;
  dig = r < 2 ? 0 : 11 - r;
  return dig === +d[13];
}
function supplierCatalogConfig() {
  return String(ORBIZ_FORNECEDOR_API_URL || "").trim().replace(/\/+$/, "");
}
function supplierProductFromRaw(x) {
  if (!x) return null;
  const nome = x.nome ?? x.name ?? x.produto ?? x.product ?? x.descricao ?? x.description;
  if (!nome) return null;
  return {
    id: String(x.id ?? x.codigo ?? x.sku ?? uid()),
    nome: String(nome),
    categoria: String(x.categoria ?? x.category ?? x.grupo ?? "Outros"),
    unidade: String(x.unidade ?? x.unit ?? "un"),
    preco: num(x.preco ?? x.price ?? x.valor ?? x.amount),
    sku: String(x.sku ?? x.codigo ?? "")
  };
}
const MARCA_FORNECEDOR_REGRAS = [
  // Som Maior — marcas confirmadas no portfólio da distribuidora; Marantz é a distribuição atual em 2026.
  ...["bowers & wilkins", "bowers wilkins", "b&w", "audioquest", "piero infinity control", "piero", "nad", "rotel", "russound", "integra", "jl audio", "luxul", "meridian", "classe", "classé", "aavik", "ansuz", "atlona", "brionvega", "clearaudio", "conrad johnson", "jeff rowland", "kanexpro", "music hall", "pangea", "raidho", "sim2", "solid tech", "torus power", "ypsilon", "marantz"].map((m) => ({ marca: m, fornecedor: "Som Maior", cnpj: "00155854100147", confianca: m === "marantz" ? "media" : "alta", fonte: m === "marantz" ? "Distribuição atual no Brasil em 2026" : "Portfólio oficial Som Maior" })),
  // Go On — marcas exibidas no portfólio oficial e Intelbras presente no catálogo histórico do fornecedor.
  ...["control4", "control 4", "dali", "shelly", "cabasse", "gallo acoustics", "gallo", "episode", "triad", "go smart", "intelbras"].map((m) => ({ marca: m, fornecedor: "GoOn", cnpj: "01397852000550", confianca: "alta", fonte: "Portfólio Go On / distribuição no Brasil" })),
  ...["discabos", "toa", "aten", "avlife", "fastclick", "fast click"].map((m) => ({ marca: m, fornecedor: "Discabos", cnpj: "00898953000461", confianca: "alta", fonte: "Portfólio Grupo Discabos" })),
  ...["absolute acoustics", "absolute", "anthem", "focal", "mcintosh", "naim", "paradigm", "sonance", "sonus faber", "svs", "trinnov", "vicoustic", "wisdom", "kaleidescape", "kaleidoscape", "barco", "savant", "screen research", "cool automation", "martin logan"].map((m) => ({ marca: m, fornecedor: "Audiogene", cnpj: "07386109000158", confianca: "alta", fonte: "Portfólio oficial Audiogene" })),
  ...["controlart", "xbus", "ivolv", "7port", "4port"].map((m) => ({ marca: m, fornecedor: "Controlart", cnpj: "28436336000200", confianca: "alta", fonte: "Fabricante ControlArt" })),
  ...["beam", "intervac", "inter vac"].map((m) => ({ marca: m, fornecedor: "Biltech", cnpj: "12847675100230", confianca: "alta", fonte: "Portfólio Biltech" })),
  ...["nortul", "zr nortul"].map((m) => ({ marca: m, fornecedor: "Nortul", cnpj: "15077857000187", confianca: "alta", fonte: "Fabricante ZR Nortul" })),
  ...["lumibras"].map((m) => ({ marca: m, fornecedor: "Lumibras", cnpj: "87847711000184", confianca: "alta", fonte: "Fabricante Lumibras" })),
  ...["definitive technology"].map((m) => ({ marca: m, fornecedor: "Chiave", cnpj: "09380263000148", confianca: "media", fonte: "Distribuição brasileira identificada em fonte de mercado" }))
];
function normalizarMarca(v) {
  return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g, " ").trim();
}
function detectarFornecedorProduto(nome) {
  const texto = normalizarMarca(nome);
  const regras = [...MARCA_FORNECEDOR_REGRAS].sort((a, b) => normalizarMarca(b.marca).length - normalizarMarca(a.marca).length);
  for (const r of regras) {
    const m = normalizarMarca(r.marca);
    if (!m) continue;
    const rx = new RegExp("(^| )" + m.replace(/ /g, "\\s+") + "( |$)", "i");
    if (rx.test(texto)) return r;
  }
  return null;
}
function produtoCatalogoId(nome) {
  return "cat_" + normalizarMarca(nome).replace(/\s+/g, "_").slice(0, 110);
}
async function sincronizarCatalogoAutomatico() {
  if (!FB || !CAN_SALES) throw new Error("Somente um administrador, vendedor ou supervisor pode sincronizar o catálogo.");
  const { F, db } = FB;
  await garantirFornecedoresPadrao();
  const resp = await fetch("./catalogo_studio_zhen.csv", { cache: "no-store" });
  if (!resp.ok) throw new Error("Não foi possível carregar catalogo_studio_zhen.csv (" + resp.status + ").");
  const csv = await resp.text();
  const produtos = parseFornecedorCsv(csv);
  if (!produtos.length) throw new Error("O catálogo não contém produtos válidos.");
  const marcaStats = {};
  let identificados = 0, semFornecedor = 0;
  const enriquecidos = produtos.map((p, idx) => {
    const regra = detectarFornecedorProduto(p.nome);
    if (regra) {
      identificados++;
      marcaStats[regra.marca] = (marcaStats[regra.marca] || 0) + 1;
    } else semFornecedor++;
    return { ...p, id: produtoCatalogoId(p.nome), marca: regra?.marca || "", fornecedor: regra?.fornecedor || "", fornecedorCnpj: regra?.cnpj || "", confiancaFornecedor: regra?.confianca || "nenhuma", regraFornecedor: regra?.fonte || "", origem: "catalogo_studio_zhen.csv", ordem: idx + 1, atualizadoEm: Date.now() };
  });
  for (let i = 0; i < MARCA_FORNECEDOR_REGRAS.length; i += 450) {
    const batch = F.writeBatch(db);
    for (const r of MARCA_FORNECEDOR_REGRAS.slice(i, i + 450)) {
      const id = normalizarMarca(r.marca).replace(/\s+/g, "_");
      batch.set(F.doc(db, "marcas", id), r, { merge: true });
    }
    await batch.commit();
  }
  for (let i = 0; i < enriquecidos.length; i += 450) {
    const batch = F.writeBatch(db);
    for (const p of enriquecidos.slice(i, i + 450)) {
      const { id, ...data } = p;
      batch.set(F.doc(db, "produtosCatalogo", id), data, { merge: true });
    }
    await batch.commit();
  }
  return { total: enriquecidos.length, identificados, semFornecedor, marcaStats };
}
async function consultarCatalogoCentral(cnpj) {
  if (!FB) throw new Error("Firebase não está disponível.");
  const { F, db } = FB;
  const [ps, fs] = await Promise.all([
    F.getDocs(F.query(F.collection(db, "produtosCatalogo"), F.where("fornecedorCnpj", "==", cnpj))),
    F.getDoc(F.doc(db, "fornecedores", cnpj))
  ]);
  const empresa = fs.exists() ? fs.data() || {} : { cnpj, nomeFantasia: FORNECEDORES_PADRAO.find((x) => x.cnpj === cnpj)?.nome || "" };
  const produtos = ps.docs.map((d) => {
    const data = d.data() || {};
    return { ...supplierProductFromRaw({ id: d.id, ...data }), marca: data.marca || "", fornecedor: data.fornecedor || empresa.nomeFantasia || "", confiancaFornecedor: data.confiancaFornecedor || "nenhuma" };
  }).filter(Boolean);
  return { empresa, produtos };
}
async function garantirFornecedoresPadrao() {
  if (!FB || !CAN_SALES) throw new Error("Somente um administrador, vendedor ou supervisor pode cadastrar os fornecedores padrão.");
  const { F, db } = FB;
  let n = 0;
  for (const f of FORNECEDORES_PADRAO) {
    const ref = F.doc(db, "fornecedores", f.cnpj);
    const snap = await F.getDoc(ref);
    if (!snap.exists()) {
      await F.setDoc(ref, { nomeFantasia: f.nome, cnpj: f.cnpj, ativo: true, criadoEm: Date.now() });
      n++;
    }
  }
  return n;
}
function filtrarProdutosFornecedor(lista, termo) {
  const q = String(termo || "").trim().toLocaleLowerCase("pt-BR");
  if (!q) return lista;
  return lista.filter((p) => [p.nome, p.sku, p.categoria].some((v) => String(v || "").toLocaleLowerCase("pt-BR").includes(q)));
}
async function consultarCatalogoFornecedor(cnpj) {
  try {
    if (FB) {
      const central = await consultarCatalogoCentral(cnpj);
      if (central.produtos.length) return central;
    }
  } catch (e) {
  }
  try {
    if (FB) {
      const { F, db } = FB;
      const snap = await F.getDoc(F.doc(db, "fornecedores", cnpj));
      const empresa = snap.exists() ? snap.data() || {} : {};
      let produtos2 = Array.isArray(empresa.produtos) ? empresa.produtos.map(supplierProductFromRaw).filter(Boolean) : [];
      if (!produtos2.length) {
        const ps = await F.getDocs(F.collection(db, "fornecedores", cnpj, "produtos"));
        produtos2 = ps.docs.map((d) => supplierProductFromRaw({ id: d.id, ...d.data() })).filter(Boolean);
      }
      if (snap.exists() || produtos2.length) return { empresa, produtos: produtos2 };
    }
  } catch (e) {
  }
  const base = supplierCatalogConfig();
  if (!base) throw new Error('Catálogo ainda não sincronizado. O administrador deve usar "Sincronizar catálogo automático" uma vez.');
  const url = base + "?cnpj=" + encodeURIComponent(cnpj);
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error("O e-commerce do fornecedor respondeu com HTTP " + r.status + ".");
  const data = await r.json();
  const produtos = Array.isArray(data) ? data : data.produtos || data.products || data.items || [];
  return { empresa: data.empresa || data.fornecedor || data, produtos: produtos.map(supplierProductFromRaw).filter(Boolean) };
}
function supplierInfoHtml(empresa, cnpj) {
  const nome = empresa?.nomeFantasia || empresa?.nome_fantasia || empresa?.razaoSocial || empresa?.razao_social || empresa?.nome || "Fornecedor";
  const cidade = empresa?.municipio || empresa?.cidade || "";
  const uf = empresa?.uf || empresa?.estado || "";
  const extra = [cidade, uf].filter(Boolean).join(" - ");
  return { nome: String(nome), detalhes: "CNPJ: " + formatCnpj(cnpj) + (extra ? " · " + extra : "") };
}
function parseFornecedorCsv(text) {
  const rows = [];
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter((x) => x.trim());
  if (!lines.length) throw new Error("CSV vazio.");
  const sep = lines[0].includes(";") ? ";" : ",";
  const parseLine = (line) => {
    const out = [];
    let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (q && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = !q;
      } else if (ch === sep && !q) {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]).map((x) => x.trim().replace(/^\uFEFF/, "").toLocaleLowerCase("pt-BR"));
  const pick = (names) => {
    for (const n of names) {
      const i = headers.indexOf(n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const iNome = pick(["nome", "produto", "name", "descrição", "descricao"]);
  const iCat = pick(["categoria", "category", "grupo"]);
  const iUn = pick(["unidade", "unit"]);
  const iPreco = pick(["preço", "preco", "price", "valor"]);
  const iFornecedor = pick(["fornecedor", "supplier", "fabricante"]);
  const iCnpj = pick(["cnpj", "fornecedor cnpj", "supplier cnpj"]);
  const iSku = pick(["sku", "codigo", "código", "codigo produto", "código produto"]);
  if (iNome < 0) throw new Error('CSV precisa ter a coluna "nome".');
  for (let n = 1; n < lines.length; n++) {
    const c = parseLine(lines[n]);
    const nome = String(c[iNome] || "").trim();
    if (!nome) continue;
    const precoRaw = iPreco >= 0 ? String(c[iPreco] || "").trim() : "0";
    const preco = num(precoRaw.replace(/\./g, "").replace(",", "."));
    rows.push({
      id: "csv_" + n + "_" + uid(),
      nome,
      categoria: String(iCat >= 0 ? c[iCat] || "Outros" : "Outros").trim() || "Outros",
      unidade: String(iUn >= 0 ? c[iUn] || "un" : "un").trim() || "un",
      preco: Number.isFinite(preco) ? preco : 0,
      sku: String(iSku >= 0 ? c[iSku] || "" : "").trim(),
      fornecedor: String(iFornecedor >= 0 ? c[iFornecedor] || "" : "").trim(),
      fornecedorCnpj: normalizeCnpj(iCnpj >= 0 ? c[iCnpj] || "" : "")
    });
  }
  return rows;
}
function fornecedorPorNome(nome) {
  const q = String(nome || "").trim().toLocaleLowerCase("pt-BR");
  if (!q) return null;
  return FORNECEDORES_PADRAO.find((f) => String(f.nome || "").toLocaleLowerCase("pt-BR") === q || String(f.nomeFantasia || "").toLocaleLowerCase("pt-BR") === q) || null;
}
async function importarCsvFornecedor(file, cnpjAtual) {
  if (!FB || !CAN_SALES) throw new Error("Somente um administrador, vendedor ou supervisor pode importar catálogo.");
  const text = await file.text();
  const produtos = parseFornecedorCsv(text);
  if (!produtos.length) throw new Error("Nenhum produto válido encontrado no CSV.");
  const { F, db } = FB;
  const grupos = /* @__PURE__ */ new Map();
  for (const p of produtos) {
    let destino = normalizeCnpj(p.fornecedorCnpj);
    if (!destino && p.fornecedor) {
      const f2 = fornecedorPorNome(p.fornecedor);
      if (f2) destino = normalizeCnpj(f2.cnpj);
    }
    if (!destino) destino = normalizeCnpj(cnpjAtual);
    if (!validCnpj(destino)) throw new Error(`CNPJ inválido ou ausente no produto "${p.nome}". Preencha as colunas fornecedor e cnpj no CSV.`);
    if (!grupos.has(destino)) grupos.set(destino, []);
    p.fornecedorCnpj = destino;
    const f = fornecedorPorNome(p.fornecedor);
    if (f) p.fornecedor = f.nome;
    grupos.get(destino).push(p);
  }
  let total = 0;
  for (const [destino, loteProdutos] of grupos) {
    const ref = F.doc(db, "fornecedores", destino);
    const snap = await F.getDoc(ref);
    if (!snap.exists()) throw new Error(`Fornecedor ${formatCnpj(destino)} não está cadastrado no Firebase.`);
    for (let i = 0; i < loteProdutos.length; i += 450) {
      const batch = F.writeBatch(db);
      for (const p of loteProdutos.slice(i, i + 450)) {
        const stableId = p.sku ? String(p.sku).replace(/[^a-zA-Z0-9_-]/g, "_") : p.id;
        const pr = F.doc(F.collection(db, "fornecedores", destino, "produtos"), stableId);
        batch.set(pr, p, { merge: true });
      }
      await batch.commit();
      total += Math.min(450, loteProdutos.length - i);
    }
  }
  return { total, fornecedores: grupos.size };
}
async function listarProdutosSemFornecedor() {
  if (!FB || !CAN_SALES) throw new Error("Somente um administrador, vendedor ou supervisor pode ver a fila de revisão.");
  const { F, db } = FB;
  const ps = await F.getDocs(F.query(F.collection(db, "produtosCatalogo"), F.where("fornecedorCnpj", "==", "")));
  return ps.docs.map((d) => ({ id: d.id, ...d.data() }));
}
function renderSemFornecedor(lista) {
  const box = $("#forn-unmatched");
  if (!box) return;
  box.style.display = "block";
  box.innerHTML = `<div class="ctt">Produtos sem fornecedor (${lista.length})</div><div class="mut" style="margin-bottom:10px">Nenhum fornecedor foi inventado. Quando você confirmar uma nova marca, a regra pode ser adicionada ao cadastro de marcas e os produtos podem ser sincronizados novamente.</div>${lista.length ? '<div class="pv-w"><table class="pv"><thead><tr><th>Produto</th><th>Categoria</th></tr></thead><tbody>' + lista.map((p) => `<tr><td><b>${esc(p.nome)}</b></td><td>${esc(p.categoria || "Outros")}</td></tr>`).join("") + "</tbody></table></div>" : '<div class="gok">Todos os produtos do catálogo estão associados a algum fornecedor.</div>'}`;
}
function showForn() {
  $("#app").innerHTML = `
    <h2>Fornecedor</h2>
    <div class="card">
      <b>Consultar catálogo no Firebase</b>
      <div class="mut" style="margin:4px 0 14px">
        Digite o CNPJ para localizar o fornecedor. Depois, pesquise por nome, SKU ou categoria dentro dos produtos cadastrados no Firestore.
      </div>
      <div class="row" style="align-items:end">
        <label style="flex:2 1 240px;margin:0">CNPJ do fornecedor
          <input id="f_cnpj" inputmode="numeric" autocomplete="off" maxlength="18" placeholder="00.000.000/0000-00">
        </label>
        <label style="flex:2 1 240px;margin:0">Buscar produto
          <input id="f_busca" placeholder="Nome, SKU ou categoria" disabled>
        </label>
        <button class="pri" id="btn-puxar-cnpj" style="min-height:46px">Buscar catálogo</button>
        ${CAN_SALES ? '<button id="btn-seed-forn" style="min-height:46px">Cadastrar fornecedores</button><button id="btn-sync-cat" class="lime" style="min-height:46px">Sincronizar catálogo automático</button><button id="btn-sem-forn" style="min-height:46px">Ver sem fornecedor</button><button id="btn-importar-csv" style="min-height:46px" disabled>Importar CSV</button>' : ""}
        <input id="forn-csv" type="file" accept=".csv,text/csv" style="display:none">
      </div>
      <div id="forn-info" style="display:none;margin-top:14px" class="card">
        <b id="forn-nome" style="font-size:16px;color:var(--ink)"></b>
        <div id="forn-detalhes" class="mut" style="margin-top:4px"></div>
        ${CAN_SALES ? '<div class="mut" style="margin-top:8px">O botão <b>Sincronizar catálogo automático</b> lê os 477 produtos, identifica a marca pelo nome e grava o fornecedor quando houver uma regra confiável. Os demais ficam como <b>sem fornecedor</b>, sem classificação manual.</div>' : ""}
      </div>
    </div>
    <div id="forn-prods-card" class="card" style="display:none">
      <div class="bar" style="gap:8px;flex-wrap:wrap">
        <b>Produtos encontrados (<span id="count-prods">0</span>)</b>
        <div class="sp"></div>
        <button type="button" id="btn-selecionar-todos-forn">Selecionar todos</button>
        <button type="button" id="btn-limpar-selecao-forn">Limpar seleção</button>
        <button class="lime" id="btn-importar-forn">Importar selecionados</button>
      </div>
      <div class="pv-w"><table class="pv"><thead><tr>
        <th style="width:36px"><input type="checkbox" id="chk-todos-forn" checked></th>
        <th>Produto</th><th>SKU</th><th>Categoria</th><th>Unidade</th><th style="text-align:right">Preço (R$)</th>
      </tr></thead><tbody id="tbl-forn-body"></tbody></table></div>
    </div>
    <div id="forn-empty" class="card empty" style="display:none"><b>Nenhum produto encontrado</b>O fornecedor foi localizado, mas não há produtos cadastrados para este CNPJ.</div>
    ${CAN_SALES ? '<div id="forn-unmatched" class="card" style="display:none"></div>' : ""}
    ${CAN_SALES ? '<div class="card" style="margin-top:14px"><b>Como a identificação funciona</b><div class="mut" style="margin-top:6px">O sistema procura marcas e aliases dentro do nome do produto. Correspondências de alta confiança são atribuídas automaticamente; correspondências médias ficam marcadas para revisão; sem correspondência, o produto permanece sem fornecedor. Isso evita inventar fornecedor e elimina a necessidade de classificar os 477 itens manualmente.</div></div>' : ""}`;
  const input = $("#f_cnpj"), busca = $("#f_busca"), btn = $("#btn-puxar-cnpj"), seed = $("#btn-seed-forn"), sync = $("#btn-sync-cat");
  const csvBtn = $("#btn-importar-csv"), csvInput = $("#forn-csv");
  seed && seed.addEventListener("click", async () => {
    seed.disabled = true;
    try {
      const n = await garantirFornecedoresPadrao();
      toast(n ? `${n} fornecedores cadastrados no Firebase ✓` : "Fornecedores já cadastrados ✓");
    } catch (e) {
      toast(e?.message || "Não foi possível cadastrar os fornecedores");
    } finally {
      seed.disabled = false;
    }
  });
  sync && sync.addEventListener("click", async () => {
    sync.disabled = true;
    sync.textContent = "Sincronizando…";
    try {
      const r = await sincronizarCatalogoAutomatico();
      toast(`${r.total} produtos sincronizados · ${r.identificados} com fornecedor · ${r.semFornecedor} para revisão ✓`);
    } catch (e) {
      toast(e?.message || "Não foi possível sincronizar o catálogo");
    } finally {
      sync.disabled = false;
      sync.textContent = "Sincronizar catálogo automático";
    }
  });
  const semForn = $("#btn-sem-forn");
  semForn && semForn.addEventListener("click", async () => {
    semForn.disabled = true;
    semForn.textContent = "Consultando…";
    try {
      renderSemFornecedor(await listarProdutosSemFornecedor());
    } catch (e) {
      toast(e?.message || "Não foi possível consultar a fila de revisão");
    } finally {
      semForn.disabled = false;
      semForn.textContent = "Ver sem fornecedor";
    }
  });
  input.addEventListener("input", (e) => {
    e.target.value = formatCnpj(e.target.value);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") btn.click();
  });
  busca.addEventListener("input", (e) => renderSupplierProducts(filtrarProdutosFornecedor(window._fornAllProducts || [], e.target.value)));
  btn.addEventListener("click", async () => {
    const cnpj = normalizeCnpj(input.value);
    if (!validCnpj(cnpj)) {
      toast("Informe um CNPJ válido com 14 dígitos");
      input.focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = "Consultando…";
    $("#forn-prods-card").style.display = "none";
    $("#forn-empty").style.display = "none";
    try {
      const { empresa, produtos } = await consultarCatalogoFornecedor(cnpj);
      const info = supplierInfoHtml(empresa, cnpj);
      $("#forn-info").style.display = "block";
      $("#forn-nome").textContent = info.nome;
      $("#forn-detalhes").textContent = info.detalhes;
      window._fornAllProducts = produtos;
      busca.disabled = false;
      busca.value = "";
      if (csvBtn) csvBtn.disabled = false;
      renderSupplierProducts(produtos);
      if (!produtos.length) $("#forn-empty").style.display = "block";
    } catch (e) {
      $("#forn-info").style.display = "none";
      busca.disabled = true;
      if (csvBtn) csvBtn.disabled = true;
      toast(e?.message || "Não foi possível consultar o fornecedor");
    } finally {
      btn.disabled = false;
      btn.textContent = "Buscar catálogo";
    }
  });
  csvBtn && csvBtn.addEventListener("click", () => csvInput && csvInput.click());
  csvInput && csvInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cnpj = normalizeCnpj(input.value);
    try {
      if (cnpj && !validCnpj(cnpj)) throw new Error("Informe um CNPJ válido ou deixe o CNPJ das linhas do CSV definir o fornecedor.");
      csvBtn.disabled = true;
      csvBtn.textContent = "Importando…";
      const r = await importarCsvFornecedor(file, cnpj);
      toast(`${r.total} produtos importados para ${r.fornecedores} fornecedor(es) no Firebase ✓`);
      const res = await consultarCatalogoFornecedor(cnpj);
      window._fornAllProducts = res.produtos;
      renderSupplierProducts(res.produtos);
    } catch (err) {
      toast(err?.message || "Não foi possível importar o CSV");
    } finally {
      csvBtn.disabled = false;
      csvBtn.textContent = "Importar CSV";
      e.target.value = "";
    }
  });
  const setFornSelection = (checked) => {
    document.querySelectorAll(".chk-item-forn").forEach((c) => c.checked = checked);
    const h = $("#chk-todos-forn");
    if (h) h.checked = checked;
  };
  $("#chk-todos-forn").addEventListener("change", (e) => setFornSelection(e.target.checked));
  $("#btn-selecionar-todos-forn").addEventListener("click", () => setFornSelection(true));
  $("#btn-limpar-selecao-forn").addEventListener("click", () => setFornSelection(false));
  $("#btn-importar-forn").addEventListener("click", async () => {
    const list = window._fornAllProducts || [], selected = [...document.querySelectorAll(".chk-item-forn:checked")].map((c) => list[+c.dataset.idx]).filter(Boolean);
    if (!selected.length) {
      toast("Selecione pelo menos um produto");
      return;
    }
    let added = 0, updated = 0;
    const fornecedorCnpj = normalizeCnpj(input.value);
    if (CAN_SALES) {
      try {
        const { F, db } = FB;
        for (const p of selected) {
          const id = produtoCatalogoId(p.nome);
          const item = { nome: p.nome, categoria: p.categoria || "Outros", unidade: p.unidade || "un", preco: p.preco || 0, img: "", sku: p.sku || "", fornecedorCnpj, fornecedorNome: window._fornEmpresa?.nomeFantasia || "" };
          await F.setDoc(F.doc(db, "produtosCatalogo", id), { ...item, origem: "fornecedor", atualizadoEm: Date.now() }, { merge: true });
        }
        if (CAN_SALES || CAN_STOCK_EDIT) await carregarCatalogoCentral();
        added = selected.length;
      } catch (e) {
        toast("Não foi possível publicar os produtos no catálogo central");
        return;
      }
    } else selected.forEach((p) => {
      const i = D.cat.findIndex((c) => p.sku && c.sku === p.sku || (c.nome || "").trim().toLowerCase() === p.nome.trim().toLowerCase());
      const item = { nome: p.nome, cat: p.categoria || "Outros", un: p.unidade || "un", preco: p.preco || 0, img: "", sku: p.sku || "", fornecedorCnpj };
      if (i >= 0) {
        D.cat[i] = { ...D.cat[i], ...item };
        updated++;
      } else {
        D.cat.push({ id: uid(), ...item });
        added++;
      }
    });
    persist();
    cloudSave();
    toast(CAN_SALES ? `${selected.length} produtos publicados para todos ✓` : `${added} novos · ${updated} atualizados ✓`);
    render();
  });
}
function renderSupplierProducts(lista) {
  window._fornProducts = lista;
  const tbody = $("#tbl-forn-body");
  tbody.innerHTML = "";
  lista.forEach((p, i) => {
    const tr = document.createElement("tr");
    tr.className = "forn-row";
    tr.title = "Clique na linha para selecionar/desmarcar";
    tr.innerHTML = `<td style="width:44px;text-align:center"><input type="checkbox" class="chk-item-forn" data-idx="${i}" checked aria-label="Selecionar ${esc(p.nome)}"></td>
      <td><b>${esc(p.nome)}</b></td><td>${esc(p.sku || "—")}</td><td>${esc(p.categoria || "Outros")}</td>
      <td>${esc(p.unidade || "un")}</td><td style="text-align:right">${brl(p.preco)}</td>`;
    tbody.appendChild(tr);
  });
  $("#count-prods").textContent = lista.length;
  $("#forn-prods-card").style.display = lista.length ? "block" : "none";
  const h = $("#chk-todos-forn");
  if (h) h.checked = lista.length > 0;
}
