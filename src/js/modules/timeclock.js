let pontoPanel = null, pontoReport = null, pontoBusy = false;
const pontoFns = { vendedor: "Vendedor", supervisor_vendedor: "Supervisor de vendas", auxiliar_administrativo: "Auxiliar administrativo", tecnico: "Técnico", auxiliar: "Auxiliar" };
const pontoLabels = { entrada: "Entrada", saida_almoco: "Saída almoço", retorno_almoco: "Retorno almoço", saida: "Saída" };
const pontoDay = () => OrbizPontoCore.dayString(pontoServerDay ?? OrbizPontoCore.epochDay(Date.now()));
const pontoMinutes = (n) => (n < 0 ? "-" : "") + Math.floor(Math.abs(n) / 60) + "h " + String(Math.abs(n) % 60).padStart(2, "0") + "min";
function pontoStatus(message) {
  const el = document.getElementById("pontoStatus");
  if (el) el.textContent = message;
}
let pontoApi = null, pontoApiUid = null, pontoServerDay = null;
async function pontoCall(name, data) {
  if (!ME || !FB) throw Error("Entre na conta");
  if (pontoApiUid !== ME.uid) {
    pontoApi = OrbizPontoSpark.create(FB.F, FB.db, ME.uid);
    pontoApiUid = ME.uid;
  }
  try {
    const result = await pontoApi.call(name, data);
    if (name === "relogio") pontoServerDay = result.epochDay;
    if (name === "registrarPonto") pontoServerDay = OrbizPontoCore.dayNumber(result.day);
    return result;
  } catch (e) {
    throw Error(e.code === "permission-denied" ? "Operação recusada pelas regras: confira permissão, GPS, sequência e horário." : e.message);
  }
}
function pontoGps() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error("GPS indisponível"));
    navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }), () => reject(Error("GPS indisponível: permita a localização e tente novamente")), { enableHighAccuracy: true, timeout: 15100, maximumAge: 0 });
  });
}
function pontoForm(id, body, label) {
  return `<form id="${id}" class="card">${body}<button class="pri" type="submit">${label}</button></form>`;
}
const pontoReason = '<label>Justificativa (8 a 1500 caracteres)<textarea name="motivo" minlength="8" maxlength="1500" required></textarea></label>';
function pontoEmployeeOptions() {
  return (pontoPanel?.funcionarios || []).map((e) => `<option value="${esc(e.id)}">${esc(e.nome || e.id)}</option>`).join("");
}
async function showPonto() {
  const sessionUid = ME?.uid;
  pontoPanel = null;
  pontoReport = null;
  $("#app").innerHTML = '<h2>Ponto</h2><div class="card">Carregando…</div>';
  try {
    pontoServerDay = (await pontoCall("relogio", {})).epochDay;
    if (IS_ADMIN) pontoPanel = await pontoCall("listarPainel", {});
    if (tab !== "ponto" || ME?.uid !== sessionUid) return;
    $("#app").innerHTML = `<h2>Ponto</h2><p id="pontoStatus" role="status" aria-live="polite"></p><div class="card"><b>Marcações com GPS</b><p>Horário do servidor · America/Bahia · precisão máxima 50m</p><div class="row">${Object.entries(pontoLabels).map(([tipo, label]) => `<button data-p="mark" data-tipo="${tipo}">${label}</button>`).join("")}</div><div id="pontoToday"></div></div>
  ${pontoForm("pontoOccurrence", '<h3>Solicitar ocorrência</h3><label>Dia<input type="date" name="dia" required value="' + pontoDay() + '"></label><label>Tipo<select name="tipo">' + ["falta", "atraso", "esquecimento", "atestado", "servico_externo", "folga", "outro"].map((x) => `<option>${x}</option>`).join("") + "</select></label>" + pontoReason, "Solicitar ocorrência")}
  ${IS_ADMIN ? `<details open class="card"><summary>Administração do Ponto</summary><button type="button" data-p="audit">Consultar últimos 50 registros de auditoria</button><div id="pontoCadastroAudits"></div><h3>Funcionários</h3><div id="pontoEmployees"></div>${pontoForm("pontoEmployee", '<label>UID do usuário<input name="uid" required maxlength="128"></label><label>Nome<input name="nome" required minlength="2" maxlength="120"></label><label>Função<select name="funcao">' + Object.entries(pontoFns).map(([key, label]) => `<option value="${key}">${label}</option>`).join("") + '</select></label><label>Ativo<select name="ativo"><option value="true">Sim</option><option value="false">Não</option></select></label>' + pontoReason, "Salvar funcionário")}<h3>Unidades</h3><div id="pontoUnits"></div>${pontoForm("pontoUnit", '<label>Unidade<select name="id"><option>unidade1</option><option>unidade2</option></select></label><div class="row"><label>Latitude<input type="number" step="any" name="lat" min="-90" max="90" required></label><label>Longitude<input type="number" step="any" name="lng" min="-180" max="180" required></label><label>Raio (metros)<input type="number" step="any" name="raioMetros" min="1" max="1000" required value="100"></label></div><button type="button" data-p="location">Usar minha localização</button>' + pontoReason, "Salvar unidade")}<h3>Ocorrências</h3><div id="pontoOccurrences"></div>${pontoForm("pontoDecision", '<label>ID da ocorrência<input name="id" required></label><label>Decisão<select name="status"><option>aprovada</option><option>rejeitada</option></select></label>' + pontoReason, "Decidir ocorrência")}${pontoForm("pontoAdminOccurrence", '<h3>Cadastrar ocorrência administrativa</h3><label>Funcionário<select name="uid">' + pontoEmployeeOptions() + '</select></label><label>Dia<input name="dia" type="date" required></label><label>Tipo<select name="tipo">' + ["falta", "atraso", "esquecimento", "atestado", "servico_externo", "folga", "ferias", "afastamento", "outro"].map((x) => `<option>${x}</option>`).join("") + "</select></label>" + pontoReason, "Cadastrar ocorrência")}</details>` : ""}
  ${pontoForm("pontoReportForm", "<h3>Relatórios e ajustes</h3>" + (IS_ADMIN ? '<label>Funcionário<select name="uid">' + pontoEmployeeOptions() + "</select></label>" : "") + '<div class="row"><label>Início<input type="date" name="inicio" required value="' + pontoDay().slice(0, 7) + '-01"></label><label>Fim<input type="date" name="fim" required value="' + pontoDay() + '"></label></div>', "Consultar relatório")}<div id="pontoReport"></div><div id="pontoAdjustment"></div><div id="pontoAudits"></div>`;
    pontoRenderPanel();
    await pontoRefreshToday();
  } catch (e) {
    if (tab === "ponto" && ME?.uid === sessionUid) $("#app").innerHTML = '<h2>Ponto</h2><div class="card">' + esc(e.message) + "</div>";
  }
}
function pontoRenderPanel() {
  if (!pontoPanel) return;
  $("#pontoEmployees").innerHTML = pontoPanel.funcionarios.map((e) => `<p>${esc(e.nome)} · ${esc(pontoFns[e.funcao] || e.funcao)} · ${e.legacy ? "Legado: salve para ativar no Spark" : e.ativo ? "Ativo" : "Inativo"} · UID: ${esc(e.id)} <button data-p="employee" data-id="${esc(e.id)}">Editar</button></p>`).join("") || "<p>Nenhum funcionário cadastrado.</p>";
  $("#pontoUnits").innerHTML = pontoPanel.unidades.map((e) => `<p>${esc(e.id)} · ${esc(e.lat)} / ${esc(e.lng)} · ${esc(e.raioMetros)}m <button data-p="unit" data-id="${esc(e.id)}">Editar</button></p>`).join("");
  $("#pontoOccurrences").innerHTML = pontoPanel.ocorrencias.map((e) => `<p>${esc(e.dia)} · ${esc(e.uid)} · ${esc(e.tipo)} · ${esc(e.motivo)} · ${esc(e.status)}${e.status === "pendente" ? ` <button data-p="decision" data-id="${esc(e.id)}">Decidir</button>` : ""}</p>`).join("") || "<p>Nenhuma ocorrência.</p>";
}
async function pontoRefreshToday() {
  const uid = ME.uid;
  const marks = await pontoApi.daily(pontoDay());
  if (tab !== "ponto" || ME?.uid !== uid) return;
  $("#pontoToday").textContent = marks.map((m) => pontoLabels[m.tipo] + ": " + pontoTime(m.at)).join(" · ") || "Sem marcações hoje.";
}
function pontoTime(at) {
  const millis = at?.toMillis ? at.toMillis() : typeof at?.seconds === "number" ? at.seconds * 1e3 : typeof at?._seconds === "number" ? at._seconds * 1e3 : Date.parse(at);
  return Number.isFinite(millis) ? new Date(millis).toLocaleTimeString("pt-BR", { timeZone: "America/Bahia" }) : "—";
}
async function pontoLoadReport(data) {
  const sessionUid = ME?.uid;
  const report = await pontoCall("gerarRelatorio", data);
  if (tab !== "ponto" || ME?.uid !== sessionUid) return;
  pontoReport = { ...report, query: data };
  pontoRenderReport();
}
function pontoRenderReport() {
  const r = pontoReport, date = (s) => s.split("-").reverse().join("/");
  $("#pontoReport").innerHTML = `<div class="card" id="pontoPrint"><div class="ponto-report-head"><img class="ponto-report-logo" src="${LOGO}" alt="Studio Zhen"><div><div class="ponto-report-kicker">Relatório de Ponto</div><h3>${esc(r.funcionario.nome || r.uid)}</h3><div class="ponto-report-period">Período: ${esc(date(r.query.inicio))} a ${esc(date(r.query.fim))} · Horário de Bahia</div></div></div><div class="ponto-summary">${[["Trabalhadas", "workedMinutes"], ["Previstas", "expectedMinutes"], ["Extras", "extraMinutes"], ["Devidas", "debtMinutes"], ["Saldo", "balanceMinutes"]].map(([label, key]) => `<div><span>${label}</span><strong>${pontoMinutes(r.totals[key])}</strong></div>`).join("")}</div><div class="ponto-report-table" style="overflow:auto"><table><thead><tr><th>Dia</th><th>Marcações</th><th>Estado</th><th>Trabalhadas</th><th>Previstas</th><th>Extras / devidas</th><th>Ocorrências</th><th class="ponto-action-column"></th></tr></thead><tbody>${r.rows.map((row) => `<tr><td>${esc(row.day)}</td><td>${row.marcas.map((m) => esc(pontoTime(m.at))).join(" / ")}</td><td>${esc(row.status)}</td><td>${row.workedMinutes === null ? "—" : pontoMinutes(row.workedMinutes)}</td><td>${pontoMinutes(row.expectedMinutes)}</td><td>${pontoMinutes(row.extraMinutes)} / ${pontoMinutes(row.debtMinutes)}</td><td>${row.ocorrencias.map((o) => esc(o.tipo + " · " + o.status + " · " + o.motivo)).join("<br>")}</td><td>${IS_ADMIN && row.day <= pontoDay() ? `<button data-p="adjust" data-day="${row.day}">Corrigir</button>` : ""}</td></tr>`).join("")}</tbody></table></div><div class="ponto-report-notes"><b>Critérios do relatório</b><p>${esc(r.policy)}</p></div></div><div class="row"><button data-p="csv">Exportar CSV</button><button data-p="print">Imprimir relatório</button></div>`;
  $("#pontoAudits").innerHTML = '<div class="card"><h3>Histórico de correções</h3>' + r.ajustes.map((a) => `<p>${esc(a.day)} · revisão ${esc(a.revision)} · autor ${esc(a.adminUid)} · ${esc(a.motivo)}<br>Antes: ${(a.antes || []).map((m) => esc(pontoTime(m.at))).join(" / ")}<br>Depois: ${(a.depois || []).map((m) => esc(pontoTime(m.at))).join(" / ")}</p>`).join("") + "</div>";
}
document.addEventListener("submit", async (event) => {
  const form = event.target, formId = form.getAttribute("id") || "";
  if (!formId.startsWith("ponto")) return;
  event.preventDefault();
  if (pontoBusy) return;
  const d = Object.fromEntries(new FormData(form));
  let name;
  if (formId === "pontoOccurrence") name = "solicitarOcorrencia";
  if (formId === "pontoDecision") name = "tratarOcorrencia";
  if (formId === "pontoAdminOccurrence") name = "cadastrarOcorrencia";
  if (formId === "pontoEmployee") {
    name = "salvarFuncionario";
    d.ativo = d.ativo === "true";
  }
  if (formId === "pontoUnit") {
    name = "salvarUnidade";
    for (const k of ["lat", "lng", "raioMetros"]) d[k] = Number(d[k]);
  }
  if (formId === "pontoAdjust") {
    name = "corrigirMarcacoes";
    d.revision = Number(d.revision);
    const row = pontoReport.rows.find((x) => x.day === d.dia);
    d.marcas = row.types.map((tipo) => ({ tipo, at: d.dia + "T" + d[tipo] + ":00-03:00" }));
  }
  pontoBusy = true;
  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  pontoStatus("Processando…");
  try {
    if (formId === "pontoReportForm") await pontoLoadReport({ ...d, uid: IS_ADMIN ? d.uid : ME.uid });
    else {
      await pontoCall(name, d);
      if (name === "corrigirMarcacoes") {
        await pontoLoadReport(pontoReport.query);
        $("#pontoAdjustment").innerHTML = "";
      } else if (IS_ADMIN) {
        pontoPanel = await pontoCall("listarPainel", {});
        pontoRenderPanel();
        for (const selector of ["#pontoReportForm [name=uid]", "#pontoAdminOccurrence [name=uid]"]) {
          const el = $(selector);
          const value = el.value;
          el.innerHTML = pontoEmployeeOptions();
          el.value = value;
        }
      }
    }
    pontoStatus("Operação concluída.");
  } catch (e) {
    pontoStatus(e.message);
  } finally {
    pontoBusy = false;
    button.disabled = false;
  }
});
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-p]");
  if (!button || pontoBusy) return;
  const action = button.dataset.p;
  try {
    if (action === "audit") {
      const r = await pontoCall("listarAuditoria");
      $("#pontoCadastroAudits").innerHTML = r.logs.map((a) => "<details><summary>" + esc(a.kind + " · " + a.target + " · revisão " + a.revision + " · " + a.adminUid + " · " + a.motivo) + "</summary><pre>" + esc(JSON.stringify({ antes: a.antes, depois: a.depois }, null, 2)) + "</pre></details>").join("") || "Nenhum registro";
    }
    if (action === "mark") {
      pontoBusy = true;
      button.disabled = true;
      pontoStatus("Obtendo GPS…");
      const gps = await pontoGps();
      await pontoCall("registrarPonto", { tipo: button.dataset.tipo, gps });
      await pontoRefreshToday();
      pontoStatus(pontoLabels[button.dataset.tipo] + " registrada.");
    }
    if (action === "location") {
      const gps = await pontoGps();
      for (const key of ["lat", "lng"]) $("#pontoUnit [name=" + key + "]").value = gps[key];
      pontoStatus("Coordenadas preenchidas. Salve a unidade para confirmar.");
    }
    if (["employee", "unit"].includes(action)) {
      const value = (action === "employee" ? pontoPanel.funcionarios : pontoPanel.unidades).find((x) => x.id === button.dataset.id);
      const form = $(action === "employee" ? "#pontoEmployee" : "#pontoUnit");
      for (const key of action === "employee" ? ["nome", "funcao", "ativo"] : ["id", "lat", "lng", "raioMetros"]) form.elements[key].value = String(value[key]);
      if (action === "employee") form.elements.uid.value = value.id;
      form.elements.motivo.value = "";
      form.scrollIntoView();
    }
    if (action === "decision") {
      $("#pontoDecision [name=id]").value = button.dataset.id;
      $("#pontoDecision").scrollIntoView();
    }
    if (action === "adjust") {
      const row = pontoReport.rows.find((x) => x.day === button.dataset.day);
      $("#pontoAdjustment").innerHTML = pontoForm("pontoAdjust", `<h3>Corrigir ${esc(row.day)}</h3><input type="hidden" name="uid" value="${esc(pontoReport.uid)}"><input type="hidden" name="dia" value="${row.day}"><input type="hidden" name="revision" value="${row.revision}">${row.types.map((tipo, i) => `<label>${pontoLabels[tipo]}<input type="time" name="${tipo}" required value="${row.marcas[i] ? pontoTime(row.marcas[i].at).slice(0, 5) : ""}"></label>`).join("")}` + pontoReason, "Salvar correção auditada");
      $("#pontoAdjustment").scrollIntoView();
    }
    if (action === "csv") {
      const quote = (value) => '"' + String(value ?? "").replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
      const rows = [["Dia", "Estado", "Marcações", "Trabalhadas (min)", "Previstas (min)", "Extras (min)", "Devidas (min)", "Ocorrências"], ...pontoReport.rows.map((r) => [r.day, r.status, r.marcas.map((m) => pontoTime(m.at)).join(" / "), r.workedMinutes, r.expectedMinutes, r.extraMinutes, r.debtMinutes, r.ocorrencias.map((o) => o.tipo + " " + o.status + " " + o.motivo).join(" / ")])];
      const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.map(quote).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "ponto-" + pontoReport.query.inicio + ".csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1e3);
    }
    if (action === "print") {
      document.body.classList.add("pontoPrinting");
      window.print();
      document.body.classList.remove("pontoPrinting");
    }
  } catch (e) {
    pontoStatus(e.message);
  } finally {
    pontoBusy = false;
    button.disabled = false;
  }
});
const pontoStyle = document.createElement("style");
pontoStyle.textContent = "@media print{body.pontoPrinting header,body.pontoPrinting nav,body.pontoPrinting #sub,body.pontoPrinting #fab,body.pontoPrinting #app>*{display:none!important}body.pontoPrinting #app>#pontoReport,body.pontoPrinting #pontoPrint{display:block!important}body.pontoPrinting #pontoReport>.row,body.pontoPrinting #pontoPrint button{display:none!important}body.pontoPrinting table{font-size:10px;width:100%}body.pontoPrinting main{margin-left:0!important;width:100%!important;display:block!important;margin:0;padding:0}body.pontoPrinting #print{display:none!important}}";
document.head.appendChild(pontoStyle);
