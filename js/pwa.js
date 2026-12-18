(() => {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js', {scope: './'})
        .catch(error => console.warn('AurumAscend offline mode could not be enabled:', error));
    });
  }

  const buttons = [
    document.getElementById('pwa-install-button'),
    document.getElementById('pwa-install-inline')
  ].filter(Boolean);
  let installPrompt = null;

  function showButtons(show) {
    buttons.forEach(button => { button.hidden = !show; });
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    showButtons(true);
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    showButtons(false);
  });

  buttons.forEach(button => button.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    showButtons(false);
  }));
})();
