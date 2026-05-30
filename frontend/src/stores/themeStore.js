import { create } from "zustand";

const useThemeStore = create((set) => ({
  dark:
    typeof window !== "undefined"
      ? localStorage.getItem("theme") === "dark" ||
        (!localStorage.getItem("theme") &&
          window.matchMedia("(prefers-color-scheme: dark)").matches)
      : false,
  toggleTheme: () =>
    set((state) => {
      const isDark = !state.dark;
      const root = document.documentElement;
      if (isDark) {
        root.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        root.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }
      return { dark: isDark };
    }),
}));

export default useThemeStore;
