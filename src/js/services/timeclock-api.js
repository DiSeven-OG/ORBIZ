(function(root) {
  const C = typeof module === "undefined" ? root.OrbizPontoCore : require("../core/timeclock");
  function create(F, db, uid) {
    const ref = (col, id) => F.doc(db, col, id), snapData = (s) => s.exists() ? s.data() : null;
    const all = async (col, filters = []) => {
      const q = F.query(F.collection(db, col), ...filters);
      const s = await F.getDocs(q);
      return s.docs.map((d) => ({ ...d.data(), id: d.id }));
    };
    const timestamp = () => F.serverTimestamp();
    async function clock() {
      if (typeof navigator !== "undefined" && navigator.onLine === false) throw Error("Sem conexão: reconecte à internet para confirmar esta operação.");
      const r = ref("pontoV3Relogio", uid);
      await F.runTransaction(db, async (tx) => {
        await tx.get(r);
        tx.set(r, { at: timestamp() });
      });
      const s = await F.getDocFromServer(r);
      return C.epochDay(s.data().at.toMillis());
    }
    async function audited(kind, target, reason, make) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) throw Error("Sem conexão: reconecte à internet para confirmar esta operação.");
      if (typeof reason !== "string" || reason.trim().length < 8) throw Error("Justificativa de pelo menos 8 caracteres obrigatória");
      const col = { funcionario: "pontoV3Funcionarios", unidade: "pontoV3Unidades", correcao: "pontoV3Dias" }[kind], r = ref(col, target);
      return F.runTransaction(db, async (tx) => {
        const old = await tx.get(r), before = snapData(old), revision = (before?.revision || 0) + 1, aid = kind + "_" + target + "_" + revision;
        const after = make(before, revision, aid);
        tx.set(r, after);
        tx.set(ref("pontoV3Auditoria", aid), { kind, target, revision, adminUid: uid, motivo: reason.trim(), createdAt: timestamp(), antes: before, depois: after });
        return { ok: true, id: aid };
      });
    }
    async function mark(d) {
      const day = await clock(), r = ref("pontoV3Dias", uid + "_" + day), emp = snapData(await F.getDoc(ref("pontoV3Funcionarios", uid)));
      if (!emp?.ativo) throw Error("Funcionário não cadastrado ou inativo");
      const plan = C.plan(emp.funcao, day);
      if (plan.week === 0) throw Error("Marcações bloqueadas aos domingos");
      const cfg = snapData(await F.getDoc(ref("pontoV3Unidades", plan.unidade))), g = d.gps;
      if (!cfg) throw Error("Unidade ainda não configurada");
      if (!g || !Number.isFinite(g.lat) || !Number.isFinite(g.lng) || !Number.isFinite(g.accuracy) || g.accuracy < 0 || g.accuracy > 50 || Math.abs(g.lat) > 90 || Math.abs(g.lng) > 180) throw Error("GPS obrigatório com precisão máxima de 50m");
      return F.runTransaction(db, async (tx) => {
        const old = await tx.get(r), before = snapData(old), slot = (before?.count || 0) + 1, seq = before?.types || plan.types;
        if (before?.mode === "correcao" || slot > seq.length) throw Error("Jornada já encerrada");
        if (seq[slot - 1] !== d.tipo) throw Error("Sequência inválida");
        const after = before ? { ...before, count: slot, revision: before.revision + 1, lastAt: timestamp(), updatedAt: timestamp() } : { uid, epochDay: day, funcao: emp.funcao, ...plan, count: 1, revision: 1, lastAt: timestamp(), updatedAt: timestamp(), mode: "registro", marcas: [], lastAuditId: "" };
        delete after.week;
        tx.set(r, after);
        tx.set(ref("pontoV3Marcacoes", uid + "_" + day + "_" + slot), { uid, epochDay: day, slot, tipo: d.tipo, at: timestamp(), position: new F.GeoPoint(g.lat, g.lng), accuracy: g.accuracy, unidade: after.unidade });
        return { ok: true, tipo: d.tipo, day: C.dayString(day) };
      });
    }
    async function daily(day) {
      const n = typeof day === "number" ? day : C.dayNumber(day), s = await F.getDoc(ref("pontoV3Dias", uid + "_" + n)), d = snapData(s);
      if (!d) return [];
      if (d.mode === "correcao") return d.marcas;
      return (await all("pontoV3Marcacoes", [F.where("uid", "==", uid), F.where("epochDay", "==", n)])).sort((a, b) => a.slot - b.slot);
    }
    async function report(d) {
      const start = C.dayNumber(d.inicio), end = C.dayNumber(d.fim);
      if (start > end || end - start > 91) throw Error("Período inválido: máximo 92 dias");
      const emp = snapData(await F.getDoc(ref("pontoV3Funcionarios", d.uid))) || snapData(await F.getDoc(ref("pontoFuncionarios", d.uid)));
      if (!emp) throw Error("Funcionário não cadastrado");
      const filters = [F.where("uid", "==", d.uid), F.where("epochDay", ">=", start), F.where("epochDay", "<=", end)];
      const [days, marks, occ, audits, legacyDays, legacyOcc, legacyAudits] = await Promise.all([all("pontoV3Dias", filters), all("pontoV3Marcacoes", filters), all("pontoV3Ocorrencias", filters), all("pontoV3Auditoria", [F.where("kind", "==", "correcao"), F.where("depois.uid", "==", d.uid), F.where("depois.epochDay", ">=", start), F.where("depois.epochDay", "<=", end)]), all("pontoDias", [F.where("uid", "==", d.uid), F.where("day", ">=", d.inicio), F.where("day", "<=", d.fim)]), all("pontoOcorrencias", [F.where("uid", "==", d.uid), F.where("dia", ">=", d.inicio), F.where("dia", "<=", d.fim)]), all("pontoAjustes", [F.where("uid", "==", d.uid), F.where("day", ">=", d.inicio), F.where("day", "<=", d.fim)])]);
      const normalized = days.map((x) => ({ ...x, day: C.dayString(x.epochDay), marcas: x.mode === "correcao" ? x.marcas : marks.filter((m) => m.epochDay === x.epochDay).sort((a, b) => a.slot - b.slot) }));
      for (const old of legacyDays) if (!normalized.some((x) => x.day === old.day)) normalized.push({ ...old, revision: 0, legacy: true });
      const result = C.report(emp, normalized, d.inicio, d.fim, C.dayString(await clock()));
      for (const row of result.rows) row.ocorrencias = [...occ.filter((o) => o.epochDay === C.dayNumber(row.day)), ...legacyOcc.filter((o) => o.dia === row.day)];
      return { uid: d.uid, funcionario: emp, ...result, ajustes: [...audits.map((a) => ({ ...a, day: C.dayString(a.depois.epochDay), antes: a.antes?.mode === "registro" ? marks.filter((m) => m.epochDay === a.antes.epochDay && m.slot <= a.antes.count).sort((x, y) => x.slot - y.slot) : a.antes?.marcas || legacyDays.find((x) => x.day === C.dayString(a.depois.epochDay))?.marcas || [], depois: a.depois.marcas })), ...legacyAudits].sort((a, b) => a.day.localeCompare(b.day) || a.revision - b.revision) };
    }
    async function call(name, d = {}) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) throw Error("Sem conexão: reconecte à internet para confirmar esta operação.");
      switch (name) {
        case "listarAuditoria":
          return { logs: await all("pontoV3Auditoria", [F.orderBy("createdAt", "desc"), F.limit(50)]) };
        case "relogio":
          return { epochDay: await clock() };
        case "registrarPonto":
          return mark(d);
        case "listarPainel": {
          const [employees, units, events, legacy] = await Promise.all([all("pontoV3Funcionarios"), all("pontoV3Unidades"), all("pontoV3Ocorrencias"), all("pontoFuncionarios")]);
          for (const e of legacy) if (!employees.some((x) => x.id === e.id)) employees.push({ ...e, legacy: true });
          return { funcionarios: employees, unidades: units.map((u) => ({ ...u, lat: u.position.latitude, lng: u.position.longitude })), ocorrencias: events.map((o) => ({ ...o, dia: C.dayString(o.epochDay) })) };
        }
        case "salvarFuncionario":
          return audited("funcionario", d.uid, d.motivo, (_old, revision, lastAuditId) => ({ nome: d.nome.trim(), funcao: d.funcao, ativo: d.ativo, revision, lastAuditId, adminUid: uid, updatedAt: timestamp() }));
        case "salvarUnidade":
          return audited("unidade", d.id, d.motivo, (_old, revision, lastAuditId) => ({ position: new F.GeoPoint(d.lat, d.lng), raioMetros: d.raioMetros, revision, lastAuditId, adminUid: uid, updatedAt: timestamp() }));
        case "solicitarOcorrencia":
        case "cadastrarOcorrencia": {
          const admin = name === "cadastrarOcorrencia", r = F.doc(F.collection(db, "pontoV3Ocorrencias"));
          await F.setDoc(r, { uid: admin ? d.uid : uid, epochDay: C.dayNumber(d.dia), tipo: d.tipo, motivo: d.motivo.trim(), status: admin ? "aprovada" : "pendente", origem: admin ? "administrador" : "funcionario", adminUid: admin ? uid : "", createdAt: timestamp() });
          return { id: r.id };
        }
        case "tratarOcorrencia":
          return F.runTransaction(db, async (tx) => {
            const r = ref("pontoV3Ocorrencias", d.id), s = await tx.get(r);
            if (!s.exists() || s.data().status !== "pendente") throw Error("Ocorrência não está pendente");
            tx.update(r, { status: d.status, decisao: d.motivo.trim(), adminUid: uid, decididoEm: timestamp() });
            return { ok: true };
          });
        case "gerarRelatorio":
          return report(d);
        case "corrigirMarcacoes": {
          const day = C.dayNumber(d.dia), emp = snapData(await F.getDoc(ref("pontoV3Funcionarios", d.uid)));
          if (!emp) throw Error("Funcionário não cadastrado");
          const plan = C.plan(emp.funcao, day), legacy = snapData(await F.getDoc(ref("pontoDias", d.uid + "_" + d.dia)));
          if (plan.week === 0) throw Error("Domingo bloqueado");
          return audited("correcao", d.uid + "_" + day, d.motivo, (before, revision, lastAuditId) => {
            if ((before?.revision || 0) !== d.revision) throw Error("Registro mudou: recarregue antes de corrigir");
            const policy = before || { uid: d.uid, epochDay: day, funcao: emp.funcao, unidade: legacy?.unidade || plan.unidade, types: legacy?.types || plan.types, expectedMinutes: legacy?.expectedMinutes ?? plan.expectedMinutes };
            const marks = d.marcas.map((m) => ({ tipo: m.tipo, at: F.Timestamp.fromDate(new Date(m.at)), unidade: policy.unidade, origem: "ajuste_administrativo" }));
            return { ...policy, count: marks.length, revision, lastAt: timestamp(), updatedAt: timestamp(), mode: "correcao", marcas: marks, lastAuditId };
          });
        }
        default:
          throw Error("Operação inválida");
      }
    }
    return { call, daily };
  }
  if (typeof module !== "undefined") module.exports = { create };
  else root.OrbizPontoSpark = { create };
})(typeof window === "undefined" ? globalThis : window);
