// modules/quote-documents.js
async function pdfPrint() {
  const o = cur, c = calc(o), E = D.emp || {};
  const Un = (u) => {
    u = String(u || "un").trim();
    return u.charAt(0).toUpperCase() + u.slice(1);
  };
  const isS = (i) => i.tipo == "Serviço", L = o.itens;
  const row = (i) => `<tr><td class="ct">${esc(i.amb)}</td><td class="ct">${esc(i.nome)}</td><td class="ct">${(+i.qtd || 0).toLocaleString("pt-BR")} ${esc(Un(i.un))}</td><td class="ct">${brl(i.qtd * i.preco)}</td></tr>`;
  const sec = (tt, lab, list) => list.length ? `<h4>${tt}:</h4><table><colgroup><col style="width:24%"><col style="width:46%"><col style="width:14%"><col style="width:16%"></colgroup><thead><tr><th>Ambiente<th>${lab}<th>Quant.<th>Total</tr></thead><tbody>${list.map(row).join("")}</tbody></table><div class="sm sub"><span>Valor ${tt.toLowerCase()}:</span><span>${brl(list.reduce((a, i) => a + i.qtd * i.preco, 0))}</span></div>` : "";
  const amb = /* @__PURE__ */ new Map();
  L.forEach((i) => {
    const k = (i.amb || "").trim() || "Sem ambiente";
    amb.set(k, (amb.get(k) || 0) + i.qtd * i.preco);
  });
  const hasAmb = L.some((i) => (i.amb || "").trim());
  $("#print").innerHTML = `<div class="ph"><div><img src="${LOGO}" alt="Studio Zhen"></div><div class="ti">Orçamento</div><div class="nu">Nº ${o.numero}</div></div>
  <div class="inf"><div class="nm">${esc(E.nome)}</div><div>${dt(o.criado)}</div><div><b>Endereço:</b><span>${esc(E.end)}</span></div><div><b>Validade:</b><span>${o.val ?? 15} dias</span></div><div><b>Cidade:</b><span>${esc(E.cidade)}</span></div><div><b>Telefone:</b><span>${esc(E.tel)}</span></div><div><b>CNPJ:</b><span>${esc(E.cnpj)}</span></div><div><b>IE:</b><span>${esc(E.ie)}</span></div></div>
  <div class="cl"><b>Cliente:</b>${esc(o.cliente)}${o.tel ? " · " + esc(o.tel) : ""}</div>
  ${sec("Produtos", "Produto", L.filter((i) => !isS(i)))}${sec("Serviços", "Serviço", L.filter(isS))}
  ${hasAmb ? `<div class="tt">Total por ambiente:</div>${[...amb].map(([k, v]) => `<div class="sm"><span>${esc(k)}</span><span>${brl(v)}</span></div>`).join("")}` : ""}
  <div class="tt">Total venda:</div><div class="sm"><span>Total geral:</span><span>${brl(c.sub)}</span></div><div class="sm"><span>Total desconto${o.desc ? " (" + o.desc + "%)" : ""}:</span><span>${brl(c.d)}</span></div>${o.mo ? `<div class="sm"><span>Mão de obra:</span><span>${brl(o.mo)}</span></div>` : ""}<div class="sm fin"><span>Total final:</span><span>${brl(c.tot)}</span></div>
  ${o.pag || o.obs ? `<div class="cd">${o.pag ? `<div><b>Pagamento:</b> ${esc(o.pag)}</div>` : ""}${o.obs ? `<div style="margin-top:4px">${esc(o.obs).replace(/\n/g, "<br>")}</div>` : ""}</div>` : ""}
  <div class="sg"><div>${esc(o.cliente)}</div><div>${esc(E.nome)}</div></div>`;
  await Promise.all([...document.querySelectorAll("#print img")].map((im) => im.complete ? 0 : new Promise((r) => {
    im.onload = im.onerror = r;
    setTimeout(r, 4100);
  })));
  window.print();
}
function buildPdf(o, E, logo) {
  const M = 28, PW = 595, PH = 842, W = PW - 2 * M, CW = 0.6, sz = 9, lh = 11.5, c0 = calc(o);
  const Un = (u) => {
    u = String(u || "un").trim();
    return u.charAt(0).toUpperCase() + u.slice(1);
  };
  const S = (t) => String(t ?? "").replace(/[\u2012-\u2015\u2212]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u00A0\u202F]/g, " ").replace(/[^\x20-\xFF]/g, "?");
  const pe = (t) => S(t).replace(/([\\()])/g, "\\$1");
  const P = [];
  let c, y;
  const np = () => {
    c = [];
    P.push(c);
    y = M;
  };
  np();
  const tw = (s, z) => S(s).length * CW * z;
  const tx = (s, x, yy, z, b) => c.push(`BT /F${b ? 2 : 1} ${z} Tf ${x.toFixed(2)} ${(PH - yy).toFixed(2)} Td (${pe(s)}) Tj ET`);
  const ln = (x1, y1, x2, y2, w) => c.push(`${w || 0.6} w ${x1.toFixed(2)} ${(PH - y1).toFixed(2)} m ${x2.toFixed(2)} ${(PH - y2).toFixed(2)} l S`);
  const bx = (x, yy, w, h) => c.push(`.6 w ${x.toFixed(2)} ${(PH - yy - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  const wrap = (t, z, w) => {
    const m = Math.max(1, Math.floor(w / (CW * z))), out2 = [];
    String(t ?? "").split("\n").forEach((par) => {
      let l = "";
      par.split(/\s+/).filter(Boolean).forEach((wd) => {
        while (S(wd).length > m) {
          if (l) {
            out2.push(l);
            l = "";
          }
          out2.push(wd.slice(0, m));
          wd = wd.slice(m);
        }
        if ((l ? l.length + 1 : 0) + wd.length > m) {
          out2.push(l);
          l = wd;
        } else l = l ? l + " " + wd : wd;
      });
      out2.push(l);
    });
    return out2.length ? out2 : [""];
  };
  const need = (h) => {
    if (y + h > PH - M - 14) {
      np();
      return true;
    }
    return false;
  };
  const sm = (a, v, b, z = 9) => {
    need(z + 8);
    tx(a, M + W * 0.52, y + z + 2, z, b);
    tx(v, M + W - tw(v, z), y + z + 2, z, b);
    y += z + 6;
  };
  const cell = (x, w, k, v, b) => {
    const kk = k ? k + " " : "", ls = wrap(v, sz, w - tw(kk, sz));
    if (kk) tx(kk, x, y + sz, sz, 1);
    ls.forEach((t, i) => tx(t, x + tw(kk, sz), y + sz + i * lh, sz, b));
    return ls.length;
  };
  const hh = 40;
  if (logo) {
    const lw = logo.w / logo.h * hh;
    c.push(`q ${lw.toFixed(2)} 0 0 ${hh} ${M} ${(PH - y - hh).toFixed(2)} cm /Im1 Do Q`);
  }
  tx("Orçamento", M + W / 2 - tw("Orçamento", 13) / 2, y + 26, 13);
  const nn = "Nº " + o.numero;
  tx(nn, M + W - tw(nn, 13), y + 26, 13, 1);
  y += hh + 8;
  const R = M + W * 0.58, LW = W * 0.58 - 10, RW = W * 0.42;
  const irow = (a, b) => {
    const N = Math.max(cell(M, LW, ...a), cell(R, RW, ...b));
    y += N * lh + 1;
  };
  irow(["", E.nome, 1], ["", dt(o.criado)]);
  irow(["Endereço:", E.end], ["Validade:", (o.val ?? 15) + " dias"]);
  irow(["Cidade:", E.cidade], ["Telefone:", E.tel]);
  irow(["CNPJ:", E.cnpj], ["IE:", E.ie]);
  ln(M, y + 2, M + W, y + 2, 1.4);
  y += 10;
  y += cell(M, W, "Cliente:", o.cliente + (o.tel ? " - " + o.tel : "")) * lh + 8;
  const cols = [0.24, 0.46, 0.14, 0.16].map((f) => f * W), cx = [];
  let ax = M;
  cols.forEach((w) => {
    cx.push(ax);
    ax += w;
  });
  const thd = (lab) => {
    ["Ambiente", lab, "Quant.", "Total"].forEach((t, i) => tx(t, cx[i] + 4, y + 11, 8.5));
    cols.forEach((w, i) => bx(cx[i], y, w, 16));
    y += 16;
  };
  const tbl = (tt, lab, list) => {
    if (!list.length) return;
    need(70);
    tx(tt + ":", M, y + 12, 11, 1);
    y += 18;
    thd(lab);
    list.forEach((i) => {
      const cells = [i.amb, i.nome, (+i.qtd || 0).toLocaleString("pt-BR") + " " + Un(i.un), brl(i.qtd * i.preco)];
      const wl = cells.map((t, k) => wrap(t, sz, cols[k] - 8)), N = Math.max(...wl.map((a) => a.length)), h = N * lh + 8;
      if (need(h + 16)) thd(lab);
      cols.forEach((w, k) => {
        bx(cx[k], y, w, h);
        wl[k].forEach((t, j) => tx(t, cx[k] + w / 2 - tw(t, sz) / 2, y + 4 + sz + j * lh, sz));
      });
      y += h;
    });
    y += 6;
    sm("Valor " + tt.toLowerCase() + ":", brl(list.reduce((a, i) => a + i.qtd * i.preco, 0)), 1);
    y += 6;
  };
  const L2 = o.itens;
  tbl("Produtos", "Produto", L2.filter((i) => i.tipo != "Serviço"));
  tbl("Serviços", "Serviço", L2.filter((i) => i.tipo == "Serviço"));
  const amb = /* @__PURE__ */ new Map();
  L2.forEach((i) => {
    const k = (i.amb || "").trim() || "Sem ambiente";
    amb.set(k, (amb.get(k) || 0) + i.qtd * i.preco);
  });
  if (L2.some((i) => (i.amb || "").trim())) {
    need(40);
    tx("Total por ambiente:", M, y + 12, 11, 1);
    y += 18;
    [...amb].forEach(([k, v]) => sm(k, brl(v), 0));
  }
  need(90);
  y += 8;
  tx("Total venda:", M, y + 12, 11, 1);
  y += 20;
  sm("Total geral:", brl(c0.sub), 0);
  sm("Total desconto" + (o.desc ? " (" + o.desc + "%)" : "") + ":", brl(c0.d), 0);
  if (o.mo) sm("Mão de obra:", brl(o.mo), 0);
  ln(M + W * 0.52, y, M + W, y, 0.8);
  y += 4;
  sm("Total final:", brl(c0.tot), 1, 11);
  if (o.pag || o.obs) {
    y += 10;
    if (o.pag) {
      need(30);
      y += cell(M, W, "Pagamento:", o.pag) * lh + 4;
    }
    if (o.obs) wrap(o.obs, sz, W).forEach((t) => {
      need(lh);
      tx(t, M, y + sz, sz);
      y += lh;
    });
  }
  need(90);
  y += 60;
  const sw = (W - 46) / 2;
  [[M, o.cliente], [M + sw + 46, E.nome]].forEach(([x, t]) => {
    ln(x, y, x + sw, y, 0.8);
    wrap(t, 8.5, sw).forEach((l, j) => tx(l, x + sw / 2 - tw(l, 8.5) / 2, y + 11 + j * 10, 8.5));
  });
  P.forEach((pg, i) => {
    c = pg;
    const s = "Página " + (i + 1) + "/" + P.length;
    tx(s, M + W / 2 - tw(s, 8) / 2, PH - 14, 8);
  });
  const parts = [], offs = [];
  let len = 0;
  const put = (x) => {
    const b = typeof x == "string" ? Uint8Array.from(x, (ch) => ch.charCodeAt(0) & 255) : x;
    parts.push(b);
    len += b.length;
  };
  const obj = (n, fn) => {
    offs[n] = len;
    put(n + " 0 obj\n");
    fn();
    put("\nendobj\n");
  };
  put("%PDF-1.4\n");
  obj(1, () => put("<</Type/Catalog/Pages 2 0 R>>"));
  obj(2, () => put("<</Type/Pages/Count " + P.length + "/Kids[" + P.map((_, i) => 6 + 2 * i + " 0 R").join(" ") + "]>>"));
  obj(3, () => put("<</Type/Font/Subtype/Type1/BaseFont/Courier/Encoding/WinAnsiEncoding>>"));
  obj(4, () => put("<</Type/Font/Subtype/Type1/BaseFont/Courier-Bold/Encoding/WinAnsiEncoding>>"));
  obj(5, () => {
    if (logo) {
      put("<</Type/XObject/Subtype/Image/Width " + logo.w + "/Height " + logo.h + "/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length " + logo.b.length + ">>\nstream\n");
      put(logo.b);
      put("\nendstream");
    } else put("null");
  });
  P.forEach((pg, i) => {
    const s = pg.join("\n");
    obj(6 + 2 * i, () => put("<</Type/Page/Parent 2 0 R/MediaBox[0 0 " + PW + " " + PH + "]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>" + (logo ? "/XObject<</Im1 5 0 R>>" : "") + ">>/Contents " + (7 + 2 * i) + " 0 R>>"));
    obj(7 + 2 * i, () => {
      put("<</Length " + s.length + ">>\nstream\n");
      put(s);
      put("\nendstream");
    });
  });
  const NO = 6 + 2 * P.length, xr = len;
  put("xref\n0 " + NO + "\n0000000000 65535 f \n");
  for (let k = 1; k < NO; k++) put(String(offs[k]).padStart(10, "0") + " 00000 n \n");
  put("trailer\n<</Size " + NO + "/Root 1 0 R>>\nstartxref\n" + xr + "\n%%EOF");
  const out = new Uint8Array(len);
  let p = 0;
  parts.forEach((b) => {
    out.set(b, p);
    p += b.length;
  });
  return out;
}
function logoJpg() {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = im.naturalWidth;
        cv.height = im.naturalHeight;
        const x = cv.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, cv.width, cv.height);
        x.drawImage(im, 0, 0);
        const b = atob(cv.toDataURL("image/jpeg", 0.9).split(",")[1]);
        res({ w: cv.width, h: cv.height, b: Uint8Array.from(b, (c) => c.charCodeAt(0)) });
      } catch (e) {
        res(null);
      }
    };
    im.onerror = () => res(null);
    im.src = LOGO;
  });
}
async function pdf() {
  const o = cur;
  let blob;
  try {
    blob = new Blob([buildPdf(o, D.emp || {}, await logoJpg())], { type: "application/pdf" });
  } catch (e) {
    return pdfPrint();
  }
  const nm = "orcamento-" + o.numero + "-" + (o.cliente || "cliente").normalize("NFD").replace(/[^\w]+/g, "_").slice(0, 30) + ".pdf";
  let dl = null;
  try {
    dl = await claude.use("downloads");
  } catch (e) {
  }
  if (dl) {
    try {
      await dl.save({ filename: nm, data: blob });
      toast("PDF gerado ✓");
    } catch (e) {
      toast("Download cancelado");
    }
    return;
  }
  const u = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = u;
  a.download = nm;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 3e3);
  toast("PDF gerado ✓");
}
function wa() {
  const o = cur, c = calc(o);
  const t = `*Studio Zhen · Orçamento #${o.numero}*
Olá, ${o.cliente}!

${o.itens.map((i) => `• ${i.nome} (${i.qtd}x) — ${brl(i.qtd * i.preco)}`).join("\n")}

${o.desc ? `Desconto: ${o.desc}%
` : ""}${o.mo ? `Mão de obra: ${brl(o.mo)}
` : ""}*Total: ${brl(c.tot)}*
${o.pag ? `Pagamento: ${o.pag}
` : ""}Validade: ${o.val ?? 15} dias`;
  const p = (o.tel || "").replace(/\D/g, "");
  window.open("https://wa.me/" + (p && p.length <= 11 ? "55" + p : p) + "?text=" + encodeURIComponent(t), "_blank");
}
