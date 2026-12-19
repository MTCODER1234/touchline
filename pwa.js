// Makes the game installable and playable offline
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

let installEvent = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; showInstall(); });
addEventListener('appinstalled', () => { installEvent = null; showInstall(); });

// The start screen has an empty slot that gets a button when the browser allows installing
function showInstall() {
  const slot = document.getElementById('install');
  if (slot) slot.innerHTML = installEvent ? '<button class="ghost" style="width:100%" data-v="install">Install the app</button>' : '';
}
async function install() {
  const e = installEvent;
  installEvent = null;
  if (e) { e.prompt(); await e.userChoice; }
}
