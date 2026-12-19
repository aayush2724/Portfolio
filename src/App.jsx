import { useState, useEffect, lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import InteractiveGrid from "./components/InteractiveGrid";
import FogAtmosphere from "./components/FogAtmosphere";
import AccentCursor from "./components/AccentCursor";
import Navbar from "./components/Navbar";
import HeroBold from "./components/HeroBold";
import CabinMap from "./components/CabinMap";
import ProjectsBold from "./components/ProjectsBold";
import Shell from "./components/Shell";
import Dock from "./components/Dock";
import QuestDock from "./components/QuestDock";
import ScrollProgress from "./components/ScrollProgress";
import { useLenis } from "./context/motion";
import { EASE, DUR } from "./context/ease";

// Lazy load below-the-fold components
const AboutBold = lazy(() => import("./components/AboutBold"));
const SkillsMarquee = lazy(() => import("./components/SkillsMarquee"));
const ScrollCinema = lazy(() => import("./components/ScrollCinema"));
const CodingStatsBold = lazy(() => import("./components/CodingStatsBold"));
const JourneyTimeline = lazy(() => import("./components/JourneyTimeline"));
const AchievementsSection = lazy(() => import("./components/AchievementsSection"));
const BeyondCodeBento = lazy(() => import("./components/BeyondCodeBento"));
const ContactBold = lazy(() => import("./components/ContactBold"));
const Footer = lazy(() => import("./components/Footer"));
const PortfolioBot = lazy(() => import("./components/PortfolioBot"));
const CaseStudyPage = lazy(() => import("./components/CaseStudyPage"));
const BlogPage = lazy(() => import("./components/BlogPage"));
const NowSection = lazy(() => import("./components/NowSection"));
const Stack2048 = lazy(() => import("./components/Stack2048"));

/**
 * Hash route: "#/work/deskguard" → { name: "work", id: "deskguard" }.
 * Hash-based so it works on any static host with zero rewrite config, and so
 * plain anchor links (#projects etc.) keep behaving as before.
 */
function parseHash() {
  const h = window.location.hash;
  if (!h || h === "#world") return { name: "island" };

  let m = h.match(/^#\/work\/([\w-]+)/);
  if (m) return { name: "work", id: m[1] };
  // "#/blog" is the index, "#/blog/<slug>" a post.
  m = h.match(/^#\/blog(?:\/([\w-]+))?\/?$/);
  if (m) return { name: "blog", id: m[1] || null };
  return { name: "home", anchor: h === "#github" ? "stats" : h === "#play" ? "life" : h.slice(1) };
}

function useHashRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const fn = () => setRoute(parseHash());
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  return route;
}

/**
 * The intro slate: the wordmark and a rule that draws under it, on the page
 * colour.
 */
function Slate() {
  const word = "Aayush"
  return (
    <motion.div
      key="loader"
      role="status"
      aria-label="Loading"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: EASE.SHARP }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ background: "var(--bg)" }}
    >
      <motion.div exit={{ y: -14, opacity: 0 }} transition={{ duration: DUR.exit, ease: EASE.EXIT }} className="flex flex-col items-center">
        <div className="flex overflow-hidden font-display text-6xl md:text-8xl" style={{ color: "var(--fg)" }}>
          {word.split("").map((ch, i) => (
            <motion.span
              key={i}
              initial={{ y: "105%" }}
              animate={{ y: "0%" }}
              transition={{ duration: DUR.enter, ease: EASE.ENTER, delay: 0.1 + i * 0.045 }}
            >
              {ch}
            </motion.span>
          ))}
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: DUR.sharp, delay: 0.5 }}
            style={{ color: "var(--accent)" }}
          >
            .
          </motion.span>
        </div>
        <motion.span
          aria-hidden="true"
          className="mt-6 block h-px w-40 origin-left md:w-56"
          style={{ background: "var(--accent)" }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.1, ease: EASE.WIPE, delay: 0.3 }}
        />
        <p className="mt-5 font-mono text-[11px] tracking-[0.2em]" style={{ color: "var(--muted)" }}>
          ./open portfolio
        </p>
      </motion.div>
    </motion.div>
  )
}

/**
 * The intro plays once per session, and never when someone lands directly
 * on a case-study URL — making a shared link wait behind a splash screen would
 * waste the whole point of shareable links.
 */
function shouldPlayIntro() {
  if (parseHash().name !== "home" || window.location.hash !== "#hero") return false;
  try {
    if (sessionStorage.getItem("introSeen")) return false;
    sessionStorage.setItem("introSeen", "1");
  } catch {
    // storage unavailable (private mode) — treat as first visit
  }
  return true;
}

