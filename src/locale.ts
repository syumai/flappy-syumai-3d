export type Locale = "en" | "ja";

export function selectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.split("-")[0].toLowerCase();
    if (base === "ja" || base === "en") return base;
  }
  return "en";
}

const key = "flappy-syumai-3d-language";
type Preference = Locale | "auto";

export function setupLanguage(select: HTMLSelectElement, update: (locale: Locale) => void) {
  function apply(preference: Preference) {
    select.value = preference;
    const locale = preference === "auto" ? selectLocale(navigator.languages) : preference;
    document.documentElement.lang = locale;
    update(locale);
  }
  function restore() {
    let saved;
    try {
      saved = localStorage.getItem(key);
    } catch {
      // Storage can be disabled.
    }
    apply(saved === "en" || saved === "ja" ? saved : "auto");
  }
  select.addEventListener("change", () => {
    const value = select.value;
    if (value !== "ja" && value !== "en" && value !== "auto") return;
    apply(value);
    try {
      if (value === "auto") localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Keep the selection for the current page.
    }
    select.blur();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener("languagechange", () => {
    if (select.value === "auto") apply("auto");
  });
  restore();
}
