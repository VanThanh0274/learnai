import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Check,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  generateFlashcardOutline,
  updateFlashcardOutline,
  generateFlashcards,
} from "@/api/flashcards";

const STATES = {
  LOADING: "loading",
  INITIAL: "initial",
  OUTLINE_LOADING: "outline_loading",
  OUTLINE_REVIEW: "outline_review",
  GENERATING: "generating",
  DONE: "done",
};

export default function FlashcardCreate() {
  const { docId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState(STATES.INITIAL);
  const [fset, setFset] = useState(null);
  const [outline, setOutline] = useState([]);

  // Get source from URL params or location state
  const learningPathId = location.state?.learning_path_id || null;
  const sourceLabel = learningPathId ? "khóa học" : "tài liệu";

  // Step 1: Generate outline
  const handleGenerateOutline = async () => {
    setState(STATES.OUTLINE_LOADING);
    try {
      const body = learningPathId
        ? { learning_path_id: learningPathId }
        : { document_id: docId };
      const result = await generateFlashcardOutline(body);
      setFset(result);
      setOutline(result.outline_data || []);
      setState(STATES.OUTLINE_REVIEW);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo dàn ý thất bại");
      setState(STATES.INITIAL);
    }
  };

  // Outline editing helpers
  const updateSection = (idx, updates) => {
    setOutline((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...updates } : s))
    );
  };

  const removeSection = (idx) => {
    setOutline((prev) => prev.filter((_, i) => i !== idx));
  };

  const addSection = () => {
    setOutline((prev) => [
      ...prev,
      { topic: "Chủ đề mới", card_count: 5, confirmed: false },
    ]);
  };

  // Step 2: Confirm outline & generate cards
  const handleConfirmAndGenerate = async () => {
    setState(STATES.GENERATING);
    try {
      // Save outline
      const confirmed = outline.map((s) => ({ ...s, confirmed: true }));
      await updateFlashcardOutline(fset.id, confirmed);

      // Generate cards
      const result = await generateFlashcards(fset.id);
      setFset(result);
      setState(STATES.DONE);
      toast.success(`Đã tạo ${result.total_cards} flashcard!`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo flashcard thất bại");
      setState(STATES.OUTLINE_REVIEW);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/flashcards")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Flashcards
        </Button>
      </div>

      {/* Initial — start button */}
      {state === STATES.INITIAL && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Layers className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Tạo Flashcard</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              AI sẽ phân tích {sourceLabel} và đề xuất các chủ đề cho flashcard. Bạn
              có thể chỉnh sửa số lượng thẻ cho mỗi chủ đề trước khi tạo.
            </p>
            <Button onClick={handleGenerateOutline}>
              <Layers className="h-4 w-4 mr-2" />
              Phân tích {sourceLabel}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Outline loading */}
      {state === STATES.OUTLINE_LOADING && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">
              Đang phân tích {sourceLabel}...
            </p>
          </CardContent>
        </Card>
      )}

      {/* Outline review — custom editor for topic + card_count */}
      {state === STATES.OUTLINE_REVIEW && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Chủ đề Flashcard — Chỉnh sửa & xác nhận
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4 space-y-3">
            <AnimatePresence mode="popLayout">
              {outline.map((section, idx) => (
                <motion.div
                  key={idx}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="shrink-0">
                          {idx + 1}
                        </Badge>
                        <Input
                          value={section.topic}
                          onChange={(e) =>
                            updateSection(idx, { topic: e.target.value })
                          }
                          className="font-medium flex-1"
                          placeholder="Tên chủ đề"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs text-muted-foreground">
                            Số thẻ:
                          </span>
                          <Input
                            type="number"
                            min={1}
                            max={20}
                            value={section.card_count}
                            onChange={(e) =>
                              updateSection(idx, {
                                card_count: parseInt(e.target.value) || 1,
                              })
                            }
                            className="w-16 h-8 text-center"
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => removeSection(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={addSection} className="flex-1">
                <Plus className="h-4 w-4 mr-2" />
                Thêm chủ đề
              </Button>
              <Button onClick={handleConfirmAndGenerate} className="flex-1">
                <Check className="h-4 w-4 mr-2" />
                Tạo {outline.reduce((a, s) => a + s.card_count, 0)} Flashcard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generating */}
      {state === STATES.GENERATING && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">
              Đang tạo flashcard...
            </p>
          </CardContent>
        </Card>
      )}

      {/* Done — show cards preview */}
      {state === STATES.DONE && fset && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                ✓ Đã tạo {fset.total_cards} flashcard
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="pt-4">
              <div className="grid gap-3">
                {fset.cards.slice(0, 5).map((card, i) => (
                  <div
                    key={card.card_id}
                    className="border rounded-lg p-3 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {card.topic}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="text-xs capitalize"
                      >
                        {card.difficulty}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium">Q: {card.question}</p>
                    <p className="text-sm text-muted-foreground">
                      A: {card.answer}
                    </p>
                  </div>
                ))}
                {fset.cards.length > 5 && (
                  <p className="text-sm text-center text-muted-foreground">
                    ... và {fset.cards.length - 5} thẻ khác
                  </p>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  variant="outline"
                  onClick={() => navigate("/flashcards")}
                  className="flex-1"
                >
                  Về danh sách
                </Button>
                <Button
                  onClick={() => navigate(`/flashcards/${fset.id}/study`)}
                  className="flex-1"
                >
                  Bắt đầu ôn tập
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
