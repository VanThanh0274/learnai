import { motion } from "framer-motion";
import { pageTransition } from "@/lib/motion";

/**
 * Page-level animation wrapper.
 * Wrap your page content to get consistent enter/exit animation.
 */
export default function AnimatedPage({ children, className = "" }) {
  return (
    <motion.div
      initial={pageTransition.initial}
      animate={pageTransition.animate}
      exit={pageTransition.exit}
      className={className}
    >
      {children}
    </motion.div>
  );
}
