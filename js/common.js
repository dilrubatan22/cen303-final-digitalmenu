// Tüm sayfaların kullandığı yardımcılar: localStorage, öğe oluşturma, tema ve mobil menü.

const STORAGE_KEYS = {
  theme: "kalorimenu-tema",
  favorites: "kalorimenu-favoriler",
  allergens: "kalorimenu-alerjenler",
  plate: "kalorimenu-tabak",
  contactDraft: "kalorimenu-iletisim-taslagi",
};

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Gizli sekme gibi durumlarda kayıt yapılamaz; site yine de çalışır.
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // Silinecek kayıt yok.
  }
}

// Metinler her zaman textContent ile yazılır, innerHTML kullanılmaz.
function createElement(tagName, options = {}, children = []) {
  const element = document.createElement(tagName);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  Object.entries(options.attributes || {}).forEach(([name, value]) => {
    element.setAttribute(name, value);
  });
  element.append(...children);
  return element;
}

function setupThemeToggle() {
  const button = document.querySelector(".theme-toggle");
  const root = document.documentElement;

  function updateLabel() {
    button.textContent = root.classList.contains("dark") ? "Açık tema" : "Koyu tema";
  }

  button.addEventListener("click", () => {
    const isDark = root.classList.toggle("dark");
    writeStorage(STORAGE_KEYS.theme, isDark ? "koyu" : "acik");
    updateLabel();
  });
  updateLabel();
}

function setupMobileMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".site-nav");

  function setMenuOpen(isOpen) {
    nav.classList.toggle("is-open", isOpen);
    toggle.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.querySelector(".menu-toggle__text").textContent = isOpen ? "Menüyü kapat" : "Menüyü aç";
  }

  toggle.addEventListener("click", () => setMenuOpen(!nav.classList.contains("is-open")));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setMenuOpen(false);
      toggle.focus();
    }
  });
}

setupThemeToggle();
setupMobileMenu();
