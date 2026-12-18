// Runs before the inline player, including the offline recording data.
const grooveStartup = (() => {
  const root = document.documentElement;
  const cover = document.getElementById('startup');
  const retry = document.getElementById('startRetry');
  retry.onclick = e => { e.preventDefault(); location.reload(); };
  let finished = false;
  const timeout = setTimeout(fail, 12000);
  window.addEventListener('error', fail);
  function settle() {
    finished = true;
    clearTimeout(timeout);
    window.removeEventListener('error', fail);
  }
  function fail() {
    if (finished) return;
    settle();
    root.dataset.startup = 'failed';
    // The welcome dialog otherwise makes the retry link inert.
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    document.getElementById('startStatus').textContent = '未能打开训练馆。请重新加载。';
    retry.hidden = false;
    retry.focus();
  }
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  async function ready(paint) {
    if (finished) {
      document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
      return;
    }
    try {
      // Let styles settle before waiting on fonts used by the actual entry route.
      await frame();
      if (document.fonts) await document.fonts.ready;
      if (finished) return;
      paint();
      await frame();
      if (finished) return;
      settle();
      delete root.dataset.startup;
      cover.remove();
      const welcome = document.getElementById('welcome');
      if (welcome.open) document.getElementById('welcomeTitle').focus({preventScroll:true});
      else document.querySelector('dialog[open] button')?.focus({preventScroll:true});
    } catch { fail(); }
  }
  return {ready};
})();
