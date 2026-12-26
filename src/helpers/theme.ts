export const THEME_STORAGE_KEY = 'theme';

/**
 * Sets data-theme on <html>: the saved choice, else the system setting.
 * It runs in the head to avoid a flash of the wrong theme.
 */
export const themeScript = `(() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    let saved;
    try {
      saved = localStorage.getItem('${THEME_STORAGE_KEY}');
    } catch {}
    root.dataset.theme = saved || (media.matches ? 'dark' : 'light');
  };
  media.addEventListener('change', apply);
  apply();
})();`;
