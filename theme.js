/* ─── Theme toggle ───────────────────────────────────────────────────────── */

const btn = document.getElementById("themeToggle");

function savedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (e) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch (e) {}
}

function setIcon() {
  const isLight = document.body.classList.contains("light");
  btn.textContent = isLight ? "🌙" : "☀️";
}

/* Saved choice wins; otherwise follow the system setting */
const initial = savedTheme() ||
  (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
document.body.classList.toggle("light", initial === "light");

btn.addEventListener("click", () => {
  const isLight = document.body.classList.toggle("light");
  saveTheme(isLight ? "light" : "dark");
  setIcon();
});

setIcon();
