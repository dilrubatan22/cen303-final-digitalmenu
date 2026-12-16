// Kayıtlı temayı (yoksa sistem tercihini) sayfa çizilmeden önce uygular.
(function applySavedTheme() {
  let savedTheme = null;
  try {
    savedTheme = JSON.parse(localStorage.getItem("kalorimenu-tema"));
  } catch (error) {
    // localStorage kapalıysa sistem tercihi kullanılır.
  }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = savedTheme ? savedTheme === "koyu" : prefersDark;
  document.documentElement.classList.toggle("dark", isDark);
})();
