// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { SectionAnchor } from "./TextPortfolio";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("keeps the section of a shared link in place until the visitor acts", () => {
  let settle;
  vi.stubGlobal("ResizeObserver", class {
    constructor(tell) {
      settle = tell;
    }
    observe() {}
    disconnect() {
      settle = null;
    }
  });
  const go = vi.fn();
  document.body.innerHTML = '<main id="main"><section id="contact"></section></main>';
  document.getElementById("contact").scrollIntoView = go;
  render(<SectionAnchor id="contact" moved={{ current: false }} />);
  expect(go).toHaveBeenCalledTimes(1);
  settle(); // the calendar above it arrived
  expect(go).toHaveBeenCalledTimes(2);
  fireEvent.pointerDown(window);
  expect(settle).toBeNull();
});

it("corrects a native menu jump after offscreen sections get their real heights", () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  document.body.innerHTML = '<main id="main"><section id="hero"></section><section id="contact"></section></main>';
  document.documentElement.style.scrollBehavior = "smooth";
  const go = vi.fn();
  document.getElementById("hero").scrollIntoView = vi.fn();
  document.getElementById("contact").scrollIntoView = go;
  const moved = { current: false };
  const view = render(<SectionAnchor id="hero" moved={moved} />);
  view.rerender(<SectionAnchor id="contact" moved={moved} />);
  fireEvent(document, new Event("scrollend"));
  expect(go).toHaveBeenCalledExactlyOnceWith({ behavior: "instant" });
  document.documentElement.style.scrollBehavior = "";
});
