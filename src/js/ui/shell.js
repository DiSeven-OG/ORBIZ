// ui/shell.js
function render() {
  if (typeof syncNavigation === "function") syncNavigation();
  if (!CAN_SALES) {
    cur = null;
    if (["orc", "cat", "forn", "cfg"].includes(tab)) tab = "home";
  }
  if (tab === "stock" && !CAN_STOCK_VIEW) tab = "home";
  if (tab === "usr" && !IS_ADMIN) tab = "home";
  document.body.classList.toggle("ed", !!cur);
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.t == tab || tab == "forn" && b.dataset.t == "cat"));
  const f = $("#fab");
  f.style.display = "none";
  subbar();
  if (cur) return edit();
  tab == "stock" ? showEstoque() : tab == "ponto" ? showPonto() : tab == "home" ? showHome() : tab == "perfil" ? showPerfil() : tab == "usr" ? showUsers() : tab == "orc" ? listOrc() : tab == "cat" ? showCat() : tab == "forn" ? showForn() : showCfg();
}
const IC = { "home": '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10M10 20v-6h4v6"/>', "vend": '<path d="M3 4h18l-7 8v7l-4 2v-9z"/>', "est": '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>', "cfg": '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', "new": '<path d="M7 3h7l5 5v13H7z"/><path d="M12 11v6M9 14h6"/>', "emp": '<path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3M3 21h18"/>', "bk": '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>', "bell": '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20h4"/>', "clk": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' };
const SEC = { "orc": ["Vendas", "Negócios", '<path d="M3 4h18l-7 8v7l-4 2v-9z"/>'], "cat": ["Catálogo", "Catálogo", '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>'], "cfg": ["Ajustes", "Empresa e backup", '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'] };
function subbar() {
  const el = $("#sub");
  if (cur) {
    el.innerHTML = "";
    return;
  }
  if (tab == "cat" || tab == "forn") {
    el.innerHTML = `<div class="sec"><div class="sh"><svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5z"></path><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"></path></svg>Catálogo</div><div class="pills"><button class="${tab == "cat" ? "on" : ""}" data-a="tab" data-t="cat">Catálogo</button><button class="${tab == "forn" ? "on" : ""}" data-a="tab" data-t="forn">Fornecedor</button></div></div>`;
    return;
  }
  const s = SEC[tab];
  if (!s) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = `<div class="sec"><div class="sh"><svg viewBox="0 0 24 24">${s[2]}</svg>${s[0]}</div><div class="pills"><button class="on" data-a="tab" data-t="${tab}">${s[1]}</button></div></div>`;
}
