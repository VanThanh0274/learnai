import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion"; // eslint-disable-line
import {
  FileText,
  MessageSquare,
  BookOpen,
  Flame,
  Upload,
  MessageSquarePlus,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import useAuthStore from "@/stores/authStore";
import { getDashboardStats, getDashboardActivity, getAchievements, getActivityChart } from "@/api/dashboard";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { showAchievementToast } from "@/components/shared/AchievementToast";
import AnimatedPage from "@/components/shared/AnimatedPage";
import FadeInView from "@/components/shared/FadeInView";
import { StaggerContainer, StaggerItem } from "@/components/shared/StaggerContainer";
import { staggerContainer, staggerItem } from "@/lib/motion";

const statCards = [
  {
    key: "documents",
    label: "Tài liệu",
    icon: FileText,
    gradient: "from-blue-500/15 to-cyan-500/10",
    iconBg: "bg-blue-500/15",
    iconColor: "text-blue-500",
  },
  {
    key: "conversations",
    label: "Hội thoại",
    icon: MessageSquare,
    gradient: "from-emerald-500/15 to-teal-500/10",
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-500",
  },
  {
    key: "summaries",
    label: "Tóm tắt",
    icon: BookOpen,
    gradient: "from-violet-500/15 to-purple-500/10",
    iconBg: "bg-violet-500/15",
    iconColor: "text-violet-500",
  },
  {
    key: "streak",
    label: "Streak",
    icon: Flame,
    gradient: "from-orange-500/15 to-amber-500/10",
    iconBg: "bg-orange-500/15",
    iconColor: "text-orange-500",
  },
];

const activityTypeConfig = {
  document: { icon: FileText, color: "text-blue-500", bg: "bg-blue-500/10" },
  conversation: { icon: MessageSquare, color: "text-emerald-500", bg: "bg-emerald-500/10" },
  summary: { icon: BookOpen, color: "text-violet-500", bg: "bg-violet-500/10" },
};

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return d.toLocaleDateString("vi-VN");
}

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [s, a, achRes, chart] = await Promise.all([
          getDashboardStats(),
          getDashboardActivity(),
          getAchievements(),
          getActivityChart()
        ]);
        setStats(s);
        setActivity(a);
        setChartData(chart);
        setAchievements(achRes.achievements || []);
        (achRes.newly_unlocked || []).forEach((id) => {
          const ach = (achRes.achievements || []).find((x) => x.id === id);
          if (ach) showAchievementToast(ach);
        });
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <AnimatedPage className="space-y-5 sm:space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-foreground">
          Chào mừng{user?.username ? `, ${user.username}` : ""}! 👋
        </h2>
        <p className="text-muted-foreground text-sm mt-1">
          Tổng quan hoạt động học tập của bạn
        </p>
      </div>

      {/* Stats cards */}
      <motion.div
        variants={staggerContainer(0.1)}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        {statCards.map((sc) => {
          const Icon = sc.icon;
          const value = stats?.[sc.key] ?? 0;
          return (
            <motion.div key={sc.key} variants={staggerItem}>
              <Card className={`overflow-hidden bg-gradient-to-br ${sc.gradient} border-0 shadow-sm`}>
                <CardContent className="p-4 sm:pt-5 sm:p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium">{sc.label}</p>
                      <p className="text-2xl sm:text-3xl font-bold mt-1 text-foreground">{value}</p>
                    </div>
                    <div className={`rounded-xl p-2 sm:p-2.5 ${sc.iconBg}`}>
                      <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${sc.iconColor}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Quick actions + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Quick actions */}
        <FadeInView delay={0.1}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base">Thao tác nhanh</CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="pt-4 space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start h-11"
                onClick={() => navigate("/documents")}
              >
                <Upload className="h-4 w-4 mr-2" />
                Tải lên tài liệu
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start h-11"
                onClick={() => navigate("/chat")}
              >
                <MessageSquarePlus className="h-4 w-4 mr-2" />
                Chat AI mới
              </Button>
            </CardContent>
          </Card>
        </FadeInView>

        {/* Recent activity */}
        <FadeInView delay={0.2} className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base">Hoạt động gần đây</CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="pt-4">
              {activity.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Chưa có hoạt động nào
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activity.map((item, i) => {
                    const cfg =
                      activityTypeConfig[item.type] || activityTypeConfig.document;
                    const ActIcon = cfg.icon;
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-full shrink-0 ${cfg.bg}`}
                        >
                          <ActIcon className={`h-4 w-4 ${cfg.color}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm truncate">{item.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(item.created_at)}
                          </p>
                        </div>
                        {item.status && (
                          <Badge variant="outline" className="text-xs shrink-0">
                            {item.status}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </FadeInView>
      </div>

      {/* Charts */}
      <FadeInView delay={0.3}>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm sm:text-base">Hoạt động trong 7 ngày qua</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorChats" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                <XAxis dataKey="date" stroke="currentColor" className="text-xs opacity-50" tickLine={false} axisLine={false} />
                <YAxis stroke="currentColor" className="text-xs opacity-50" tickLine={false} axisLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Area type="monotone" dataKey="documents" name="Tài liệu" stroke="#3b82f6" fillOpacity={1} fill="url(#colorDocs)" />
                <Area type="monotone" dataKey="chats" name="Hội thoại" stroke="#10b981" fillOpacity={1} fill="url(#colorChats)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </FadeInView>

      {/* Achievements */}
      {achievements.length > 0 && (
        <FadeInView delay={0.1}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base">Thành tựu</CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="pt-4">
              <StaggerContainer className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3">
                {achievements.map((a) => (
                  <StaggerItem key={a.id}>
                    <div
                      className={`flex flex-col items-center gap-1.5 p-2.5 sm:p-3 rounded-xl border text-center transition ${
                        a.unlocked
                          ? "bg-card hover:shadow-sm"
                          : "opacity-40 grayscale"
                      }`}
                    >
                      <span className="text-xl sm:text-2xl">{a.icon}</span>
                      <span className="text-[11px] sm:text-xs font-medium leading-tight">
                        {a.name}
                      </span>
                      <span className="text-[9px] sm:text-[10px] text-muted-foreground leading-tight hidden sm:block">
                        {a.description}
                      </span>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </CardContent>
          </Card>
        </FadeInView>
      )}
    </AnimatedPage>
  );
}
