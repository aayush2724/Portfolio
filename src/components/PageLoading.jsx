export default function PageLoading() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-16">
      <h1 className="mb-3 font-display text-5xl font-semibold">Aayush Kumar</h1>
      <p role="status" className="mb-6 text-muted">Loading portfolio…</p>
      <div className="flex flex-wrap gap-6 text-accent underline">
        <a href="/resume.pdf">Résumé</a>
        <a href="mailto:aayush2615@gmail.com">Email</a>
        <button type="button" onClick={() => window.location.reload()}>Retry</button>
      </div>
    </main>
  )
}
