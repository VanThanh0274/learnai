import { NavLink, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  MessageCircle,
  GraduationCap,
  MoreHorizontal,
  Route,
  Layers,
  ClipboardList,
  Calculator,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const mainTabs = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Trang chủ" },
  { to: "/documents", icon: FileText, label: "Tài liệu" },
  { to: "/chat", icon: MessageCircle, label: "Chat AI" },
  { to: "/exams", icon: GraduationCap, label: "Đề thi" },
];

const moreTabs = [
  { to: "/learning-paths", icon: Route, label: "Lộ trình" },
  { to: "/flashcards", icon: Layers, label: "Flashcards" },
  { to: "/quizzes", icon: ClipboardList, label: "Đề ôn tập" },
  { to: "/solver", icon: Calculator, label: "Giải bài" },
];

export default function MobileBottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  // Check if current route matches any "more" tab
  const isMoreActive = moreTabs.some((tab) =>
    location.pathname.startsWith(tab.to)
  );

  return (
    <>
      {/* More panel overlay */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 md:hidden rounded-t-2xl bg-card border-t border-border shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <h3 className="text-sm font-semibold text-foreground">Thêm</h3>
                <button
                  onClick={() => setMoreOpen(false)}
                  className="p-1 rounded-full hover:bg-muted transition-colors"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                {moreTabs.map((tab) => {
                  const TabIcon = tab.icon;
                  return (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex flex-col items-center gap-1 rounded-xl py-3 px-1 transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted"
                      )
                    }
                  >
                    <TabIcon className="h-5 w-5" />
                    <span className="text-[11px] font-medium leading-tight text-center">
                      {tab.label}
                    </span>
                  </NavLink>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom navigation bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 md:hidden border-t border-border bg-card/90 backdrop-blur-lg">
        <div className="flex items-center justify-around px-1 pt-1 pb-[calc(0.35rem+env(safe-area-inset-bottom))]">
          {mainTabs.map((tab) => {
            const TabIcon = tab.icon;
            return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-0.5 min-w-[4rem] py-1.5 px-2 rounded-xl transition-colors relative",
                  isActive ? "text-primary" : "text-muted-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div
                      layoutId="bottomNavIndicator"
                      className="absolute -top-1 w-8 h-0.5 rounded-full bg-primary"
                      transition={{ type: "spring", damping: 20, stiffness: 300 }}
                    />
                  )}
                  <TabIcon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 1.8} />
                  <span className="text-[10px] font-medium leading-tight">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
            );
          })}

          {/* More button */}
          <button
            onClick={() => setMoreOpen(!moreOpen)}
            className={cn(
              "flex flex-col items-center gap-0.5 min-w-[4rem] py-1.5 px-2 rounded-xl transition-colors relative",
              isMoreActive || moreOpen
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            {(isMoreActive || moreOpen) && (
              <motion.div
                layoutId="bottomNavIndicator"
                className="absolute -top-1 w-8 h-0.5 rounded-full bg-primary"
                transition={{ type: "spring", damping: 20, stiffness: 300 }}
              />
            )}
            <MoreHorizontal
              className="h-5 w-5"
              strokeWidth={isMoreActive || moreOpen ? 2.5 : 1.8}
            />
            <span className="text-[10px] font-medium leading-tight">Thêm</span>
          </button>
        </div>
      </nav>
    </>
  );
}
