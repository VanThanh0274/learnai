import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

let pushToast = () => {};

/**
 * Call from anywhere: showAchievementToast({ icon, name, description })
 */
export function showAchievementToast(achievement) {
  pushToast(achievement);
}

/**
 * Render <AchievementToastContainer /> once near the root (e.g. in AppLayout).
 * Slide-in toast: icon + title + description. Auto-dismiss 5s. Stacking up to 3.
 */
export default function AchievementToastContainer() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((achievement) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { ...achievement, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  useEffect(() => {
    pushToast = addToast;
    return () => {
      pushToast = () => {};
    };
  }, [addToast]);

  return (
    <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 120, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 120, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="pointer-events-auto flex items-center gap-3 rounded-lg border bg-card p-4 shadow-lg min-w-[260px] max-w-[340px]"
          >
            <span className="text-3xl shrink-0">{t.icon || "🏆"}</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight">
                {t.name || "Thành tựu mới!"}
              </p>
              {t.description && (
                <p className="text-xs text-muted-foreground mt-0.5 leading-tight">
                  {t.description}
                </p>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
