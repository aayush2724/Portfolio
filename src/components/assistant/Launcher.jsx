import { forwardRef } from "react"
import { MessageCircle, X } from "lucide-react"

/** The floating launcher, on phones and small tablets only. On wider screens the bar in the corner opens the assistant. */
const Launcher = forwardRef(function Launcher({ open, onToggle }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls="portfolio-assistant"
      aria-label={open ? "Close the portfolio assistant" : "Ask the portfolio assistant"}
      className="btn go icon phone-launcher"
    >
      {open ? <X size={20} strokeWidth={1.75} /> : <MessageCircle size={20} strokeWidth={1.75} />}
    </button>
  )
})

export default Launcher
