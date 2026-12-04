import { startTransition, useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Renderer pixel ratio: the screen's own, capped at 1.5 (1.25 below 768px,
 * where the stage is small and the GPU usually weaker), so a 3x phone never
 * shades nine pixels per CSS pixel.
 */
export const scenePixelRatio = () => {
  const cap = window.matchMedia("(max-width: 767.98px)").matches ? 1.25 : 1.5;
  return Math.min(window.devicePixelRatio || 1, cap);
};

/**
 * `onCreated` for the scenes' `<Canvas>`. In production, skip three.js's
 * shader error checks: they read the link status synchronously, which stalls
 * the main thread until the GPU has linked every program.
 */
export const configureRenderer = ({ gl }) => {
  gl.debug.checkShaderErrors = import.meta.env.DEV;
};

/**
 * Mounts `stages` (keyed elements) one after another, each in a transition
 * and a task of its own. React Three Fiber renders on a concurrent root, so
 * React builds each part of the scene (meshes, materials, the canvas-drawn
 * screen textures) in ~5ms slices and commits it separately, and clicks,
 * scrolling and navigation are handled in between instead of waiting for
 * one long task.
 */
export const StagedMount = ({ stages }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count >= stages.length) return undefined;
    // After the previous stage has committed, in a new task.
    const timer = window.setTimeout(() => startTransition(() => setCount((value) => value + 1)), 0);
    return () => window.clearTimeout(timer);
  }, [count, stages.length]);
  return stages.slice(0, count);
};

/** Resolves at the browser's next idle moment (at most `timeout` ms away). */
export const nextIdle = (timeout = 300) =>
  new Promise((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout });
    else window.setTimeout(resolve, 50);
  });

/**
 * `true` a moment after `ready`: the next idle time once the first frames are
 * on screen. Used to attach post-processing after the scene has appeared, so
 * its setup does not add to the first frame.
 */
export const useAfterFirstFrames = (ready) => {
  const [later, setLater] = useState(false);
  useEffect(() => {
    if (!ready || later) return undefined;
    let alive = true;
    nextIdle(500).then(() => alive && setLater(true));
    return () => {
      alive = false;
    };
  }, [ready, later]);
  return later;
};

/** Time the GPU process gets to link the queued programs when the driver cannot report progress. */
const LINK_GRACE_MS = 64;

/**
 * Compiles every material of the scene before the first frame, so the first
 * render does not block on shader linking. With KHR_parallel_shader_compile
 * (Chrome and Edge on a hardware GPU) `renderer.compileAsync` links the
 * programs off the main thread and resolves when they are ready. Without it,
 * `renderer.compile` queues the programs in a task of its own and the frame
 * loop starts a moment later, so the linking overlaps that pause instead of
 * the first frame. Render it last inside the scene's `<Suspense>`, so the
 * meshes are already in the graph; `onReady` then lets the canvas start.
 */
export const ShaderWarmup = ({ onReady }) => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    // The first frame waits for an idle moment after compiling, so the two never share one long task.
    const done = () => nextIdle().then(() => alive && onReady());
    if (gl.extensions?.has?.("KHR_parallel_shader_compile") && typeof gl.compileAsync === "function") {
      gl.compileAsync(scene, camera).then(done, done);
    } else {
      timer = window.setTimeout(() => {
        try {
          gl.compile(scene, camera);
        } catch {
          // The first frame compiles whatever is left.
        }
        timer = window.setTimeout(done, LINK_GRACE_MS);
      }, 0);
    }
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [gl, scene, camera, onReady]);

  return null;
};
