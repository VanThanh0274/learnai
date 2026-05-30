import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Trash2,
  Loader2,
  Layers,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getFlashcardSet, deleteFlashcardSet } from "@/api/flashcards";

const confidenceLabelMap = {
  0: { label: "Chưa ôn", color: "bg-gray-100 text-gray-600" },
  1: { label: "Chưa nhớ", color: "bg-red-100 text-red-700" },
  2: { label: "Nhớ một phần", color: "bg-amber-100 text-amber-700" },
  3: { label: "Đã nhớ", color: "bg-green-100 text-green-700" },
};

export default function FlashcardDetail() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const [fset, setFset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await getFlashcardSet(setId);
        setFset(data);
      } catch {
        toast.error("Không tìm thấy bộ flashcard");
        navigate("/flashcards");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [setId]);

  const handleDelete = async () => {
    if (!confirm("Xóa bộ flashcard này?")) return;
    setDeleting(true);
    try {
      await deleteFlashcardSet(setId);
      toast.success("Đã xóa");
      navigate("/flashcards");
    } catch {
      toast.error("Xóa thất bại");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!fset) return null;

  const reviewed = fset.cards.filter((c) => c.confidence > 0).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/flashcards")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Flashcards
        </Button>
        <div className="flex items-center gap-2">
          {fset.cards.length > 0 && (
            <Button
              size="sm"
              onClick={() => navigate(`/flashcards/${setId}/study`)}
            >
              <BookOpen className="h-4 w-4 mr-2" />
              Ôn tập
            </Button>
          )}
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Xóa
          </Button>
        </div>
      </div>

      {/* Info card */}
      <Card>
        <CardHeader>
          <CardTitle>{fset.title}</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4">
          <div className="flex gap-6 text-sm text-muted-foreground">
            <span>{fset.total_cards} thẻ</span>
            <span>{reviewed} đã ôn</span>
            <span>
              Tạo:{" "}
              {new Date(fset.created_at).toLocaleDateString("vi-VN")}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Cards list */}
      {fset.cards.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Layers className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              Bộ flashcard này chưa có thẻ nào.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {fset.cards.map((card, i) => {
            const conf = confidenceLabelMap[card.confidence] || confidenceLabelMap[0];
            return (
              <Card key={card.card_id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      #{i + 1}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {card.topic}
                    </Badge>
                    <Badge variant="secondary" className="text-xs capitalize">
                      {card.difficulty}
                    </Badge>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ml-auto ${conf.color}`}
                    >
                      {conf.label}
                    </span>
                  </div>
                  <p className="text-sm font-medium">{card.question}</p>
                  <p className="text-sm text-muted-foreground">{card.answer}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
