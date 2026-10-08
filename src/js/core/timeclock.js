(function(root) {
  const roles = { vendedor: ["unidade1", 540, 300], supervisor_vendedor: ["unidade1", 540, 300], auxiliar_administrativo: ["unidade1", 480, 300], tecnico: ["unidade2", 480, 240], auxiliar: ["unidade2", 480, 240] };
  const types = ["entrada", "saida_almoco", "retorno_almoco", "saida"];
  const epochDay = (date) => Math.floor((Number(date) - 108e5) / 864e5);
  const dayString = (epoch) => new Date(epoch * 864e5).toISOString().slice(0, 10);
  function dayNumber(day) {
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error("Data inválida");
    const n = Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);
    if (!Number.isFinite(n) || dayString(n) !== day) throw Error("Data inválida");
    return n;
  }
  function plan(funcao, day) {
    const f = roles[funcao];
    if (!f) throw Error("Função inválida");
    const week = (day + 4) % 7;
    return { unidade: f[0], expectedMinutes: week === 0 ? 0 : week === 6 ? f[2] : f[1], types: week === 6 ? ["entrada", "saida"] : types, week };
  }
  const millis = (at) => typeof at?.toMillis === "function" ? at.toMillis() : typeof at?.seconds === "number" ? at.seconds * 1e3 : Date.parse(at);
  function report(employee, days, start, end, today) {
    const rows = [], totals = { workedMinutes: 0, expectedMinutes: 0, extraMinutes: 0, debtMinutes: 0, balanceMinutes: 0 };
    for (let n = dayNumber(start); n <= dayNumber(end); n++) {
      const day = dayString(n), record = days.find((d) => d.day === day), policy = plan(employee.funcao, n), seq = record?.types || policy.types, marks = record?.marcas || [], expected = record?.expectedMinutes ?? policy.expectedMinutes;
      const complete = marks.length === seq.length && marks.every((m, i) => m.tipo === seq[i] && Number.isFinite(millis(m.at)) && (i === 0 || millis(m.at) > millis(marks[i - 1].at)));
      const worked = complete ? Math.floor((millis(marks.at(-1).at) - millis(marks[0].at) - (marks.length === 4 ? millis(marks[2].at) - millis(marks[1].at) : 0)) / 6e4) : null;
      const pending = day >= today || Boolean(record && !complete), delta = pending ? null : (worked ?? 0) - expected;
      const row = { day, types: seq, expectedMinutes: expected, workedMinutes: worked, status: pending ? "pendente" : complete ? "completo" : expected ? "sem_registro" : "sem_jornada", extraMinutes: delta === null ? 0 : Math.max(delta, 0), debtMinutes: delta === null ? 0 : Math.max(-delta, 0), marcas: marks, revision: record?.revision || 0, legacy: record?.legacy || false };
      rows.push(row);
      if (!pending) {
        totals.workedMinutes += worked ?? 0;
        totals.expectedMinutes += expected;
        totals.extraMinutes += row.extraMinutes;
        totals.debtMinutes += row.debtMinutes;
      }
    }
    totals.balanceMinutes = totals.extraMinutes - totals.debtMinutes;
    return { rows, totals, policy: "Jornada padrão da função, Bahia UTC−03. Sábado: 2 marcações; domingo bloqueado. Dia atual/futuro e jornadas incompletas ficam pendentes. Sem feriados, tolerâncias ou compensação automática. Ocorrências não abonam saldo automaticamente. Relatório calculado no navegador a partir dos registros protegidos." };
  }
  const api = { roles, types, epochDay, dayString, dayNumber, plan, millis, report };
  if (typeof module !== "undefined") module.exports = api;
  else root.OrbizPontoCore = api;
})(typeof window === "undefined" ? globalThis : window);
