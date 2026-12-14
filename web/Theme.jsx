import React, { useState, useEffect, useRef } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
const modes = { system: Monitor, light: Sun, dark: Moon };
const prefers = matchMedia("(prefers-color-scheme: dark)");
let current = "system";
function sync() {
  try {
    const saved = localStorage.getItem("td-theme");
    current = Object.hasOwn(modes, saved) ? saved : "system";
  } catch {}
  apply();
}
function apply() {
  document.documentElement.dataset.theme =
    current === "system" ? (prefers.matches ? "dark" : "light") : current;
  window.dispatchEvent(new Event("theme-change"));
}
sync();
prefers.addEventListener("change", apply);
window.addEventListener("storage", (e) => {
  if (e.key === "td-theme") sync();
});
export function Theme() {
  const [mode, set] = useState(current),
    [open, O] = useState(false);
  const node = useRef();
  useEffect(() => {
    const close = (e) => {
      if (!node.current?.contains(e.target) || e.key === "Escape") O(false);
    };
    const update = () => set(current);
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    window.addEventListener("theme-change", update);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
      window.removeEventListener("theme-change", update);
    };
  }, []);
  const Icon = modes[mode];
  return (
    <div className="theme" ref={node}>
      <button
        title={"Theme · " + mode}
        aria-label="Theme"
        aria-expanded={open}
        onClick={() => O(!open)}
      >
        <Icon />
      </button>
      {open && (
        <div className="themeMenu">
          {Object.entries(modes).map(([name, Symbol]) => (
            <button
              key={name}
              aria-pressed={name === mode}
              onClick={() => {
                current = name;
                try {
                  localStorage.setItem("td-theme", name);
                } catch {}
                apply();
                O(false);
                node.current.firstChild.focus();
              }}
            >
              <Symbol />
              {name[0].toUpperCase() + name.slice(1)}
              {mode === name && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
