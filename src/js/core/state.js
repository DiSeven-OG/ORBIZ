// core/state.js
const LOGO = document.getElementById("logoEmp").src;
const ST = ["Rascunho", "Enviado", "Aprovado", "Recusado"];
const CATS = ["Automação", "Áudio e vídeo", "Iluminação", "Redes e Wi-Fi", "Segurança e câmeras", "Cortinas e motorização", "Mão de obra", "Outros"];
const KEY = "studiozhen_v1";
let D = { cat: [], orc: [], emp: defEmp(), perfil: defPerfil() }, cur = null, tab = "home", ed = null, arm = null, q = "", fs = "";
let CENTRAL_PRODUCTS = [], USER_OVERRIDES = {};
const $ = (s) => document.querySelector(s);
const brl = (n) => (+n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const num = (v) => {
  if (typeof v == "number") return isFinite(v) ? v : 0;
  let s = String(v ?? "").replace(/[R$\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return parseFloat(s) || 0;
};
function defEmp() {
  return { nome: "Lp & A Comercio De Audio, Video E Instalacoes Ltda", end: "Avenida Tancredo Neves 909, Salas 1002 E 1003", cidade: "Caminho Das Arvores, Salvador/BA", cnpj: "37.363.562/0001-00", ie: "832.378.755", tel: "(71)9 8118-1280" };
}
let cimg = "", pend = [], sv;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && x.cat && x.orc) D = x;
  } catch (e) {
  }
  D.emp = Object.assign(defEmp(), D.emp || {});
  D.perfil = Object.assign(defPerfil(), D.perfil || {});
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(D));
    return true;
  } catch (e) {
    toast("Não foi possível gravar no navegador");
    return false;
  }
}
let tt;
function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("on");
  clearTimeout(tt);
  tt = setTimeout(() => e.classList.remove("on"), 2200);
}
function calc(o) {
  const sub = o.itens.reduce((a, i) => a + i.qtd * i.preco, 0), d = sub * (o.desc || 0) / 100;
  return { sub, d, tot: sub - d + (+o.mo || 0) };
}
const dt = (t) => new Date(t || Date.now()).toLocaleDateString("pt-BR");
