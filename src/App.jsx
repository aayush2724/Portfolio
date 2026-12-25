import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { flushSync } from "react-dom";
import { BookOpen, Play } from "lucide-react";
import PageLoading from "./components/PageLoading";
import Title from "./components/Title";
import { reducedMotion } from "./context/motion";
import { legacyPath, onLinkClick, parseRoute } from "./lib/route";
import "./components/island.css"; // here and not in Island.jsx, because the loading screen wears it too

// The city and the text portfolio never show together, so each loads on its own.
const Island = lazy(() => import("./components/Island"));
const TextPortfolio = lazy(() => import("./TextPortfolio"));

/** The current page. An old #/work/… or #/blog/… address is swapped for the page's own first. */
function currentRoute() {
  const path = legacyPath(window.location);
  if (path) window.history.replaceState(null, "", path);
  return parseRoute(window.location);
}

/** Between the city and the text version one picture melts into the other. */
function melt(show) {
  if (!document.startViewTransition || reducedMotion()) return show();
  document.startViewTransition(async () => {
    flushSync(show);
    // The other side may still be on its way. Without its title there is nothing to melt into.
    for (let i = 0; i < 40 && !document.querySelector("h1"); i++) await new Promise((r) => setTimeout(r, 25));
  });
}

function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  const at = useRef({ route, href: window.location.href });
  useEffect(() => {
    const fn = () => {
      const { href } = window.location;
      if (href === at.current.href) return; // a hash link announces itself twice
      const next = currentRoute(), cut = (next.name === "island") !== (at.current.route.name === "island");
      at.current = { route: next, href: window.location.href };
      if (cut) melt(() => setRoute(next));
      else setRoute(next);
    };
    window.addEventListener("hashchange", fn);
    window.addEventListener("popstate", fn);
    document.addEventListener("click", onLinkClick);
    return () => {
      window.removeEventListener("hashchange", fn);
      window.removeEventListener("popstate", fn);
      document.removeEventListener("click", onLinkClick);
    };
  }, []);
  return route;
}

/** The city's title before its code is here: the same picture, name and buttons, so nothing jumps when it arrives. */
const opening = (
  <main className="island title">
    <div className="world bg-[url(/world-wide.webp)] bg-cover bg-center [@media(max-aspect-ratio:1/1)]:bg-[url(/world-tall.webp)]" />
    <Title>
      <button type="button" className="go" disabled>
        <Play size={20} fill="currentColor" />
        Choose driver
      </button>
      <a className="text-link" href="#hero">
        <BookOpen size={18} />
        Text version
      </a>
    </Title>
    <div className="loader" role="status">
      <span>Opening the city</span>
      <i />
    </div>
  </main>
);

export default function App() {
  const route = useRoute();
  const [visit, saveVisit] = useState(null);
  if (route.name === "island") {
    return <Suspense fallback={opening}><Island key={route.place} place={route.place} visit={visit} saveVisit={saveVisit} /></Suspense>;
  }
  return <Suspense fallback={<PageLoading />}><TextPortfolio route={route} /></Suspense>;
}
