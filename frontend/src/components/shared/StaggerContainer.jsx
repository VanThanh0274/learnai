import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/motion";

/**
 * Container that staggers children animations.
 * Children should use `StaggerItem` or motion.div with `staggerItem` variants.
 *
 * @param {number} staggerDelay - delay between each child
 * @param {boolean} once - animate only once on viewport entry
 */
export function StaggerContainer({
  children,
  staggerDelay = 0.08,
  className = "",
  once = true,
}) {
  return (
    <motion.div
      variants={staggerContainer(staggerDelay)}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual stagger item. Must be inside a StaggerContainer.
 */
export function StaggerItem({ children, className = "" }) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  );
}
