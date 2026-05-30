import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RotateCcw,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getFlashcardSet, reviewCard } from "@/api/flashcards";

const confidenceButtons = [
  { value: 1, label: "Khó (1 ngày)", color: "bg-red-500 hover:bg-red-600 text-white" },
  { value: 2, label: "Bình thường", color: "bg-amber-500 hover:bg-amber-600 text-white" },
  { value: 3, label: "Dễ", color: "bg-green-500 hover:bg-green-600 text-white" },
];

export default function FlashcardStudy() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const [fset, setFset] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await getFlashcardSet(setId);
        setFset(data);
        
        // Lọc thẻ theo ngày ôn tập (SRS)
        const now = new Date();
        const dueCards = data.cards.filter((c) => {
          if (!c.next_review_date) return true; // Thẻ mới
          return new Date(c.next_review_date) <= now; // Thẻ đến hạn
        });
        
        setCards(dueCards);
      } catch {
        toast.error("Không tìm thấy bộ flashcard");
        navigate("/flashcards");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [setId]);

  const currentCard = cards[currentIdx];
  const progress = cards.length
    ? Math.round(
        (cards.filter((c) => c.confidence > 0).length / cards.length) * 100
      )
    : 0;

  const goNext = useCallback(() => {
    if (currentIdx < cards.length - 1) {
      setCurrentIdx((i) => i + 1);
      setFlipped(false);
    }
  }, [currentIdx, cards.length]);

  const goPrev = useCallback(() => {
    if (currentIdx > 0) {
      setCurrentIdx((i) => i - 1);
      setFlipped(false);
    }
  }, [currentIdx]);

  const handleShuffle = () => {
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setCurrentIdx(0);
    setFlipped(false);
    toast.success("Đã xáo trộn thẻ");
  };

  const handleReview = async (confidence) => {
    if (!currentCard) return;
    setReviewing(true);
    try {
      await reviewCard(setId, currentCard.card_id, confidence);
      // Update local state
      setCards((prev) =>
        prev.map((c) =>
          c.card_id === currentCard.card_id
            ? { ...c, confidence, review_count: c.review_count + 1 }
            : c
        )
      );
      // Auto-advance
      if (currentIdx < cards.length - 1) {
        setTimeout(() => {
          setCurrentIdx((i) => i + 1);
          setFlipped(false);
        }, 300);
      }
    } catch {
      toast.error("Lưu đánh giá thất bại");
    } finally {
      setReviewing(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "1") {
        handleReview(1);
      } else if (e.key === "2") {
        handleReview(2);
      } else if (e.key === "3") {
        handleReview(3);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev, currentCard]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (!fset || cards.length === 0) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold mb-2">🎉 Chúc mừng!</h2>
        <p className="text-muted-foreground">Bạn đã ôn tập xong tất cả thẻ đến hạn cho hôm nay.</p>
        <Button
          variant="ghost"
          className="mt-4"
          onClick={() => navigate("/flashcards")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Quay lại
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate(`/flashcards/${setId}`)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {fset.title}
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleShuffle}>
            <Shuffle className="h-4 w-4 mr-1" />
            Xáo trộn
          </Button>
        </div>
      </div>

      {/* Progress */}
      <div className="space-y-1">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>
            Thẻ {currentIdx + 1}/{cards.length}
          </span>
          <span>{progress}% đã ôn</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Flashcard with flip */}
      <div
        className="perspective-1000 cursor-pointer"
        style={{ perspective: "1000px" }}
        onClick={() => setFlipped((f) => !f)}
      >
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 260, damping: 25 }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative w-full min-h-[300px]"
        >
          {/* Front — Question */}
          <Card
            className="absolute inset-0 flex flex-col"
            style={{ backfaceVisibility: "hidden" }}
          >
            <CardContent className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="flex items-center gap-2 mb-6">
                <Badge variant="outline">{currentCard.topic}</Badge>
                <Badge variant="secondary" className="capitalize">
                  {currentCard.difficulty}
                </Badge>
              </div>
              <p className="text-xl font-semibold leading-relaxed">
                {currentCard.question}
              </p>
              <p className="text-xs text-muted-foreground mt-6">
                Nhấn để xem đáp án (Space/Enter)
              </p>
            </CardContent>
          </Card>

          {/* Back — Answer */}
          <Card
            className="absolute inset-0 flex flex-col"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <CardContent className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <Badge variant="outline" className="mb-4">
                Đáp án
              </Badge>
              <p className="text-lg leading-relaxed">{currentCard.answer}</p>
              <p className="text-xs text-muted-foreground mt-6">
                Nhấn để lật lại
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Confidence buttons — show when flipped */}
      {flipped && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <p className="text-sm text-center text-muted-foreground">
            Bạn nhớ được bao nhiêu? (1/2/3)
          </p>
          <div className="flex gap-3">
            {confidenceButtons.map((btn) => (
              <Button
                key={btn.value}
                className={`flex-1 ${btn.color}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleReview(btn.value);
                }}
                disabled={reviewing}
              >
                {reviewing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  btn.label
                )}
              </Button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={goPrev}
          disabled={currentIdx === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Trước
        </Button>

        {/* Card dots */}
        <div className="flex gap-1 flex-wrap justify-center max-w-xs">
          {cards.map((c, i) => (
            <button
              key={c.card_id}
              onClick={() => {
                setCurrentIdx(i);
                setFlipped(false);
              }}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                i === currentIdx
                  ? "bg-primary"
                  : c.confidence === 3
                    ? "bg-green-400"
                    : c.confidence === 2
                      ? "bg-amber-400"
                      : c.confidence === 1
                        ? "bg-red-400"
                        : "bg-muted"
              }`}
            />
          ))}
        </div>

        <Button
          variant="outline"
          onClick={goNext}
          disabled={currentIdx === cards.length - 1}
        >
          Sau
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      {/* Summary when all reviewed */}
      {progress === 100 && (
        <Card>
          <CardContent className="flex flex-col items-center py-6">
            <Check className="h-8 w-8 text-green-500 mb-2" />
            <h3 className="font-semibold mb-1">Đã ôn tập xong!</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {cards.filter((c) => c.confidence === 3).length}/{cards.length} thẻ
              đã nhớ
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => navigate("/flashcards")}>
                Về danh sách
              </Button>
              <Button
                onClick={() => {
                  setCurrentIdx(0);
                  setFlipped(false);
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Ôn lại
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
