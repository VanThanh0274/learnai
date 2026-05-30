import { motion } from "framer-motion";

const directionMap = {
  up: { y: 24 },
  down: { y: -24 },
  left: { x: 24 },
  right: { x: -24 },
};

/**
 * Scroll-triggered fade-in animation.
 * Animates when element enters viewport.
 *
 * @param {string} direction - "up" | "down" | "left" | "right"
 * @param {number} delay - animation delay in seconds
 * @param {number} duration - animation duration in seconds
 */
export default function FadeInView({
  children,
  direction = "up",
  delay = 0,
  duration = 0.5,
  className = "",
  once = true,
}) {
  const offset = directionMap[direction] || directionMap.up;

  return (
    <motion.div
      initial={{ opacity: 0, ...offset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once, margin: "-60px" }}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
