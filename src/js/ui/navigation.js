(function() {
  const nav = document.querySelector("nav.tabs"), menu = document.getElementById("accountMenu"), items = document.getElementById("accountItems"), trigger = document.getElementById("accountToggle"), person = document.getElementById("hav"), overlay = document.getElementById("accountOverlay");
  let opener = null;
  const compact = () => matchMedia("(max-width:1199px)").matches;
  function close() {
    if (menu.hidden) return;
    menu.hidden = true;
    overlay.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    person.setAttribute("aria-expanded", "false");
    document.body.classList.remove("account-open");
    if (opener?.isConnected) opener.focus();
  }
  function open(b) {
    if (!menu.hidden) {
      close();
      return;
    }
    opener = b;
    menu.hidden = false;
    overlay.hidden = !compact();
    trigger.setAttribute("aria-expanded", "true");
    person.setAttribute("aria-expanded", "true");
    document.body.classList.add("account-open");
    items.querySelector('button:not([style*="display: none"])')?.focus();
  }
  window.syncNavigation = function() {
    for (const t of ["perfil", "cfg", "usr"]) {
      const b = nav.querySelector('[data-t="' + t + '"]');
      if (b) items.append(b);
    }
    const foot = nav.querySelector(".sbx");
    for (const t of ["home", "orc", "cat", "stock", "ponto"]) {
      const b = nav.querySelector('[data-t="' + t + '"]');
      if (b) nav.insertBefore(b, foot);
    }
    items.querySelectorAll("[data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === tab));
    const install = document.getElementById("pwaInstall");
    if (install) items.append(install);
    const bc = document.getElementById("bc");
    if (bc && ["perfil", "cfg", "usr"].includes(tab)) bc.textContent = { perfil: "Perfil", cfg: "Ajustes", usr: "Usuários" }[tab];
  };
  trigger.addEventListener("click", () => open(trigger));
  person.addEventListener("click", () => open(person));
  overlay.addEventListener("click", close);
  document.getElementById("accountClose").addEventListener("click", close);
  document.addEventListener("click", (e) => {
    if (e.target.closest("#accountItems [data-a=tab],#headerLogout,nav.tabs button")) close();
    else if (!menu.hidden && !compact() && !menu.contains(e.target) && !person.contains(e.target) && !trigger.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (menu.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
    if (e.key === "Tab" && compact()) {
      const buttons = [...menu.querySelectorAll("button")].filter((b) => b.getClientRects().length);
      const first = buttons[0], last = buttons.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  window.addEventListener("resize", close);
  new MutationObserver(() => {
    if (!document.getElementById("gate").hidden) close();
  }).observe(document.getElementById("gate"), { attributes: true, attributeFilter: ["hidden"] });
})();
