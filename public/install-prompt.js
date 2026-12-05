// Captura o evento antes de o React carregar a página inicial.
window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  window.medfreelaInstallPrompt = event;
  window.dispatchEvent(new Event("medfreela:installable"));
});

window.addEventListener("appinstalled", function () {
  window.medfreelaInstallPrompt = null;
});
