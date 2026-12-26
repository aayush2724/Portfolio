/** A little companion for the writing links. */
export default function ReadingCat() {
  return (
    <svg className="reading-cat" viewBox="0 0 52 34" width="46" height="30" aria-hidden="true" fill="var(--bg)" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 27Q44 30 46 18T50 9" fill="none" strokeWidth="3" />
      <path d="M5 22Q2 17 5 4L14 10Q20 8 25 10L34 4Q37 15 34 22Q32 28 20 28T5 22Z" />
      <path className="cat-eyes" d="M12 16v3m14-3v3" strokeWidth="3" />
      <path d="M17 21q2 3 4 0M1 19l6 1m24 0 6-1" />
      <rect x="6" y="25" width="9" height="6" rx="3" />
      <rect x="24" y="25" width="9" height="6" rx="3" />
    </svg>
  )
}
