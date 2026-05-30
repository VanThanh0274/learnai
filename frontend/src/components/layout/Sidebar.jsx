import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Route,
  Layers,
  ClipboardList,
  GraduationCap,
  MessageCircle,
  Calculator,
  Search,
  LogOut,
  X,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import useAuthStore from "@/stores/authStore";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/documents", icon: FileText, label: "Tài liệu" },
  { to: "/learning-paths", icon: Route, label: "Lộ trình" },
  { to: "/flashcards", icon: Layers, label: "Flashcards" },
  { to: "/quizzes", icon: ClipboardList, label: "Đề ôn tập" },
  { to: "/exams", icon: GraduationCap, label: "Đề kiểm tra" },
  { to: "/chat", icon: MessageCircle, label: "Chat AI" },
  { to: "/solver", icon: Calculator, label: "Giải bài tập" },
  { to: "/search", icon: Search, label: "Tìm kiếm" },
];

export default function Sidebar({ onClose }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside
      className="flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar"
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-6">
        <NavLink to="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white font-bold text-sm">
            L
          </div>
          <span className="text-xl font-bold text-primary">LearnAI</span>
        </NavLink>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <Separator />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-text-muted hover:bg-muted hover:text-text-primary"
                )
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
          
          {user?.role === "admin" && (
            <>
              <div className="my-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Quản trị
              </div>
              <NavLink
                to="/admin"
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-red-500/10 text-red-600"
                      : "text-text-muted hover:bg-muted hover:text-text-primary"
                  )
                }
              >
                <ShieldAlert className="h-5 w-5" />
                Admin Panel
              </NavLink>
            </>
          )}
        </nav>
      </ScrollArea>

      <Separator />

      {/* User section */}
      <div className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {user?.username?.charAt(0)?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.username || "User"}
            </p>
            <p className="text-xs text-text-muted truncate">
              {user?.email || ""}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title="Đăng xuất"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
