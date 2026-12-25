import "./page-loading.css"

export default function PageLoading() {
  return (
    <main className="startup-page">
      <div className="startup-mark">Aayush<span>.</span></div>
      <div className="startup-copy">
        <p>Backend &amp; AI Engineer</p>
        <h1>Aayush Kumar</h1>
        <span className="startup-status" role="status">Loading portfolio</span>
        <a className="startup-link" href="/#hero">Open text version</a>
      </div>
    </main>
  )
}
