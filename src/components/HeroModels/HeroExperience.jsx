import { lazy, useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "react-responsive";

import DeferredScene, { useScenePlayback } from "../Models/DeferredScene.jsx";
import { Icon } from "../Icons.jsx";
import { useLocalized } from "../../context/LanguageContext.jsx";
import { routes, ui } from "../../constants/index.js";

// Three.js and the scene load after the first paint, in their own chunk.
const HeroCanvas = lazy(() => import("./HeroCanvas.jsx"));

const PRESETS = [
  { id: "overview", icon: "layers" },
  { id: "desk", icon: "monitor" },
  { id: "telemetry", icon: "server" },
];

/**
 * Hero 3D workstation, kept as a quiet studio render: the procedural room (or
 * an optional `.glb`), a seated developer avatar who waves when hovered or
 * clicked in the canvas, screens previewing (and opening)
 * `/journey`, `/projects` and `/notes`, a desk tablet that opens `/contact`,
 * and three camera presets. `theme` ("dark" |
 * "light") selects the room shell and lighting palette.
 */
const HeroExperience = ({ theme = "dark" }) => {
  const isTablet = useMediaQuery({ query: "(max-width: 1024px)" });
  const isMobile = useMediaQuery({ query: "(max-width: 768px)" });
  const { hero: text } = useLocalized(ui);
  const navigate = useNavigate();

  const stageRef = useRef(null);
  // Renders only while the tab is visible and the stage is on screen.
  const active = useScenePlayback(stageRef);
  const controlsRef = useRef(null);
  const roomRef = useRef(null);
  const rigRef = useRef(null);
  const [preset, setPreset] = useState("overview");

  // Hotspot tooltip, following the pointer (the only text drawn over the scene).
  const tipRef = useRef(null);
  const [tip, setTip] = useState(null);
  const showTip = useCallback((label, x = 0, y = 0) => {
    setTip(label);
    if (label && tipRef.current) tipRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  const selectPreset = (id) => {
    setPreset(id);
    rigRef.current?.goTo(id);
  };

  const onNavigate = (route) => navigate(routes[route] ?? routes.home);

  // A manual orbit takes over from any preset in flight.
  const onOrbitStart = () => {
    rigRef.current?.stop();
    setPreset(null);
  };

  return (
    <div className="hero-scene">
      <div ref={stageRef} className="hero-canvas">
        <DeferredScene>
          <HeroCanvas
            theme={theme}
            active={active}
            isMobile={isMobile}
            isTablet={isTablet}
            text={text}
            controlsRef={controlsRef}
            rigRef={rigRef}
            roomRef={roomRef}
            onOrbitStart={onOrbitStart}
            onNavigate={onNavigate}
            showTip={showTip}
          />
        </DeferredScene>
      </div>

      {/* Hover tooltip for the screens and the tablet; its position is written by `showTip`. */}
      <div ref={tipRef} className="scene-anchor is-tip" aria-hidden="true">
        {tip && <span className="scene-tooltip">{tip}</span>}
      </div>

      <div className="scene-controls">
        <div className="scene-presets" role="group" aria-label={text.presetsLabel}>
          {PRESETS.map(({ id, icon }) => (
            <button
              key={id}
              type="button"
              className={`scene-pill ${preset === id ? "active" : ""}`}
              aria-pressed={preset === id}
              onClick={() => selectPreset(id)}
            >
              <Icon name={icon} className="size-3.5 flex-none" />
              {text.presets[id]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroExperience;
