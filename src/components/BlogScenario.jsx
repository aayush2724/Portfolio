import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { RotateCcw, RotateCw } from "lucide-react"
import ErrorBoundary from "./ErrorBoundary"

const ScenarioModel = lazy(() => import("../three/BlogScenarioModel"))

export default function BlogScenario({ scenario }) {
  const [step, setStep] = useState(0)
  const [angle, setAngle] = useState(0)
  const [nearby, setNearby] = useState(() => typeof IntersectionObserver === "undefined")
  const previewRef = useRef(null)

  useEffect(() => {
    const preview = previewRef.current
    if (!window.IntersectionObserver) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setNearby(true)
      observer.disconnect()
    }, { rootMargin: "240px" })
    observer.observe(preview)
    return () => observer.disconnect()
  }, [])

  const fallback = (
    <div className="scenario-flat" style={{ rotate: `${angle * 17}deg` }}>
      {scenario.steps.map(([label], index) => (
        <span key={label} data-active={index === step} />
      ))}
    </div>
  )

  return (
    <section className="panel scenario" aria-labelledby="blog-scenario-title">
      <div className="scenario-model" ref={previewRef}>
        <div aria-hidden="true">
          <ErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>{nearby ? <ScenarioModel model={scenario.model} selected={step} angle={angle} fallback={fallback} /> : fallback}</Suspense>
          </ErrorBoundary>
        </div>
        <div className="scenario-turn" role="group" aria-label="Rotate scenario model">
          <button type="button" className="btn icon" aria-label="Rotate model left" onClick={() => setAngle((value) => (value - Math.PI / 6) % (2 * Math.PI))}>
            <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button type="button" className="btn icon" aria-label="Rotate model right" onClick={() => setAngle((value) => (value + Math.PI / 6) % (2 * Math.PI))}>
            <RotateCw size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="scenario-text">
        <h2 id="blog-scenario-title">{scenario.title}</h2>
        <p>{scenario.intro}</p>
        <div role="group" aria-label="Scenario steps">
          {scenario.steps.map(([label], index) => (
            <button key={label} type="button" aria-pressed={index === step} onClick={() => setStep(index)}>
              <i aria-hidden="true">{index + 1}</i>
              {label}
            </button>
          ))}
        </div>
        <p className="scenario-outcome" aria-live="polite">
          {scenario.steps[step][1]}
        </p>
      </div>
    </section>
  )
}