/**
 * Decided once per page load and cached: shouldPlayIntro() marks the session
 * as seen, so a second call (StrictMode runs state initialisers twice) must
 * not get a different answer.
 */
let intro = null;
function introPlan() {
  intro ??= shouldPlayIntro();
  return intro;
}

/**
 * First tab stop on the page. Lenis owns in-page anchor clicks on desktop, so
 * the handler moves focus itself instead of relying on the fragment jump.
 */
function SkipLink() {
  return (
    <a
      href="#main"
      className="skip-link"
      onClick={(e) => {
        const main = document.getElementById("main");
        if (!main) return;
        e.preventDefault();
        main.focus({ preventScroll: true });
        main.scrollIntoView();
      }}
    >
      Skip to content
    </a>
  );
}

const Island = lazy(() => import("./components/Island"));
// Wait for the lazy sections to mount before resolving a shared link or a return from a post.
function SectionAnchor({ id }) {
  useEffect(() => {
    const target = document.getElementById(id);
    if (!target) return;
    if (window.__lenis) {
      window.__lenis.resize();
      window.__lenis.scrollTo(target, { immediate: true, force: true });
    } else target.scrollIntoView({ behavior: "instant" });
  }, [id]);
  return null;
}

export default function App() {
  const route = useHashRoute();
  const [visit, saveVisit] = useState(null);
  if (route.name === "island") {
    return <Suspense fallback={<div className="fixed inset-0 grid place-content-center gap-4 bg-[#291c40] text-center text-[#fff3db]"><b role="status">Loading Aayush’s city…</b><a className="underline" href="#hero">Open text portfolio</a></div>}><Island visit={visit} saveVisit={saveVisit} /></Suspense>;
  }
  return <><Portfolio route={route} /><QuestDock route={route} /></>;
}

function Portfolio({ route }) {
  const [loading, setLoading] = useState(introPlan);
  const [cmdOpen, setCmdOpen] = useState(false);

  // Keep the initial plan stable in StrictMode, then skip it on return from the city.
  useEffect(() => {
    intro = false;
  }, []);

  // Boot smooth scrolling (Lenis)
  useLenis();

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1400);
    return () => clearTimeout(t);
  }, [loading]);

  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    // The hero's "Open the shell" button asks for it by event.
    const open = () => setCmdOpen(true);
    window.addEventListener("keydown", fn);
    window.addEventListener("open-shell", open);
    return () => {
      window.removeEventListener("keydown", fn);
      window.removeEventListener("open-shell", open);
    };
  }, []);

  // ── Case study route ──────────────────────────────────────────────
  if (route.name === "work") {
    return (
      <>
        <SkipLink />
        <InteractiveGrid />
        <ScrollProgress />
        <Suspense fallback={<div className="min-h-screen" />}>
          <CaseStudyPage
            id={route.id}
            onBack={() => {
              window.location.hash = "#projects";
            }}
          />
          <PortfolioBot />
        </Suspense>
        <Shell isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
        <Dock onShell={() => setCmdOpen(true)} />
      </>
    );
  }

  // ── Blog route ───────────────────────────────────────────────────
  if (route.name === "blog") {
    return (
      <>
        <SkipLink />
        <InteractiveGrid />
        <ScrollProgress />
        <Suspense fallback={<div className="min-h-screen" />}>
          <BlogPage
            slug={route.id}
            onBack={() => {
              window.location.hash = "#now";
            }}
          />
          <PortfolioBot />
        </Suspense>
        <Shell isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
        <Dock onShell={() => setCmdOpen(true)} />
      </>
    );
  }

  // ── Home ──────────────────────────────────────────────────────────
  return (
    <>
      <SkipLink />

      <FogAtmosphere />

      <ScrollProgress walker />

      {/* Custom accent cursor */}
      <AccentCursor />

      <AnimatePresence>{loading && <Slate />}</AnimatePresence>
      {!loading && (
        <>
          <Navbar />
          <main id="main" tabIndex={-1} className="relative z-10 outline-none">
            <HeroBold />
            <CabinMap />
            <ProjectsBold />
            <Suspense fallback={<div className="min-h-screen" />}>
              <AboutBold />
              <SkillsMarquee />
              <ScrollCinema />
              <CodingStatsBold />
              <JourneyTimeline />
              <Stack2048 />
              <NowSection />
              <BeyondCodeBento />
              <PortfolioBot />
              {/* Achievements are the last section before Contact; the footer closes the page. */}
              <AchievementsSection />
              <ContactBold />
              <Footer />
              <SectionAnchor id={route.anchor} />
            </Suspense>
          </main>
          <Shell isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
          {/* Desktop dock: shell, current scene, assistant (Dock.jsx) */}
          <Dock onShell={() => setCmdOpen(true)} scenes />
        </>
      )}
    </>
  );
}
