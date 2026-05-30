import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import MobileBottomNav from "./MobileBottomNav";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import AchievementToastContainer from "@/components/shared/AchievementToast";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/documents": "Tài liệu",
  "/learning-paths": "Lộ trình học tập",
  "/flashcards": "Flashcards",
  "/quizzes": "Đề ôn tập",
  "/exams": "Đề kiểm tra",
  "/chat": "Chat AI",
  "/solver": "Giải bài tập",
  "/profile": "Hồ sơ cá nhân",
};

function getTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  const match = Object.entries(pageTitles).find(([path]) =>
    pathname.startsWith(path)
  );
  return match ? match[1] : "LearnAI";
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = getTitle(location.pathname);

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <Sidebar onClose={() => {}} />
      </div>

      {/* Mobile sidebar (via Sheet) */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar onClose={() => setSidebarOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <MobileBottomNav />

      <AchievementToastContainer />
    </div>
  );
}
