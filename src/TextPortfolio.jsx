import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import AccentCursor from "./components/AccentCursor";
import PageLoading from "./components/PageLoading";
import Navbar from "./components/Navbar";
import HeroBold from "./components/HeroBold";
import CityMap from "./components/CityMap";
import ProjectsBold from "./components/ProjectsBold";
import Shell from "./components/Shell";
import QuestDock from "./components/QuestDock";
import LookPanel from "./components/LookPanel";
import ScrollProgress from "./components/ScrollProgress";
import { useLenis } from "./context/useLenis";
import { useLowPower, usePrefersReducedMotion } from "./context/motion";
import { strip, wear } from "./lib/look";
import "./components/text.css";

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

/**
 * Takes a shared link, or a return from a post, to its section. It waits for the lazy
 * sections to mount, and by then a visitor who is already reading stays where they are.
 */
export function SectionAnchor({ id, moved }) {
  const previous = useRef(id);
  useEffect(() => {
    const jump = previous.current !== id;
    previous.current = id;
    const target = document.getElementById(id);
    if (jump && window.__lenis) return;
    if (!target || moved.current) return;
    const go = () => {
      if (window.__lenis) {
        window.__lenis.resize();
        window.__lenis.scrollTo(target, { immediate: true, force: true });
      } else target.scrollIntoView({ behavior: "instant" });
    };
    // The letters and the calendars above it arrive a little later and would push the section away.
    const settle = new ResizeObserver(go);
    const align = () => {
      go();
      settle.observe(document.getElementById("main"));
    };
    // A native glide uses estimated heights for skipped sections. Correct it after they render.
    if (jump && "onscrollend" in document && getComputedStyle(document.documentElement).scrollBehavior === "smooth")
      document.addEventListener("scrollend", align, { once: true });
    else align();
    const stop = () => {
      document.removeEventListener("scrollend", align);
      settle.disconnect();
    };
    const late = setTimeout(stop, 5000);
    const acts = ["wheel", "touchmove", "keydown", "pointerdown"];
    acts.forEach((act) => window.addEventListener(act, stop, { passive: true, once: true }));
    return () => {
      stop();
      clearTimeout(late);
      acts.forEach((act) => window.removeEventListener(act, stop));
    };
  }, [id, moved]);
  return null;
}

export default function TextPortfolio({ route }) {
  const still = usePrefersReducedMotion();
  const light = useLowPower();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-light", light);
    return () => root.removeAttribute("data-light");
  }, [light]);
  // The visitor's look goes on before the first paint and comes off with the page.
  useLayoutEffect(() => {
    wear();
    const device = window.matchMedia("(prefers-reduced-motion: reduce)");
    device.addEventListener("change", wear);
    return () => {
      device.removeEventListener("change", wear);
      strip();
    };
  }, []);
  return (
    <MotionConfig reducedMotion={still ? "always" : "never"}>
      <Portfolio route={route} />
      <QuestDock route={route} />
      <LookPanel />
    </MotionConfig>
  );
}

function Portfolio({ route }) {
  const [cmdOpen, setCmdOpen] = useState(false);

  // Boot smooth scrolling (Lenis)
  useLenis();

  // Has the visitor scrolled by themselves since they asked for this section?
  const moved = useRef(false);
  useLayoutEffect(() => {
    moved.current = false; // before SectionAnchor looks, which happens in an ordinary effect
  }, [route]);
  useEffect(() => {
    const yes = () => (moved.current = true);
    window.addEventListener("wheel", yes, { passive: true });
    window.addEventListener("touchmove", yes, { passive: true });
    window.addEventListener("keydown", yes);
    return () => {
      window.removeEventListener("wheel", yes);
      window.removeEventListener("touchmove", yes);
      window.removeEventListener("keydown", yes);
    };
  }, []);

  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    // The buttons for it ask by event.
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
        <ScrollProgress />
        <Suspense fallback={<PageLoading />}>
          <CaseStudyPage id={route.id} />
          <PortfolioBot />
        </Suspense>
        <Shell isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
      </>
    );
  }

  // ── Blog route ───────────────────────────────────────────────────
  if (route.name === "blog") {
    return (
      <>
        <SkipLink />
        <ScrollProgress />
        <Suspense fallback={<PageLoading />}>
          <BlogPage slug={route.id} />
          <PortfolioBot />
        </Suspense>
        <Shell isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
      </>
    );
  }

  // ── Home ──────────────────────────────────────────────────────────
  return (
    <>
      <SkipLink />

      <ScrollProgress drive />

      {/* Custom accent cursor */}
      <AccentCursor />

      <Navbar />
      <main id="main" tabIndex={-1} className="relative z-10 outline-none">
        <HeroBold />
        <CityMap />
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
          {/* Achievements are the last section before Contact; the footer closes the page. */}
          <AchievementsSection />
          <ContactBold />
          <Footer />
          <SectionAnchor id={route.anchor} moved={moved} />
        </Suspense>
      </main>
      {/* Outside <main>, whose layer lies under the game bar. */}
      <Suspense fallback={null}>
        <PortfolioBot />
      </Suspense>
      <Shell isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}
