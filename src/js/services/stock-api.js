(function(root) {
  function create(F, db, uid) {
    const ref = (id) => F.doc(db, "estoqueLoja", id);
    async function list() {
      const s = await F.getDocs(F.collection(db, "estoqueLoja"));
      return s.docs.map((d) => ({ ...d.data(), id: d.id }));
    }
    async function change(id, kind, data, motivo, revision) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) throw Error("Sem conexão: reconecte à internet para confirmar esta operação.");
      if (typeof motivo !== "string" || motivo.trim().length < 3) throw Error("Informe o motivo (mínimo 3 caracteres).");
      const r = id ? ref(id) : F.doc(F.collection(db, "estoqueLoja"));
      return F.runTransaction(db, async (tx) => {
        const s = await tx.get(r), before = s.exists() ? s.data() : null;
        if ((before?.revision || 0) !== revision) throw Error("O produto foi atualizado. Recarregue antes de tentar novamente.");
        const rev = revision + 1, mid = r.id + "_" + rev;
        let after;
        if (kind === "cadastro") {
          if (before) throw Error("Produto já cadastrado");
          after = { nome: data.nome.trim(), marca: typeof data.marca === "string" ? data.marca.trim() : "", sku: data.sku.trim(), categoria: data.categoria.trim(), unidade: data.unidade.trim(), local: data.local.trim(), minimo: Number(data.minimo), custo: Number(data.custo), quantidade: Number(data.quantidade), ativo: true, catalogoId: data.catalogoId || "" };
        } else {
          if (!before) throw Error("Produto não encontrado");
          after = { ...before };
          if (kind === "edicao") Object.assign(after, { nome: data.nome.trim(), marca: typeof data.marca === "string" ? data.marca.trim() : before.marca || "", sku: data.sku.trim(), categoria: data.categoria.trim(), unidade: data.unidade.trim(), local: data.local.trim(), minimo: Number(data.minimo), custo: Number(data.custo), ativo: data.ativo });
          else {
            if (!before.ativo) throw Error("Produto arquivado");
            const amount = Number(data.quantidade);
            if (!Number.isFinite(amount) || amount < 0 || kind !== "contagem" && amount === 0) throw Error("Quantidade inválida");
            after.quantidade = kind === "contagem" ? amount : before.quantidade + (kind === "entrada" ? amount : -amount);
          }
        }
        after.quantidade = Number(after.quantidade.toFixed(3));
        if (after.ativo === false && after.quantidade !== 0) throw Error("Zere o saldo por uma movimentação antes de arquivar.");
        if (!Number.isFinite(after.quantidade) || after.quantidade < 0) throw Error("Saldo insuficiente. A saída não pode deixar estoque negativo.");
        Object.assign(after, { revision: rev, movimentoId: mid, updatedAt: F.serverTimestamp(), autorUid: uid });
        tx.set(r, after);
        tx.set(F.doc(db, "estoqueMovimentos", mid), { produtoId: r.id, tipo: kind, delta: after.quantidade - (before?.quantidade || 0), revision: rev, autorUid: uid, at: F.serverTimestamp(), motivo: motivo.trim(), antes: before, depois: after });
        return { id: r.id };
      });
    }
    async function history(id) {
      const s = await F.getDocs(F.query(F.collection(db, "estoqueMovimentos"), F.where("produtoId", "==", id), F.orderBy("revision", "desc"), F.limit(50)));
      return s.docs.map((d) => d.data());
    }
    return { list, change, history };
  }
  if (typeof module !== "undefined") module.exports = { create };
  else root.OrbizEstoque = { create };
})(typeof window === "undefined" ? globalThis : window);
