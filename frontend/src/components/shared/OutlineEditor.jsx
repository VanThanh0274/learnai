import { useState } from "react";
import { Plus, Trash2, GripVertical, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

export default function OutlineEditor({ outline = [], onChange, onConfirm, readOnly }) {
  const safeOutline = outline || [];
  
  const updateSection = (idx, updates) => {
    const next = safeOutline.map((s, i) => (i === idx ? { ...s, ...updates } : s));
    onChange(next);
  };

  const removeSection = (idx) => {
    onChange(safeOutline.filter((_, i) => i !== idx));
  };

  const addSection = () => {
    onChange([
      ...safeOutline,
      { title: "Mục mới", key_points: ["Điểm chính"], confirmed: false },
    ]);
  };

  const updateKeyPoint = (sIdx, kIdx, value) => {
    const section = safeOutline[sIdx];
    const points = (section?.key_points || []).map((p, i) => (i === kIdx ? value : p));
    updateSection(sIdx, { key_points: points });
  };

  const removeKeyPoint = (sIdx, kIdx) => {
    const section = safeOutline[sIdx];
    updateSection(sIdx, {
      key_points: (section?.key_points || []).filter((_, i) => i !== kIdx),
    });
  };

  const addKeyPoint = (sIdx) => {
    const section = safeOutline[sIdx];
    updateSection(sIdx, {
      key_points: [...(section?.key_points || []), "Điểm mới"],
    });
  };

  const confirmAll = () => {
    const confirmed = safeOutline.map((s) => ({ ...s, confirmed: true }));
    onChange(confirmed);
    onConfirm?.(confirmed);
  };

  return (
    <div className="space-y-4">
      <AnimatePresence mode="popLayout">
        {safeOutline.map((section, sIdx) => (
          <motion.div
            key={sIdx}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  {!readOnly && (
                    <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <Badge variant="outline" className="shrink-0">
                    {sIdx + 1}
                  </Badge>
                  {readOnly ? (
                    <h4 className="font-medium flex-1">{section.title}</h4>
                  ) : (
                    <Input
                      value={section.title}
                      onChange={(e) =>
                        updateSection(sIdx, { title: e.target.value })
                      }
                      className="font-medium flex-1"
                    />
                  )}
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => removeSection(sIdx)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                <ul className="space-y-1.5 ml-6">
                  {(section.key_points || []).map((point, kIdx) => (
                    <li key={kIdx} className="flex items-center gap-2">
                      <span className="text-muted-foreground text-xs">•</span>
                      {readOnly ? (
                        <span className="text-sm">{point}</span>
                      ) : (
                        <>
                          <Input
                            value={point}
                            onChange={(e) =>
                              updateKeyPoint(sIdx, kIdx, e.target.value)
                            }
                            className="h-8 text-sm flex-1"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => removeKeyPoint(sIdx, kIdx)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>

                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 ml-6 text-xs"
                    onClick={() => addKeyPoint(sIdx)}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Thêm điểm
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {!readOnly && (
        <div className="flex gap-3">
          <Button variant="outline" onClick={addSection} className="flex-1">
            <Plus className="h-4 w-4 mr-2" />
            Thêm mục
          </Button>
          <Button onClick={confirmAll} className="flex-1">
            <Check className="h-4 w-4 mr-2" />
            Xác nhận dàn ý
          </Button>
        </div>
      )}
    </div>
  );
}
