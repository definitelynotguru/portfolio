const root = document.documentElement;

document.getElementById('theme').addEventListener('click', () => {
  const apply = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--ground').trim();
    document.dispatchEvent(new Event('themechange'));
    localStorage.setItem('theme', root.dataset.theme);
  };
  if (document.startViewTransition) document.startViewTransition(apply);
  else apply();
});
