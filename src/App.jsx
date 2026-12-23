import { useState, useEffect, lazy, Suspense } from "react";
import { legacyPath, onLinkClick, parseRoute } from "./lib/route";

// The city and the text portfolio never show together, so each loads on its own.
const Island = lazy(() => import("./components/Island"));
const TextPortfolio = lazy(() => import("./TextPortfolio"));

/** The current page. An old #/work/… or #/blog/… address is swapped for the page's own first. */
function currentRoute() {
  const path = legacyPath(window.location);
  if (path) window.history.replaceState(null, "", path);
  return parseRoute(window.location);
}

function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const fn = () => setRoute(currentRoute());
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

export default function App() {
  const route = useRoute();
  const [visit, saveVisit] = useState(null);
  if (route.name === "island") {
    return <Suspense fallback={<div className="fixed inset-0 grid place-content-center gap-4 bg-[#291c40] text-center text-[#fff3db]"><b role="status">Loading Aayush’s city…</b><a className="underline" href="#hero">Open text portfolio</a></div>}><Island visit={visit} saveVisit={saveVisit} /></Suspense>;
  }
  return <Suspense fallback={<div className="min-h-screen" />}><TextPortfolio route={route} /></Suspense>;
}
