(() => {
  let mode = "system";
  try {
    mode = localStorage.getItem("td-theme") || mode;
  } catch {}
  document.documentElement.dataset.theme =
    mode === "dark" ||
    (mode !== "light" && matchMedia("(prefers-color-scheme:dark)").matches)
      ? "dark"
      : "light";
})();
