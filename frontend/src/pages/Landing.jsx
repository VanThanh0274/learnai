import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  FileText,
  MessageCircle,
  GraduationCap,
  Route,
  Sparkles,
  ArrowRight,
  Layers,
  Calculator,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import FadeInView from "@/components/shared/FadeInView";
import { StaggerContainer, StaggerItem } from "@/components/shared/StaggerContainer";

const features = [
  {
    icon: FileText,
    title: "Tải tài liệu thông minh",
    desc: "Upload PDF, DOCX và để AI phân tích, trích xuất nội dung quan trọng tự động.",
    color: "from-emerald-500/20 to-teal-500/20",
    iconColor: "text-emerald-500",
  },
  {
    icon: Brain,
    title: "Tóm tắt bằng AI",
    desc: "Tóm tắt tài liệu dài thành các ý chính cô đọng, dễ ghi nhớ.",
    color: "from-blue-500/20 to-cyan-500/20",
    iconColor: "text-blue-500",
  },
  {
    icon: Layers,
    title: "Flashcards tự động",
    desc: "AI tạo flashcards từ tài liệu, giúp ôn tập với spaced repetition.",
    color: "from-amber-500/20 to-orange-500/20",
    iconColor: "text-amber-500",
  },
  {
    icon: GraduationCap,
    title: "Đề kiểm tra & ôn tập",
    desc: "Tạo đề trắc nghiệm, tự luận từ tài liệu với AI chấm điểm thông minh.",
    color: "from-rose-500/20 to-pink-500/20",
    iconColor: "text-rose-500",
  },
  {
    icon: MessageCircle,
    title: "Chat AI với tài liệu",
    desc: "Hỏi đáp trực tiếp với AI về nội dung tài liệu, kèm trích dẫn nguồn.",
    color: "from-violet-500/20 to-purple-500/20",
    iconColor: "text-violet-500",
  },
  {
    icon: Route,
    title: "Lộ trình học tập",
    desc: "AI thiết kế lộ trình học cá nhân hóa theo mục tiêu của bạn.",
    color: "from-teal-500/20 to-green-500/20",
    iconColor: "text-teal-500",
  },
];

const stats = [
  { value: "10K+", label: "Tài liệu đã xử lý" },
  { value: "50K+", label: "Câu hỏi đã tạo" },
  { value: "99%", label: "Độ chính xác AI" },
  { value: "24/7", label: "Hỗ trợ liên tục" },
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-background">
      {/* Nav bar */}
      <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold text-foreground">LearnAI</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="text-sm">
                Đăng nhập
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm" className="text-sm">
                Bắt đầu miễn phí
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background decorations */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
          <div className="absolute top-1/3 -right-20 h-64 w-64 rounded-full bg-secondary/10 blur-2xl" />
          <div className="absolute bottom-0 -left-20 h-48 w-48 rounded-full bg-accent/10 blur-2xl" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-12 sm:pt-20 pb-16 sm:pb-24">
          <div className="flex flex-col items-center text-center">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-1.5 text-sm text-primary"
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="font-medium">Powered by AI</span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]"
            >
              Học thông minh hơn
              <br />
              <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                với sức mạnh AI
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-4 sm:mt-6 max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed px-2"
            >
              Tải tài liệu lên và để AI tóm tắt, tạo flashcards, đề kiểm tra, 
              lộ trình học tập — tất cả trong một nền tảng.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-col sm:flex-row gap-3 w-full sm:w-auto px-4 sm:px-0"
            >
              <Link to="/register" className="sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto gap-2 text-base h-12 px-6">
                  Bắt đầu miễn phí
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login" className="sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto text-base h-12 px-6">
                  Đã có tài khoản
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-border/50 bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6" staggerDelay={0.1}>
            {stats.map((stat) => (
              <StaggerItem key={stat.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold text-foreground">{stat.value}</div>
                <div className="mt-1 text-xs sm:text-sm text-muted-foreground">{stat.label}</div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FadeInView>
            <div className="text-center mb-10 sm:mb-14">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
                Mọi thứ bạn cần để học hiệu quả
              </h2>
              <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-lg mx-auto">
                Từ tải tài liệu đến thi thử — AI hỗ trợ bạn xuyên suốt hành trình học tập.
              </p>
            </div>
          </FadeInView>

          <StaggerContainer
            className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            staggerDelay={0.1}
          >
            {features.map((feature) => {
              const FeatureIcon = feature.icon;
              return (
                <StaggerItem key={feature.title}>
                  <motion.div
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    className="group relative rounded-2xl border border-border bg-card p-5 sm:p-6 transition-shadow hover:shadow-lg hover:shadow-primary/5 cursor-default"
                  >
                    <div className={`mb-4 inline-flex rounded-xl bg-gradient-to-br ${feature.color} p-2.5`}>
                      <FeatureIcon className={`h-5 w-5 ${feature.iconColor}`} />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.desc}
                    </p>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* Solver highlight */}
      <section className="py-16 sm:py-20 border-t border-border/50 bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FadeInView>
            <div className="relative rounded-2xl border border-border bg-card p-6 sm:p-10 overflow-hidden">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
              <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="shrink-0 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20">
                  <Calculator className="h-7 w-7 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
                    Giải bài tập bằng AI
                  </h3>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                    Chụp ảnh hoặc nhập bài toán, AI sẽ giải chi tiết từng bước, từ đại số đến giải tích.
                  </p>
                </div>
                <Link to="/register" className="shrink-0 w-full sm:w-auto">
                  <Button className="w-full sm:w-auto gap-2">
                    Thử ngay <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </FadeInView>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Sparkles className="h-4 w-4" />
            <span className="text-sm">LearnAI © 2025</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>Built with ❤️ and AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
