import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/shared/ThemeToggle";

export default function Header({ title, onMenuClick }) {
  return (
    <header className="sticky top-0 z-40 flex h-14 md:h-16 items-center gap-3 border-b border-border bg-card/80 px-4 md:px-6 backdrop-blur-md">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden shrink-0"
        onClick={onMenuClick}
      >
        <Menu className="h-5 w-5" />
      </Button>
      <h1 className="text-base md:text-lg font-semibold text-foreground truncate">
        {title}
      </h1>
      <div className="ml-auto shrink-0">
        <ThemeToggle />
      </div>
    </header>
  );
}
