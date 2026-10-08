// modules/catalog.js
function showCat() {
  const e = D.cat.find((c) => c.id == ed) || {};
  $("#app").innerHTML = `<h2>${ed ? "Editar item" : "Novo item"}</h2><div class="card"><label>Nome<input id="cn" value="${esc(e.nome)}"></label>
  <div class="row"><label>Categoria<input id="cc" list="cl" value="${esc(e.cat)}"></label><label>Unidade<input id="cu" value="${esc(e.un || "un")}"></label><label>Preço (R$)<input id="cp" inputmode="decimal" value="${e.preco ?? ""}"></label></div>
  ${e.centralId ? `<div class="mut" style="margin-top:-4px;margin-bottom:12px">${CAN_SALES ? "Produto do catálogo central · suas alterações serão publicadas para todos os usuários." : "Produto do catálogo central · suas alterações ficam personalizadas somente na sua conta."}</div>` : ""}${e.fornecedorCnpj ? `<div class="mut" style="margin-top:-4px;margin-bottom:12px">Fornecedor: <b>${esc(e.fornecedorNome || e.fornecedorCnpj)}</b> · CNPJ ${esc(e.fornecedorCnpj)}</div>` : ""}
  <datalist id="cl">${CATS.map((c) => `<option value="${c}">`).join("")}</datalist>
  <div class="row" style="align-items:center;margin-bottom:10px"><div id="cprev" style="flex:0 0 auto"></div><label style="flex:1 1 180px;margin:0">Imagem do produto (aparece no PDF)<input type="file" id="cimgf" accept="image/*"></label><button data-a="crmimg" style="flex:0 0 auto">Remover imagem</button></div>
  <div class="row"><button class="pri" data-a="csave">Salvar item</button>${ed ? '<button data-a="ccancel">Cancelar</button>' : ""}</div></div>
  <div class="card"><b>Importar produtos</b><div class="mut" style="margin:4px 0 10px">Aceita <b>Excel (.xlsx, .xls)</b>, <b>CSV</b>, <b>HTML</b> (tabelas de qualquer página ou sistema salvo em .html) e <b>ODS</b>. O app reconhece as colunas pelo título (Produto/Nome, Categoria, Unidade, Preço/Valor, Imagem) e mostra uma prévia antes de importar. Sem título, usa a ordem: nome; categoria; unidade; preço. Itens com o mesmo nome são atualizados.</div><input type="file" id="imp" accept=".csv,.txt,.xlsx,.xls,.xlsm,.ods,.html,.htm"><div id="impprev"></div></div>
  <div class="row" style="margin:0 0 8px"><input id="cq" placeholder="Buscar no catálogo…" style="margin:0;flex:1 1 200px"><button class="dg" data-a="cclear">${arm == "clear" ? "Confirmar: apagar tudo" : "Limpar catálogo"}</button></div><div id="clist"></div>`;
  fillCat();
  prevImg();
}
function prevImg() {
  const e = $("#cprev");
  if (e) e.innerHTML = cimg ? `<img class="th" style="width:52px;height:52px" src="${esc(cimg)}">` : "";
}
function fillCat() {
  const el = $("#clist");
  if (!el) return;
  const s = ($("#cq")?.value || "").toLowerCase();
  const items = D.cat.filter((c) => c.nome.toLowerCase().includes(s)), cs = [...new Set(items.map((c) => c.cat || "Outros"))].sort();
  el.innerHTML = cs.length ? cs.map((k) => `<h3>${esc(k)}</h3><div class="card">${items.filter((c) => (c.cat || "Outros") == k).sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => `<div class="li" style="cursor:default">${c.img ? `<img class="th" src="${esc(c.img)}">` : ""}<div data-a="cedit" data-id="${c.id}" style="flex:1;cursor:pointer;min-width:0"><b>${esc(c.nome)}</b><div class="mut">${c.preco ? brl(c.preco) + " / " + esc(c.un) : '<span style="color:var(--dg)">definir preço</span>'}${c.fornecedorCnpj ? ` · ${esc(c.fornecedorNome || "Fornecedor")}` : ""}</div></div><button type="button" data-a="cedit" data-id="${c.id}">Editar</button><button class="dg" data-a="cdel" data-id="${c.id}">${arm == c.id ? "Confirmar" : "Excluir"}</button></div>`).join("")}</div>`).join("") : '<div class="card empty"><b>Catálogo vazio</b>Cadastre seus produtos e serviços acima.</div>';
}
