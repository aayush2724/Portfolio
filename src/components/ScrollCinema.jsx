import { Blocks } from "lucide-react"

export default function ScrollCinema() {
  return (
    <section id="approach" className="relative px-6 py-20 md:py-28">
      <div className="approach-note mx-auto max-w-4xl rounded-3xl p-7 md:p-12">
        <h2 className="mb-5 flex items-center gap-3 font-mono text-sm font-bold uppercase tracking-widest">
          <Blocks aria-hidden="true" /> The approach
        </h2>
        <p className="font-display text-3xl leading-tight md:text-5xl">
          I start with the <em className="text-[var(--accent)]">unglamorous</em> parts — the job queue,
          the retries, the eval set — so the part you see can afford to be <strong>bold.</strong>
        </p>
      </div>
    </section>
  )
}
