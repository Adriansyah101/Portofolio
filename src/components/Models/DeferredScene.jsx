import { Suspense, useEffect, useState } from "react";
import ModelErrorBoundary from "./ModelErrorBoundary.jsx";

const IDLE_TIMEOUT_MS = 600;

/**
 * `true` once the page has painted (two animation frames) and the browser
 * then has an idle moment (`requestIdleCallback`, at most IDLE_TIMEOUT_MS
 * later; a plain IDLE_TIMEOUT_MS timer where it is missing). The Three.js
 * chunk is only requested after that, so the first text render, clicks and
 * navigation never compete with it.
 */
const useAfterPaintAndIdle = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let frame = 0;
    let idle = 0;
    let timer = 0;
    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => {
        if (typeof window.requestIdleCallback === "function") {
          idle = window.requestIdleCallback(() => setReady(true), { timeout: IDLE_TIMEOUT_MS });
        } else {
          timer = window.setTimeout(() => setReady(true), IDLE_TIMEOUT_MS);
        }
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
};

/**
 * Whether a 3D stage should be rendering: the tab is visible and the stage
 * (`ref`, its container) is at least partly on screen. Scenes pass it to
 * `<Canvas frameloop>`, so the render loop stops in a background tab and
 * while the stage is scrolled away; leaving the route unmounts the canvas.
 */
export const useScenePlayback = (ref) => {
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver !== "function") return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return visible && onScreen;
};

/** Spinner over the empty stage while the scene loads; absolutely placed, so nothing moves when it goes. */
export const SceneLoading = () => (
  <div className="scene-loading" aria-hidden="true">
    <span className="scene-spinner" />
  </div>
);

/**
 * Renders a lazily imported 3D scene into a stage whose size is already set
 * by its container: after the first paint and an idle moment, behind a
 * spinner, and to nothing if the chunk cannot load (offline), so the page
 * around it never waits for or breaks on Three.js.
 */
const DeferredScene = ({ children }) => {
  const ready = useAfterPaintAndIdle();
  if (!ready) return <SceneLoading />;
  return (
    <ModelErrorBoundary fallback={null}>
      <Suspense fallback={<SceneLoading />}>{children}</Suspense>
    </ModelErrorBoundary>
  );
};

export default DeferredScene;
