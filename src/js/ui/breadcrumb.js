(function() {
  var n = document.querySelector("nav.tabs"), b = document.getElementById("bc");
  if (!n || !b) return;
  function u() {
    var s = n.querySelector("button.on span") || document.querySelector("#accountItems button.on span");
    b.textContent = s ? s.textContent : "Início";
  }
  new MutationObserver(u).observe(n, { subtree: true, attributes: true, attributeFilter: ["class"] });
  u();
})();
