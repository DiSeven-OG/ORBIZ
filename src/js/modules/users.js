// modules/users.js
async function showUsers() {
  $("#app").innerHTML = '<div class="card mut">Carregando…</div>';
  const { F, db } = FB;
  let l = [];
  try {
    const s = await F.getDocs(F.collection(db, "users"));
    l = s.docs.map((d) => ({ ...d.data(), id: d.id }));
  } catch (e) {
    $("#app").innerHTML = '<div class="card">Sem permissão para listar usuários.</div>';
    return;
  }
  l.sort((a, b) => String(a.nome || a.email).localeCompare(String(b.nome || b.email)));
  $("#app").innerHTML = `<div class="card"><div class="ctt">Usuários (${l.length})</div>${l.map((u) => `<div class="li" style="cursor:default;flex-wrap:wrap"><div class="av">${esc((u.nome || u.email || "?")[0].toUpperCase())}</div><div style="flex:1;min-width:150px"><b>${esc(u.nome) || "(sem nome)"}</b><div class="mut">${esc(u.email)}</div><span class="tag ${u.role == "admin" ? "Aprovado" : ""}">${u.role == "admin" ? "Administrador" : "Cliente"}</span> ${u.ativo === false ? '<span class="tag Recusado">Bloqueado</span>' : ""}</div>${u.id == ME.uid ? '<span class="mut">você</span>' : `<button data-a="urole" data-id="${u.id}" data-v="${u.role}">${u.role == "admin" ? "Tornar cliente" : "Tornar admin"}</button><button class="${u.ativo === false ? "" : "dg"}" data-a="uact" data-id="${u.id}" data-v="${u.ativo === false ? 1 : 0}">${u.ativo === false ? "Ativar" : "Bloquear"}</button>`}</div>`).join("")}</div>`;
}
