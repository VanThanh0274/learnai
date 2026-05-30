import { Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import useThemeStore from "@/stores/themeStore";
import { useEffect } from "react";

export default function ThemeToggle() {
  const { dark, toggleTheme } = useThemeStore();

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, []);

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={dark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
    >
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
}
