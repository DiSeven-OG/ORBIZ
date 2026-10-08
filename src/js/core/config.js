// core/config.js
const ORBIZ_FORNECEDOR_API_URL = "";
const FORNECEDORES_PADRAO = [
  { nome: "GoOn", cnpj: "01397852000550" },
  { nome: "Som Maior", cnpj: "00155854100147" },
  { nome: "Discabos", cnpj: "00898953000461" },
  { nome: "Biltech", cnpj: "12847675100230" },
  { nome: "Nortul", cnpj: "15077857000187" },
  { nome: "Audiogene", cnpj: "07386109000158" },
  { nome: "Controlart", cnpj: "28436336000200" },
  { nome: "Chiave", cnpj: "09380263000148" },
  { nome: "Lumibras", cnpj: "87847711000184" }
];
const FIREBASE_CONFIG = window.ORBIZ_RUNTIME.firebase;
const FBV = "10.12.2", ADMIN_DOMAIN = "orbiz.app", ORBIZ = "./assets/images/brand-89a7a5db1f0e.webp";
let FB = null, ME = null, UP = null, IS_ADMIN = false, CAN_SALES = false, CAN_STOCK_VIEW = false, CAN_STOCK_EDIT = false, SYNC = {}, pt2;
const ERR = { "auth/invalid-credential": "Usuário/e-mail ou senha incorretos.", "auth/wrong-password": "Usuário/e-mail ou senha incorretos.", "auth/user-not-found": "Usuário/e-mail ou senha incorretos.", "auth/invalid-email": "E-mail inválido.", "auth/email-already-in-use": "Este e-mail já está cadastrado.", "auth/weak-password": "Senha fraca: use ao menos 8 caracteres.", "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos.", "auth/network-request-failed": "Sem conexão com a internet.", "auth/popup-closed-by-user": "Login cancelado.", "auth/user-disabled": "Esta conta foi desativada.", "permission-denied": "Sem permissão. Confira as regras do Firestore." };
const em = (e) => ERR[e && e.code] || "Erro: " + (e && (e.code || e.message) || e);
const G = () => $("#gate");
function ge(m, ok) {
  const b = document.querySelector(".gbox");
  if (!b) return;
  b.querySelectorAll(".gerr,.gok").forEach((x) => x.remove());
  const d = document.createElement("div");
  d.className = ok ? "gok" : "gerr";
  d.textContent = m;
  (b.querySelector(".gs") || b.firstChild).after(d);
}
