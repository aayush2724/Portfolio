import { useEffect } from "react"
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion"
import { Gamepad2, Sparkles, Star } from "lucide-react"

const follow = { stiffness: 170, damping: 23 }

function HoverGlow() {
  const x = useSpring(0, follow)
  const y = useSpring(0, follow)
  const opacity = useSpring(0, follow)

  useEffect(() => {
    let active = false
    function move(event) {
      if (event.pointerType === "touch") return
      if (active) {
        x.set(event.clientX)
        y.set(event.clientY)
      } else {
        x.jump(event.clientX)
        y.jump(event.clientY)
        opacity.set(1)
        active = true
      }
    }
    function hide() {
      active = false
      opacity.set(0)
    }
    window.addEventListener("pointermove", move)
    document.addEventListener("pointerleave", hide)
    window.addEventListener("blur", hide)
    return () => {
      window.removeEventListener("pointermove", move)
      document.removeEventListener("pointerleave", hide)
      window.removeEventListener("blur", hide)
    }
  }, [x, y, opacity])

  return (
    <motion.div className="hover-glow" style={{ x, y, opacity }}>
      <Sparkles className="absolute left-[32%] top-[40%]" size={24} />
      <Star className="absolute right-[33%] bottom-[37%]" size={16} fill="currentColor" />
    </motion.div>
  )
}

export default function FogAtmosphere() {
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const y = useTransform(scrollYProgress, [0, 1], [60, -140])
  const rotate = useTransform(scrollYProgress, [0, 1], [-12, 30])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2] overflow-hidden text-[var(--accent)]">
      {!reduced && <HoverGlow />}
      <motion.div className="absolute inset-0" style={reduced ? undefined : { y }}>
        <motion.div className="absolute left-[2%] top-[28%]" style={reduced ? undefined : { rotate }}>
          <Gamepad2 size={60} />
        </motion.div>
        <Sparkles size={44} className="absolute right-[2%] top-[55%]" />
        <Star size={32} className="absolute bottom-[12%] left-[6%]" />
      </motion.div>
    </div>
  )
}
