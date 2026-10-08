// modules/quotes-list.js
function listOrc() {
  const all = D.orc, ap = all.filter((o) => o.status == "Aprovado").reduce((a, o) => a + calc(o).tot, 0), ab = all.filter((o) => o.status == "Enviado").reduce((a, o) => a + calc(o).tot, 0);
  $("#app").innerHTML = `<div class="stats"><div class="stat hl"><small>Aprovado</small><b>${brl(ap)}</b></div><div class="stat"><small>Em aberto</small><b>${brl(ab)}</b></div><div class="stat"><small>Negócios</small><b>${all.length}</b></div></div>
  <div class="bar"><input id="q" placeholder="Buscar cliente…" value="${esc(q)}" style="flex:2;margin:0"><select id="fs" style="flex:1;margin:0"><option value="">Todos</option>${ST.map((s) => `<option ${s == fs ? "selected" : ""}>${s}</option>`).join("")}</select><button class="lime" data-a="new">+ Novo negócio</button></div><div class="card" id="ol"></div>`;
  fillOrc();
}
function fillOrc() {
  const l = [...D.orc].filter((o) => (!fs || o.status == fs) && (o.cliente || "").toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.numero - a.numero);
  $("#ol").innerHTML = l.length ? l.map((o) => `<div class="li" data-a="open" data-id="${o.id}"><div class="av">${esc((o.cliente || "?")[0].toUpperCase())}</div><div style="flex:1;min-width:0"><b>${esc(o.cliente) || "(sem cliente)"}</b><div class="mut">#${o.numero} · ${dt(o.criado)} · <span class="tag ${o.status}">${o.status}</span></div></div><div class="r"><b>${brl(calc(o).tot)}</b></div></div>`).join("") : `<div class="empty"><b>Nenhum negócio</b>Cadastre itens em Estoque › Catálogo e crie o primeiro.</div>`;
}
