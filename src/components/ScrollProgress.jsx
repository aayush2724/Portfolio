import { motion, useScroll } from "framer-motion"

function ProgressFallback() {
  const { scrollYProgress } = useScroll()
  return <motion.div aria-hidden="true" className="progress" style={{ scaleX: scrollYProgress }} />
}

export default function ScrollProgress({ drive = false }) {
  return globalThis.CSS?.supports?.("animation-timeline: scroll()")
    ? <>
        <div aria-hidden="true" className="progress native-progress" />
        {drive && (
          <svg className="scroll-car" aria-hidden="true" viewBox="0 0 36 16" fill="currentColor">
            <path d="M1 6h5l5-5h11l6 5 6 1 1 5H2Z" stroke="var(--bg)" strokeLinejoin="round" />
            <path d="m10 6 3-3h3v3Zm8-3h3l4 3h-7Z" fill="var(--bg)" />
            <path d="M31 9h3" stroke="white" strokeWidth="2" />
            {[9, 27].map(x => <circle key={x} cx={x} cy="12" r="3" fill="var(--bg)" stroke="currentColor" />)}
          </svg>
        )}
      </>
    : <ProgressFallback />
}
