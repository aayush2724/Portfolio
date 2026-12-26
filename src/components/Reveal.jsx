/** Native view timelines keep scroll effects reversible and content visible without JS observers. */
export default function Reveal({ children, className = "" }) {
  return <div className={`scroll-in ${className}`}>{children}</div>
}
