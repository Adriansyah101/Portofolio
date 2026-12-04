import { Suspense, useEffect, useState } from "react";
import ModelErrorBoundary from "./ModelErrorBoundary.jsx";

/**
 * `true` once the browser has painted the page and has a quiet moment
 * (`requestIdleCallback`, or a short timeout where it is missing), so the
 * Three.js chunk downloads and compiles after the text is on screen instead
 * of before it.
 */
const useIdle = (timeout = 1200) => {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setIdle(true), 200);
    return () => window.clearTimeout(id);
  }, [timeout]);
  return idle;
};

/** Spinner over the empty stage while the scene chunk loads; absolutely placed, so nothing moves when it goes. */
const SceneLoading = () => (
  <div className="scene-loading" aria-hidden="true">
    <span className="scene-spinner" />
  </div>
);

/**
 * Renders a lazily imported 3D scene into a stage whose size is already set
 * by its container: after the first paint, behind a spinner, and to nothing
 * if the chunk cannot load (offline), so the page around it never waits for
 * or breaks on Three.js.
 */
const DeferredScene = ({ children }) => {
  const idle = useIdle();
  if (!idle) return <SceneLoading />;
  return (
    <ModelErrorBoundary fallback={null}>
      <Suspense fallback={<SceneLoading />}>{children}</Suspense>
    </ModelErrorBoundary>
  );
};

export default DeferredScene;
