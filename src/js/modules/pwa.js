(function() {
  let deferred = null, registration = null, reloading = false, updateReady = false, hadController = !!navigator.serviceWorker?.controller;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const notices = document.createElement("div");
  notices.id = "pwaNotices";
  notices.innerHTML = '<div id="pwaOffline" class="pwa-notice pwa-offline" role="status" hidden><strong>Sem conexão com a internet</strong><p>Reconecte para registrar ponto ou movimentar estoque. Aguarde a confirmação do servidor.</p></div><div id="pwaUpdate" class="pwa-notice" role="status" hidden><strong>Nova versão disponível</strong><p>Salve ou conclua o que estiver fazendo antes de atualizar.</p><button type="button" id="pwaUpdateNow" class="pri">Atualizar Orbiz</button></div>';
  document.body.append(notices);
  const dialog = document.createElement("dialog");
  dialog.id = "pwaGuide";
  dialog.setAttribute("aria-labelledby", "pwaGuideTitle");
  dialog.innerHTML = '<h2 id="pwaGuideTitle">Instalar Orbiz</h2><div id="pwaGuideText"></div><div class="pwa-guide-actions"><button type="button" id="pwaGuideClose">Fechar</button><button type="button" class="pri" id="pwaNativeInstall" hidden>Instalar agora</button></div>';
  document.body.append(dialog);
  function connectivity() {
    document.getElementById("pwaOffline").hidden = navigator.onLine !== false;
  }
  function guide() {
    if (!document.getElementById("accountMenu").hidden) document.getElementById("accountClose").click();
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    document.getElementById("pwaGuideText").innerHTML = standalone() ? "<p>A Orbiz já está aberta como aplicativo neste aparelho.</p>" : apple ? "<p>No iPhone ou iPad, abra a Orbiz no Safari:</p><ol><li>Toque em Compartilhar.</li><li>Escolha Adicionar à Tela de Início.</li><li>Ative Abrir como App da Web, se essa opção aparecer, e toque em Adicionar.</li></ol><p>Ponto e estoque precisam de internet para confirmar operações.</p>" : "<p>Instale a Orbiz para abrir pelo ícone na tela inicial.</p><ol><li>No Chrome ou Edge, abra o menu do navegador.</li><li>Escolha Instalar aplicativo ou Adicionar à tela inicial, conforme o aparelho.</li><li>Confirme a instalação.</li></ol><p>Se a opção não aparecer, acesse pelo navegador compatível. Ponto e estoque precisam de internet.</p>";
    document.getElementById("pwaNativeInstall").hidden = !deferred || standalone();
    dialog.showModal();
  }
  document.getElementById("pwaGuideClose").onclick = () => dialog.close();
  document.getElementById("pwaNativeInstall").onclick = async () => {
    if (!deferred) return;
    const event = deferred;
    deferred = null;
    document.getElementById("pwaNativeInstall").hidden = true;
    await event.prompt();
    await event.userChoice;
    dialog.close();
  };
  function installControls() {
    const items = document.getElementById("accountItems");
    if (items && !document.getElementById("pwaInstall")) {
      const b = document.createElement("button");
      b.id = "pwaInstall";
      b.type = "button";
      b.dataset.pwa = "install";
      b.textContent = "Instalar Orbiz";
      items.append(b);
    }
    const footer = document.querySelector("#gate .login-bottom");
    if (footer && !footer.querySelector("[data-pwa]")) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pwa-login-install";
      b.dataset.pwa = "install";
      b.textContent = "Instalar Orbiz";
      footer.prepend(b);
    }
    document.querySelectorAll("[data-pwa=install]").forEach((b) => b.hidden = standalone());
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-pwa=install]")) guide();
  });
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    if (dialog.open) document.getElementById("pwaNativeInstall").hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    dialog.close();
    installControls();
  });
  window.addEventListener("offline", connectivity);
  window.addEventListener("online", () => {
    connectivity();
    registration?.update().catch(() => {
    });
  });
  connectivity();
  installControls();
  new MutationObserver(installControls).observe(document.getElementById("gate"), { childList: true, subtree: true });
  function available() {
    updateReady = true;
    document.getElementById("pwaUpdate").hidden = false;
  }
  document.getElementById("pwaUpdateNow").onclick = () => {
    if (navigator.onLine === false) return;
    const busy = typeof estoqueBusy !== "undefined" && estoqueBusy || document.querySelector("#pontoStatus")?.textContent === "Processando…";
    if (busy) {
      alert("Aguarde a operação terminar antes de atualizar.");
      return;
    }
    if (!confirm("Atualizar a Orbiz? Conclua ou salve seus formulários antes. A tela será recarregada.")) return;
    reloading = true;
    if (registration?.waiting) registration.waiting.postMessage({ type: "ORBIZ_ACTIVATE" });
    else location.reload();
  };
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading) location.reload();
      else if (hadController) available();
      hadController = true;
    });
    navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" }).then((r) => {
      registration = r;
      if (r.waiting) available();
      r.addEventListener("updatefound", () => {
        const worker = r.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) available();
        });
      });
    }).catch(() => {
      const b = document.querySelector("#pwaGuideText");
      if (dialog.open) b.textContent = "Não foi possível preparar a instalação agora. Tente novamente com internet.";
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && navigator.onLine) registration?.update().catch(() => {
      });
    });
  }
})();
