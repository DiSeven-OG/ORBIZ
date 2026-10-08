// modules/quotes-editor.js
function blank() {
  return { id: null, numero: Math.max(0, ...D.orc.map((o) => o.numero || 0)) + 1, cliente: "", tel: "", obs: "", status: "Rascunho", itens: [], mo: 0, desc: 0, val: +D.perfil.valPad || 15, pag: D.perfil.pagPad || "", criado: Date.now() };
}
function edit() {
  const o = cur, cs = [...new Set(D.cat.map((c) => c.cat || "Outros"))].sort();
  $("#app").innerHTML = `<div class="bar"><button data-a="back">← Voltar</button><div class="sp"></div>${o.id ? '<button data-a="dup">Duplicar</button>' : ""}</div><h2>Orçamento #${o.numero}</h2>
  <div class="card"><label>Cliente<input data-f="cliente" value="${esc(o.cliente)}"></label><div class="row"><label>Telefone / WhatsApp<input data-f="tel" inputmode="tel" value="${esc(o.tel)}"></label><label>Status<select data-f="status">${ST.map((s) => `<option ${s == o.status ? "selected" : ""}>${s}</option>`).join("")}</select></label></div></div>
  <h3>Itens</h3><div class="card"><div id="its"></div>
  <div style="margin-top:12px;padding-top:14px;border-top:1px solid var(--bd)"><div class="row"><input id="ps" placeholder="🔍 Buscar produto no catálogo… (digite o nome)" autocomplete="off" style="margin:0;flex:2 1 200px"><button data-a="addx">+ Avulso</button></div><div id="pres" class="pres"></div></div></div>
  <h3>Condições</h3><div class="card"><div class="row"><label>Mão de obra (R$)<input data-f="mo" inputmode="decimal" value="${o.mo || ""}"></label><label>Desconto (%)<input data-f="desc" inputmode="decimal" value="${o.desc || ""}"></label><label>Validade (dias)<input data-f="val" inputmode="numeric" value="${o.val ?? 15}"></label></div>
  <label>Pagamento<input data-f="pag" placeholder="Ex.: 50% entrada + 50% na entrega" value="${esc(o.pag)}"></label><label>Observações<textarea data-f="obs" rows="3">${esc(o.obs)}</textarea></label><div class="tot" id="tot"></div></div>
  ${o.id ? `<button class="dg" data-a="del">${arm == "o" ? "Confirmar exclusão" : "Excluir orçamento"}</button>` : ""}`;
  const f = $("#fab");
  f.style.display = "block";
  f.innerHTML = `<div class="in"><div><small>Total</small><b id="ftot"></b></div><button data-a="pdf">PDF</button><button data-a="wa">WhatsApp</button><button class="pri" data-a="save">Salvar</button></div>`;
  items();
}
function norm(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
function fillPick() {
  const el = $("#pres");
  if (!el) return;
  const t = norm($("#ps").value).split(/\s+/).filter(Boolean);
  if (!t.length) {
    el.innerHTML = "";
    return;
  }
  const r = D.cat.filter((c) => {
    const h = norm(c.nome + " " + (c.cat || ""));
    return t.every((w) => h.includes(w));
  }).sort((a, b) => a.nome.localeCompare(b.nome)).slice(0, 30);
  el.innerHTML = r.length ? r.map((c) => `<div class="li" data-a="addc" data-id="${c.id}">${c.img ? `<img class="th" src="${esc(c.img)}">` : ""}<div style="flex:1;min-width:0"><b>${esc(c.nome)}</b><div class="mut">${esc(c.cat || "Outros")} · ${c.preco ? brl(c.preco) + " / " + esc(c.un) : "sem preço"}</div></div><span class="pa">+ Adicionar</span></div>`).join("") : '<div class="mut" style="padding:8px 4px">Nenhum produto encontrado. Use “+ Avulso” ou cadastre no Catálogo.</div>';
}
function items() {
  const am = [.../* @__PURE__ */ new Set([...cur.itens.map((i) => i.amb).filter(Boolean), ...D.cat.map((c) => c.cat).filter(Boolean), "Som ambiente", "Rede", "Iluminação", "Automação"])];
  $("#its").innerHTML = cur.itens.length ? `<datalist id="al">${am.map((a) => `<option value="${esc(a)}">`).join("")}</datalist>` + cur.itens.map((i, n) => `<div class="item"><label class="item-product">Item<input data-i="${n}" data-k="nome" value="${esc(i.nome)}" autocomplete="off" role="combobox" aria-label="Buscar ou editar produto" aria-expanded="false" aria-controls="item-search-${n}"><div class="item-search" id="item-search-${n}" role="listbox" hidden></div></label><label>Qtd<input data-i="${n}" data-k="qtd" inputmode="decimal" value="${i.qtd}"></label><label>Preço<input data-i="${n}" data-k="preco" inputmode="decimal" value="${i.preco}"></label><button class="dg x" data-a="rm" data-n="${n}">×</button><div class="it2"><label>Ambiente<input list="al" data-i="${n}" data-k="amb" value="${esc(i.amb)}"></label><label>Tipo<select data-i="${n}" data-k="tipo"><option ${i.tipo != "Serviço" ? "selected" : ""}>Produto<option ${i.tipo == "Serviço" ? "selected" : ""}>Serviço</select></label><label>Unid.<input data-i="${n}" data-k="un" value="${esc(i.un || "un")}"></label><div class="lt" id="lt${n}">${brl(i.qtd * i.preco)}</div></div></div>`).join("") : '<div class="mut" style="padding:6px 0">Nenhum item ainda. Adicione abaixo.</div>';
  tot();
}
function itemSearch(input) {
  if (!cur) return;
  const n = Number(input.dataset.i), list = document.getElementById("item-search-" + n);
  if (!list) return;
  const terms = norm(input.value).split(/\s+/).filter(Boolean);
  const found = D.cat.filter((c) => terms.every((t) => norm(c.nome + " " + (c.cat || "")).includes(t))).slice(0, 12);
  list.innerHTML = found.length ? found.map((c) => '<button type="button" role="option" data-item-replace="' + n + '" data-product-id="' + esc(c.id) + '">' + esc(c.nome) + "<small>" + esc(brl(c.preco) + " / " + (c.un || "un")) + "</small></button>").join("") : '<div class="mut" style="padding:12px">Nenhum produto encontrado. Você pode manter o nome digitado.</div>';
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
}
document.addEventListener("focusin", (e) => {
  if (e.target.matches('input[data-k="nome"][data-i]')) {
    itemSearch(e.target);
    e.target.select();
  }
});
document.addEventListener("focusout", (e) => {
  const group = e.target.closest(".item-product");
  if (group) setTimeout(() => {
    if (!group.contains(document.activeElement)) {
      const list = group.querySelector(".item-search");
      if (list) list.hidden = true;
      group.querySelector("input")?.setAttribute("aria-expanded", "false");
    }
  }, 150);
});
document.addEventListener("click", (e) => {
  if (e.target.matches('input[data-k="nome"][data-i]')) itemSearch(e.target);
  const b = e.target.closest("[data-item-replace]");
  if (!b || !cur) return;
  const n = Number(b.dataset.itemReplace), c = D.cat.find((x) => x.id === b.dataset.productId);
  if (!c || !cur.itens[n]) return;
  Object.assign(cur.itens[n], { nome: c.nome, preco: c.preco, un: c.un || "un", img: c.img || "", tipo: c.cat === "Mão de obra" ? "Serviço" : "Produto" });
  items();
  toast("Produto substituído; quantidade e ambiente preservados.");
});
document.addEventListener("keydown", (e) => {
  const group = e.target.closest(".item-product");
  if (!group) return;
  const input = group.querySelector("input"), list = group.querySelector(".item-search");
  if (e.key === "Escape") {
    input.focus();
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    e.preventDefault();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const options = [...list.querySelectorAll("button")];
    if (options.length) {
      const i = options.indexOf(document.activeElement), next = e.key === "ArrowDown" ? (i + 1) % options.length : i <= 0 ? options.length - 1 : i - 1;
      options[next].focus();
      e.preventDefault();
    }
  }
});
function tot() {
  const c = calc(cur);
  $("#tot").innerHTML = `<div><span>Subtotal</span><span>${brl(c.sub)}</span></div><div><span>Desconto</span><span>− ${brl(c.d)}</span></div><div><span>Mão de obra</span><span>${brl(cur.mo)}</span></div><div class="g"><span>Total</span><b>${brl(c.tot)}</b></div>`;
  const f = $("#ftot");
  if (f) f.textContent = brl(c.tot);
}
function save() {
  if (!cur.cliente.trim()) return toast("Informe o cliente");
  if (!cur.id) {
    cur.id = uid();
    D.orc.push(JSON.parse(JSON.stringify(cur)));
  } else {
    const i = D.orc.findIndex((x) => x.id == cur.id);
    D.orc[i] = JSON.parse(JSON.stringify(cur));
  }
  if (persist()) toast("Orçamento salvo ✓");
}
