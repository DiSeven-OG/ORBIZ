// modules/imports.js
function shrink(src, max = 160) {
  return new Promise((res) => {
    let done = false;
    const keep = /^(https?:)?\/\//.test(src) ? src.startsWith("//") ? "https:" + src : src : "";
    const fin = (v) => {
      if (!done) {
        done = true;
        res(v);
      }
    };
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight) || 1), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k)), cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        const x = cv.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, w, h);
        x.drawImage(im, 0, 0, w, h);
        fin(cv.toDataURL("image/jpeg", 0.78));
      } catch (e) {
        fin(keep);
      }
    };
    im.onerror = () => fin(keep);
    setTimeout(() => fin(keep), 8e3);
    im.src = src;
  });
}
function parseCSV(t) {
  t = t.replace(/^\uFEFF/, "");
  const nl = t.indexOf("\n"), h = t.slice(0, nl < 0 ? void 0 : nl), cnt = (c) => h.split(c).length, sep = cnt(";") >= cnt("	") && cnt(";") >= cnt(",") ? ";" : cnt("	") >= cnt(",") ? "	" : ",";
  const rows = [];
  let r = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch == '"') {
        if (t[i + 1] == '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += ch;
    } else if (ch == '"') q = true;
    else if (ch == sep) {
      r.push(f);
      f = "";
    } else if (ch == "\n" || ch == "\r") {
      if (ch == "\r" && t[i + 1] == "\n") i++;
      r.push(f);
      f = "";
      rows.push(r);
      r = [];
    } else f += ch;
  }
  if (f !== "" || r.length) {
    r.push(f);
    rows.push(r);
  }
  return [{ rows: rows.filter((x) => x.some((v) => String(v).trim())), imgs: null }];
}
function parseHTML(t) {
  const d = new DOMParser().parseFromString(t, "text/html"), out = [];
  d.querySelectorAll("table").forEach((tb) => {
    if (tb.querySelector("table")) return;
    const rows = [], imgs = [];
    [...tb.rows].forEach((tr) => {
      const cells = [...tr.cells];
      if (!cells.length) return;
      let im = null;
      const cs2 = cells.map((c) => {
        const g = c.querySelector("img"), src = g && (g.getAttribute("src") || g.getAttribute("data-src") || "");
        if (src && !im && /^(data:image|https?:|\/\/)/.test(src)) im = src;
        return c.textContent.replace(/\s+/g, " ").trim();
      });
      rows.push(cs2);
      imgs.push(im);
    });
    if (rows.length > 1) out.push({ rows, imgs });
  });
  return out;
}
function loadXLSX() {
  return window.XLSX ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "./vendor/xlsx.full.min.js";
    s.onload = ok;
    s.onerror = () => no(new Error("xlsx"));
    document.head.appendChild(s);
  });
}
async function parseXLS(f) {
  await loadXLSX();
  const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
  return wb.SheetNames.map((n) => ({ rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: "" }).filter((r) => r.some((v) => String(v).trim())), imgs: null }));
}
const FLD = { img: /imagem|imagens|foto|image|img|picture|miniatura/, nome: /^(nome|produto|descricao|descr|item|servico|material|artigo)/, cat: /categoria|grupo|familia|linha|departamento|classe/, un: /^(un|und|unid|unidade|medida|um)\.?$/, preco: /preco|valor|unit|venda|price/, amb: /ambiente/ };
const FN = { nome: "Nome", cat: "Categoria", un: "Unidade", preco: "Preço", img: "Imagem", amb: "Ambiente" };
const cs = (v) => v == null ? "" : String(v).replace(/\s+/g, " ").trim();
function detect(rows) {
  for (let r = 0; r < Math.min(rows.length, 25); r++) {
    const m = {};
    rows[r].forEach((v, c) => {
      const t = norm(cs(v));
      if (!t) return;
      for (const k of Object.keys(FLD)) {
        if (m[k] != null || !FLD[k].test(t)) continue;
        if (k == "preco" && /total|quant|qtd/.test(t)) continue;
        m[k] = c;
        break;
      }
    });
    if (m.nome != null && Object.keys(m).length >= 2) return { h: r, map: m };
  }
  return null;
}
function mapTable(tb) {
  const dt0 = detect(tb.rows);
  let map, start;
  if (dt0) {
    map = dt0.map;
    start = dt0.h + 1;
  } else {
    map = { nome: 0, cat: 1, un: 2, preco: 3 };
    start = /nome|produto|descri/i.test(tb.rows[0].join(" ")) ? 1 : 0;
  }
  const get = (r, k) => map[k] == null ? "" : r[map[k]];
  const out = [];
  for (let n = start; n < tb.rows.length; n++) {
    const r = tb.rows[n], nome = cs(get(r, "nome"));
    if (!nome || /^(total|subtotal|valor (produtos|servicos))/.test(norm(nome))) continue;
    let img = tb.imgs ? tb.imgs[n] : null;
    const ic = cs(get(r, "img"));
    if (!img && /^(data:image|https?:|\/\/)/.test(ic)) img = ic;
    out.push({ nome, cat: cs(get(r, "cat")) || cs(get(r, "amb")) || "Outros", un: cs(get(r, "un")) || "un", preco: num(get(r, "preco")), img: img || "" });
  }
  return { items: out, map, header: !!dt0 };
}
async function impRead(f) {
  const ext = (f.name.split(".").pop() || "").toLowerCase();
  let tbs;
  try {
    if (["xlsx", "xls", "xlsm", "ods"].includes(ext)) {
      toast("Lendo planilha…");
      tbs = await parseXLS(f);
    } else if (["html", "htm"].includes(ext)) tbs = parseHTML(await f.text());
    else tbs = parseCSV(await f.text());
  } catch (e) {
    return toast(e.message == "xlsx" ? "Sem internet para carregar o leitor de Excel. Salve como CSV ou HTML." : "Não consegui ler este arquivo");
  }
  const ms = tbs.map(mapTable).filter((m) => m.items.length);
  const best = ms.filter((m) => m.header).length ? ms.filter((m) => m.header) : ms;
  const all = best.flatMap((m) => m.items), map = (best[0] || {}).map || {};
  if (!all.length) {
    pend = [];
    $("#impprev").innerHTML = "";
    return toast(ext.startsWith("htm") ? "Nenhuma tabela de produtos encontrada no HTML" : "Nenhum produto encontrado no arquivo");
  }
  pend = all;
  const cols = Object.keys(map).map((k) => FN[k]).join(" · ");
  $("#impprev").innerHTML = `<div style="margin-top:12px"><b>${all.length} itens encontrados</b><div class="mut">Colunas reconhecidas: ${cols || "—"}${best[0] && !best[0].header ? " (sem título: usei a ordem nome; categoria; unidade; preço)" : ""}</div><div class="pv-w"><table class="pv"><tr><th>Nome<th>Categoria<th>Un.<th>Preço<th>Img</tr>${all.slice(0, 6).map((i) => `<tr><td>${esc(i.nome)}<td>${esc(i.cat)}<td>${esc(i.un)}<td>${brl(i.preco)}<td>${i.img ? "✓" : ""}</tr>`).join("")}</table></div>${all.length > 6 ? `<div class="mut">… e mais ${all.length - 6}</div>` : ""}<div class="row" style="margin-top:10px"><button class="pri" data-a="impgo">Importar ${all.length} itens</button><button data-a="impno">Cancelar</button></div></div>`;
}
async function impGo() {
  const list = pend;
  if (!list.length) return;
  pend = [];
  const withImg = list.filter((i) => i.img).length;
  if (withImg) toast("Importando imagens…");
  for (let k = 0; k < list.length; k += 8) await Promise.all(list.slice(k, k + 8).map(async (i) => {
    if (i.img) i.img = await shrink(i.img);
  }));
  let nw = 0, up = 0;
  list.forEach((x) => {
    const ex = D.cat.find((c) => c.nome.toLowerCase() == x.nome.toLowerCase());
    if (ex) {
      Object.assign(ex, { cat: x.cat, un: x.un, preco: x.preco || ex.preco, img: x.img || ex.img || "" });
      up++;
    } else {
      D.cat.push({ id: uid(), ...x });
      nw++;
    }
  });
  persist();
  showCat();
  toast(`${nw} novos · ${up} atualizados ✓`);
}
applyPerf();
