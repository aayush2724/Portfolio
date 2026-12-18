import { motion, useScroll, useTransform } from "framer-motion"
import { usePrefersReducedMotion } from "../context/motion"

export default function ScrollProgress({ walker = false }) {
  const { scrollYProgress, scrollY } = useScroll()
  const reduced = usePrefersReducedMotion()
  const top = useTransform(scrollYProgress, [0, 1], ["0%", "100%"])
  const stride = useTransform(scrollY, (y) => Math.sin(y / 46) * 32)
  const opposite = useTransform(stride, (n) => -n)
  return (
    <>
      <motion.div
        style={{ scaleX: scrollYProgress, background: "var(--accent)" }}
        className="fixed top-0 left-0 right-0 h-[3px] origin-left z-[60]"
      />
      {walker && (
        <div className="scroll-road" aria-hidden="true">
          <motion.div style={{ top }} className="scroll-traveller">
            {reduced ? (
              <span />
            ) : (
              <svg
                viewBox="0 0 40 56"
                width="40"
                height="56"
                stroke="#281736"
                strokeWidth="2.3"
                strokeLinejoin="round"
              >
                <ellipse cx="20" cy="52" rx="15" ry="2" fill="#28173640" stroke="none" />
                {[stride, opposite].map((angle, i) => (
                  <motion.g key={i} style={{ rotate: angle, transformOrigin: "50% 0%" }}>
                    <path d="M16 32h7l1 13 5 3v3H17z" fill={i ? "#5454ab" : "#373468"} />
                    <path d="M17 46h8l4 2v3H17z" fill="#fff3c4" />
                  </motion.g>
                ))}
                <rect x="7" y="20" width="11" height="14" rx="3" fill="#ffb42c" />
                <path d="M14 34V22q6-7 12 0l1 12z" fill="#23caca" />
                <motion.path
                  style={{ rotate: opposite, transformOrigin: "50% 0%" }}
                  d="M16 23q3-4 6 0l1 10q-3 5-6 0z"
                  fill="#ffab75"
                />
                <path d="M13 9h15l1 6-3 5H15l-4-6z" fill="#ffaf79" />
                <path d="M11 15Q5 8 12 5l-1-3 6 2q6-5 10 0l5 1-3 5-9-1-3 5z" fill="#492446" />
                <circle cx="25" cy="13" r="1.4" fill="#281736" stroke="none" />
              </svg>
            )}
          </motion.div>
        </div>
      )}
    </>
  )
}
