function stockReset() {
  stockClose();
  estoqueRows = [];
  estoqueApi = null;
  estoqueUid = null;
}
let estoqueRows = [], estoqueApi = null, estoqueUid = null, estoqueBusy = false;
function stockApi() {
  if (estoqueUid !== ME.uid) {
    estoqueApi = OrbizEstoque.create(FB.F, FB.db, ME.uid);
    estoqueUid = ME.uid;
  }
  return estoqueApi;
}
const stockLabels = { nome: "Produto", marca: "Marca", sku: "Código", categoria: "Categoria", unidade: "Unidade", local: "Localização", minimo: "Estoque mínimo", custo: "Custo unitário", quantidade: "Quantidade", ativo: "Situação" };
function stockChanges(m) {
  return Object.entries(stockLabels).filter(([k]) => m.antes?.[k] !== m.depois[k]).map(([k, label]) => {
    const fmt = (v) => v == null ? "—" : k === "custo" ? brl(v) : k === "ativo" ? v ? "Ativo" : "Arquivado" : typeof v === "number" ? stockNum(v) : v;
    return "<tr><td>" + label + "</td><td>" + esc(fmt(m.antes?.[k])) + "</td><td>" + esc(fmt(m.depois[k])) + "</td></tr>";
  }).join("");
}
const stockNum = (n) => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
function stockStatus(t) {
  const e = $("#stockStatus");
  if (e) e.textContent = t;
}
async function showEstoque() {
  const uid = ME?.uid;
  $("#app").innerHTML = '<h2>Estoque da loja</h2><div class="card">Carregando…</div>';
  try {
    estoqueRows = await stockApi().list();
    if (tab !== "stock" || ME?.uid !== uid) return;
    $("#app").innerHTML = `<div class="stock-heading"><div><h2>Estoque da loja</h2><p>Encontre um produto e confira o saldo.</p></div>${CAN_STOCK_EDIT ? '<button data-stock="new" class="pri">+ Novo produto</button>' : ""}</div><div class="card stock-toolbar"><label class="stock-search-box"><span>Pesquisar produto</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="stockSearch" aria-label="Buscar no estoque" placeholder="Nome, marca, código ou localização" autocomplete="off"><button type="button" data-stock="clear-search" aria-label="Limpar pesquisa" hidden>Limpar</button></label><div class="stock-toolbar-actions"><select id="stockFilter" aria-label="Filtrar estoque"><option value="ativos">Produtos ativos</option><option value="baixo">Estoque baixo</option><option value="zero">Sem saldo</option><option value="arquivados">Arquivados</option><option value="todos">Todos os produtos</option></select><details class="stock-more"><summary>Mais opções</summary><div><button data-stock="refresh">Atualizar estoque</button><button data-stock="csv">Exportar CSV</button></div></details></div></div><p id="stockStatus" role="status" aria-live="polite"></p><div id="stockSummary" class="stock-summary"></div><p id="stockResultCount" class="stock-results" role="status" aria-live="polite"></p><div id="stockForm"></div><div id="stockList" class="${CAN_STOCK_EDIT ? "" : "stock-view-only"}"></div><div id="stockHistory"></div>`;
    stockRender();
  } catch (e) {
    if (tab === "stock") $("#app").innerHTML = '<h2>Estoque da loja</h2><div class="card">' + esc(e.code === "permission-denied" ? "Estoque disponível somente para perfis cadastrados e ativos." : e.message) + "</div>";
  }
}
function stockVisible() {
  const q = norm($("#stockSearch")?.value || ""), f = $("#stockFilter")?.value || "ativos";
  return estoqueRows.filter((p) => (f === "todos" || f === "arquivados" ? !p.ativo || f === "todos" : p.ativo) && (f !== "baixo" || p.quantidade <= p.minimo) && (f !== "zero" || p.quantidade === 0) && norm([p.nome, p.marca, p.sku, p.categoria, p.local].join(" ")).includes(q)).sort((a, b) => a.nome.localeCompare(b.nome));
}
function stockRender() {
  const active = estoqueRows.filter((p) => p.ativo);
  $("#stockSummary").innerHTML = [["Produtos", active.length], ["Estoque baixo", active.filter((p) => p.quantidade <= p.minimo).length], ["Sem saldo", active.filter((p) => p.quantidade === 0).length], ["Valor a custo", brl(active.reduce((s, p) => s + p.quantidade * p.custo, 0))]].map(([l, n]) => '<div class="card"><span class="mut">' + l + "</span><b>" + esc(n) + "</b></div>").join("");
  const rows = stockVisible(), search = $("#stockSearch").value.trim();
  $("#stockSummary").hidden = !!search;
  $("#stockResultCount").textContent = rows.length + " produto" + (rows.length === 1 ? "" : "s") + (search ? " encontrado" + (rows.length === 1 ? "" : "s") + " para “" + search + "”" : " nesta lista");
  $('[data-stock="clear-search"]').hidden = !search;
  $("#stockList").innerHTML = rows.length ? rows.map((p) => `<article class="card stock-product"><div><h3 class="stock-name">${esc(p.nome)}</h3><div class="stock-meta">${p.marca ? '<span class="stock-brand">' + esc(p.marca) + "</span>" : ""}<span>${esc(p.sku || "Sem código")}</span><span>${esc(p.categoria || "Sem categoria")}</span></div><span class="tag">${p.ativo ? p.quantidade === 0 ? "Sem saldo" : p.quantidade <= p.minimo ? "Estoque baixo" : "Disponível" : "Arquivado"}</span></div><div class="stock-balance"><span>Em estoque</span><b class="stock-quantity">${stockNum(p.quantidade)} <small>${esc(p.unidade)}</small></b></div><p class="stock-detail-line">${esc(p.local || "Local não informado")} · Mínimo: ${stockNum(p.minimo)} · Custo: ${brl(p.custo)}</p><div class="stock-actions">${p.ativo && CAN_STOCK_EDIT ? '<button class="stock-add" data-stock="entrada" data-id="' + esc(p.id) + '"><span class="stock-sign">+</span> Entrada</button><button class="stock-remove" data-stock="saida" data-id="' + esc(p.id) + '"><span class="stock-sign">−</span> Saída</button><button data-stock="contagem" data-id="' + esc(p.id) + '">Conferir quantidade</button>' : ""}${CAN_STOCK_EDIT ? '<button data-stock="edit" data-id="' + esc(p.id) + '">Editar</button>' : ""}<button data-stock="history" data-id="${esc(p.id)}">Histórico</button></div></article>`).join("") : '<div class="card empty"><b>Nenhum produto nesta lista.</b>' + (search ? "Tente outro nome, marca ou código, ou limpe a pesquisa." : CAN_STOCK_EDIT ? "Cadastre os produtos que existem na loja; o catálogo não representa saldo físico." : "Não há produtos para este filtro.") + "</div>";
}
function stockFields(p) {
  return `<label>Nome do produto<input name="nome" maxlength="160" minlength="2" required placeholder="Ex.: Caixa de som Zeppelin" value="${esc(p.nome || "")}"></label><div class="stock-field-grid"><label>Marca<input name="marca" maxlength="80" placeholder="Ex.: Bowers & Wilkins" value="${esc(p.marca || "")}"></label><label>Unidade<input name="unidade" maxlength="20" required value="${esc(p.unidade || "un")}"></label></div>`;
}
function stockExtraFields(p) {
  return `<details class="stock-form-section" id="stockExtra"><summary>Mais detalhes do produto</summary><p>Código, categoria, localização e valores são opcionais.</p><div class="stock-field-grid"><label>Código / SKU<input name="sku" maxlength="80" value="${esc(p.sku || "")}"></label><label>Categoria<input name="categoria" maxlength="80" value="${esc(p.categoria || "")}"></label></div><label>Localização<input name="local" maxlength="120" placeholder="Ex.: Prateleira A" value="${esc(p.local || "")}"></label><div class="stock-field-grid"><label>Estoque mínimo<input type="number" name="minimo" min="0" max="1000000000" step="0.001" required value="${p.minimo || 0}"></label><label>Custo unitário (R$)<input type="number" name="custo" min="0" max="1000000000" step="0.01" required value="${p.custo || 0}"></label></div></details>`;
}
function stockClose() {
  const dialog = $("#stockDialog");
  if (dialog) {
    dialog.close();
    dialog.remove();
  }
}
function stockPreview() {
  const f = $("#stockEdit");
  if (!f || !f.elements.quantidade) return;
  const amount = Number(f.elements.quantidade.value), before = Number(f.dataset.balance), kind = f.dataset.kind, after = kind === "entrada" ? before + amount : kind === "saida" ? before - amount : amount;
  const box = $("#stockPreview");
  box.classList.toggle("invalid", !Number.isFinite(after) || after < 0);
  box.innerHTML = "<span>Saldo atual<b>" + stockNum(before) + "</b></span><span>Após confirmar<b>" + (Number.isFinite(after) ? stockNum(after) : "—") + "</b></span>";
}
function stockForm(kind, p = {}) {
  if (!CAN_STOCK_EDIT) {
    toast("Seu acesso ao estoque é somente para consulta.");
    return;
  }
  stockClose();
  const edit = kind === "edicao", create = kind === "cadastro", title = { cadastro: "Novo produto", edicao: "Editar produto", entrada: "Adicionar ao estoque", saida: "Retirar do estoque", contagem: "Conferir quantidade" }[kind], unit = p.unidade || "un";
  $("#stockForm").innerHTML = `<dialog id="stockDialog" aria-labelledby="stockDialogTitle"><form id="stockEdit" data-kind="${kind}" data-id="${esc(p.id || "")}" data-revision="${p.revision || 0}" data-balance="${p.quantidade || 0}"><header class="stock-dialog-head"><div><h3 id="stockDialogTitle">${title}</h3><p>${esc(p.nome || "Cadastre o que você tem fisicamente na loja.")}</p></div><button type="button" data-stock="cancel" aria-label="Fechar formulário">×</button></header><div class="stock-dialog-body">${create ? '<details class="stock-form-section" id="stockCatalogSection"><summary>Usar produto do catálogo</summary><label>Produto do fornecedor (opcional)<select id="stockCatalog"><option value="">Preencher manualmente</option>' + D.cat.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.nome) + "</option>").join("") + '</select></label><input type="hidden" name="catalogoId"></details>' : ""}${create || edit ? stockFields(p) : ""}${!edit ? '<label for="stockAmount">' + (kind === "contagem" ? "Quantidade que você contou" : create ? "Quantidade inicial" : "Quantidade a " + (kind === "entrada" ? "adicionar" : "retirar")) + " (" + esc(unit) + ')</label><div class="stock-stepper"><button type="button" data-stock="step" data-delta="-1" aria-label="Diminuir quantidade">−</button><input id="stockAmount" name="quantidade" aria-label="Quantidade" type="number" inputmode="decimal" min="' + (kind === "entrada" || kind === "saida" ? "0.001" : "0") + '" max="1000000000" step="0.001" value="' + (create ? 0 : kind === "contagem" ? p.quantidade : 1) + '" required><button type="button" data-stock="step" data-delta="1" aria-label="Aumentar quantidade">+</button></div><p class="stock-help">Use + e − ou digite a quantidade. Cada toque ajusta 1 unidade.</p><div id="stockPreview" class="stock-preview" aria-live="polite"></div>' : ""}${create || edit ? stockExtraFields(p) : ""}${edit ? '<details class="stock-form-section"><summary>Situação do produto</summary><label>Situação<select name="ativo"><option value="true" ' + (p.ativo ? "selected" : "") + '>Ativo</option><option value="false" ' + (!p.ativo ? "selected" : "") + ">Arquivado</option></select></label><p>Arquivar exige saldo zerado e mantém o histórico. Para mudar o saldo, use Entrada, Saída ou Conferir quantidade.</p></details>" : ""}<label>Motivo / referência<textarea name="motivo" minlength="3" maxlength="1000" required placeholder="Ex.: inventário inicial, compra ou retirada para instalação">${create ? "Inventário inicial" : kind === "contagem" ? "Conferência do estoque" : ""}</textarea></label><p id="stockFormError" class="stock-form-error" role="alert"></p></div><footer class="stock-dialog-foot"><button type="button" data-stock="cancel">Cancelar</button><button class="pri" type="submit">${edit ? "Salvar alterações" : create ? "Cadastrar produto" : "Confirmar " + (kind === "entrada" ? "entrada" : kind === "saida" ? "saída" : "contagem")}</button></footer></form></dialog>`;
  const dialog = $("#stockDialog");
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (!estoqueBusy) stockClose();
  });
  dialog.showModal();
  stockPreview();
}
document.addEventListener("input", (e) => {
  if (e.target.id === "stockSearch") {
    stockRender();
    $("#stockHistory").innerHTML = "";
  }
  if (e.target.id === "stockAmount") stockPreview();
});
document.addEventListener("change", (e) => {
  if (e.target.id === "stockFilter") {
    stockRender();
    $("#stockHistory").innerHTML = "";
  }
  if (e.target.id === "stockCatalog") {
    const p = D.cat.find((x) => x.id === e.target.value), f = $("#stockEdit");
    if (!p) {
      f.elements.catalogoId.value = "";
      return;
    }
    f.elements.nome.value = p.nome;
    f.elements.marca.value = p.marca || "";
    f.elements.categoria.value = p.cat || "";
    f.elements.unidade.value = p.un || "un";
    f.elements.catalogoId.value = p.id;
  }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "stockEdit") return;
  e.preventDefault();
  if (!CAN_STOCK_EDIT) {
    toast("Seu acesso ao estoque é somente para consulta.");
    return;
  }
  if (estoqueBusy) return;
  const f = e.target, d = Object.fromEntries(new FormData(f)), uid = ME.uid;
  $("#stockFormError").textContent = "";
  estoqueBusy = true;
  f.querySelector("[type=submit]").disabled = true;
  d.ativo = d.ativo === "true";
  try {
    await stockApi().change(f.dataset.id, f.dataset.kind, d, d.motivo, Number(f.dataset.revision));
    estoqueRows = await stockApi().list();
    if (tab === "stock" && ME?.uid === uid) {
      stockClose();
      stockRender();
      stockStatus("Estoque atualizado com histórico.");
    }
  } catch (err) {
    $("#stockFormError").textContent = err.message;
    stockStatus(err.code === "permission-denied" ? "Operação recusada pelas regras de estoque." : err.message);
  } finally {
    estoqueBusy = false;
    if (f.isConnected) f.querySelector("[type=submit]").disabled = false;
  }
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-stock]");
  if (!b || estoqueBusy) return;
  const k = b.dataset.stock, p = estoqueRows.find((x) => x.id === b.dataset.id);
  try {
    if (k === "new") stockForm("cadastro");
    if (k === "edit") stockForm("edicao", p);
    if (["entrada", "saida", "contagem"].includes(k)) stockForm(k, p);
    if (k === "cancel") stockClose();
    if (k === "step") {
      const input = $("#stockAmount"), minimum = 0;
      input.value = Math.max(minimum, Math.min(1e9, Number((Number(input.value || 0) + Number(b.dataset.delta)).toFixed(3))));
      stockPreview();
    }
    if (k === "clear-search") {
      $("#stockSearch").value = "";
      stockRender();
      $("#stockSearch").focus();
    }
    if (k === "refresh") await showEstoque();
    if (k === "history") {
      const uid = ME.uid;
      const h = await stockApi().history(p.id), authors = {};
      for (const author of new Set(h.map((m) => m.autorUid))) {
        if (!IS_ADMIN && author !== ME.uid) {
          authors[author] = author;
          continue;
        }
        const profile = await FB.F.getDoc(FB.F.doc(FB.db, "users", author));
        authors[author] = profile.exists() ? profile.data().nome || profile.data().email || author : author;
      }
      if (tab !== "stock" || ME?.uid !== uid) return;
      $("#stockHistory").innerHTML = '<div class="card"><h3>Histórico · ' + esc(p.nome) + '</h3><p class="mut">Últimas 50 alterações. Registros anteriores permanecem armazenados.</p>' + h.map((m) => "<details><summary>" + esc(m.at.toDate().toLocaleString("pt-BR", { timeZone: "America/Bahia" }) + " · " + m.tipo + " · " + stockNum(m.antes?.quantidade || 0) + " → " + stockNum(m.depois.quantidade) + " " + m.depois.unidade) + "</summary><p>" + esc(m.motivo) + " · Responsável: " + esc(authors[m.autorUid]) + '</p><div style="overflow:auto"><table><thead><tr><th>Informação</th><th>Antes</th><th>Depois</th></tr></thead><tbody>' + stockChanges(m) + "</tbody></table></div></details>").join("") + "</div>";
      $("#stockHistory").scrollIntoView();
    }
    if (k === "csv") {
      const quote = (v) => '"' + String(v ?? "").replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"', rows = [["Produto", "Marca", "SKU", "Categoria", "Unidade", "Local", "Quantidade", "Mínimo", "Custo unitário", "Situação"], ...stockVisible().map((p2) => [p2.nome, p2.marca || "", p2.sku, p2.categoria, p2.unidade, p2.local, p2.quantidade, p2.minimo, p2.custo, p2.ativo ? "Ativo" : "Arquivado"])], u = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.map(quote).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" })), a = document.createElement("a");
      a.href = u;
      a.download = "estoque-loja.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1e3);
    }
  } catch (err) {
    stockStatus(err.message);
  }
});
async function stockNav() {
  const uid = ME?.uid;
  let funcao = "";
  if (uid && !IS_ADMIN) {
    try {
      const s = await FB.F.getDoc(FB.F.doc(FB.db, "pontoV3Funcionarios", uid));
      if (s.exists() && s.data().ativo === true) funcao = s.data().funcao;
    } catch (e) {
      funcao = "";
    }
  }
  if (ME?.uid !== uid) return;
  CAN_SALES = IS_ADMIN || ["vendedor", "supervisor_vendedor"].includes(funcao);
  CAN_STOCK_EDIT = IS_ADMIN || ["vendedor", "supervisor_vendedor", "auxiliar_administrativo"].includes(funcao);
  CAN_STOCK_VIEW = CAN_STOCK_EDIT || ["tecnico", "auxiliar"].includes(funcao);
  for (const t of ["orc", "cat", "cfg", "stock"]) {
    const n = document.querySelector('[data-a="tab"][data-t="' + t + '"]');
    if (n) n.style.display = (t === "stock" ? CAN_STOCK_VIEW : CAN_SALES) ? "" : "none";
  }
}
if (typeof ME !== "undefined" && ME) stockNav();
