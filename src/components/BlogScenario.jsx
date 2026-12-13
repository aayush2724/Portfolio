import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { ArrowDown, RotateCcw, RotateCw } from "lucide-react"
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
    <div className="blog-scene-fallback" style={{ rotate: `${angle * 17}deg` }}>
      {scenario.steps.map(([label], index) => <span key={label} data-active={index === step} />)}
    </div>
  )

  return (
    <section className="blog-scenario" aria-labelledby="blog-scenario-title">
      <div className="blog-scenario-copy">
        <p className="blog-scenario-label">Interactive scenario</p>
        <h2 id="blog-scenario-title">{scenario.title}</h2>
        <p className="blog-scenario-intro">{scenario.intro}</p>
      </div>
      <div className="blog-scenario-grid">
        <div className="blog-scene" ref={previewRef}>
          <div className="blog-scene-preview" aria-hidden="true">
            <ErrorBoundary fallback={fallback}>
              <Suspense fallback={fallback}>
                {nearby ? <ScenarioModel model={scenario.model} selected={step} angle={angle} fallback={fallback} /> : fallback}
              </Suspense>
            </ErrorBoundary>
          </div>
          <div className="blog-scene-controls" role="group" aria-label="Rotate scenario model">
            <button type="button" className="blog-filter" aria-label="Rotate model left" onClick={() => setAngle((value) => (value - Math.PI / 6) % (2 * Math.PI))}>
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <button type="button" className="blog-filter" aria-label="Rotate model right" onClick={() => setAngle((value) => (value + Math.PI / 6) % (2 * Math.PI))}>
              <RotateCw size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="blog-scenario-steps">
          <div role="group" aria-label="Scenario steps">
            {scenario.steps.map(([label], index) => (
              <button key={label} type="button" className="blog-scenario-step" aria-pressed={index === step} onClick={() => setStep(index)}>
                <span className="blog-scenario-step-index" aria-hidden="true">{index + 1}</span>
                {label}
                <ArrowDown className="blog-scenario-step-arrow" size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="blog-scenario-outcome" aria-live="polite">{scenario.steps[step][1]}</p>
        </div>
      </div>
    </section>
  )
}
