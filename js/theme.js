const STORAGE_KEY = "theme";
const root = document.documentElement;

function getInitialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  localStorage.setItem(STORAGE_KEY, theme);

  const button = document.querySelector(".header__theme-toggle");
  if (button) {
    button.setAttribute(
      "aria-label",
      theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему"
    );
  }
}

root.dataset.theme = getInitialTheme();

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(root.dataset.theme);

  document
    .querySelector(".header__theme-toggle")
    .addEventListener("click", () => {
      applyTheme(root.dataset.theme === "dark" ? "light" : "dark");
    });
});