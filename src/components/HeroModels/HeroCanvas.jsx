import { Suspense, useCallback, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

import HeroLights from "./HeroLights.jsx";
import DeveloperRoom, { ROOM_LAYOUT } from "./DeveloperRoom.jsx";
import DeveloperAvatar from "./DeveloperAvatar.jsx";
import WorkstationHotspots from "./WorkstationHotspots.jsx";
import CameraRig, { OVERVIEW } from "./CameraRig.jsx";
import GltfModel from "../Models/GltfModel.jsx";
import { SceneLoading } from "../Models/DeferredScene.jsx";
import { ShaderWarmup, StagedMount, configureRenderer, scenePixelRatio, useAfterFirstFrames } from "../Models/sceneRuntime.js";
import { heroScene } from "../../constants/index.js";
import { assetUrl } from "../../utils/assets.js";
import { heroPalettes, paletteFor } from "../Models/scenePalettes.js";

/** Gentle idle sway so the diorama feels alive even without interaction. */
const SwayGroup = ({ children, ...props }) => {
  const groupRef = useRef(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.25) * 0.06;
  });

  return (
    <group ref={groupRef} {...props}>
      {children}
    </group>
  );
};

/**
 * Everything of the hero scene that needs Three.js, in its own chunk:
 * `HeroExperience` loads it after the first paint, so the page never waits
 * for the 3D libraries. The camera presets, the tooltip and navigation stay
 * in `HeroExperience`, which passes the shared refs and callbacks in.
 *
 * The render loop starts only once every shader is compiled (`ShaderWarmup`)
 * and runs only while `active` (tab visible, stage on screen); until the
 * first frame a spinner covers the stage.
 */
const HeroCanvas = ({ theme, active = true, isMobile, isTablet, text, controlsRef, rigRef, roomRef, onOrbitStart, onNavigate, showTip }) => {
  const palette = paletteFor(heroPalettes, theme);
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);
  // Bloom and tone mapping attach once the first frames are on screen.
  const postFx = useAfterFirstFrames(compiled);
  return (
    <>
      <Canvas
        camera={{ position: OVERVIEW.position, fov: 45 }}
        dpr={scenePixelRatio()}
        frameloop={compiled && active ? "always" : "never"}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={configureRenderer}
      >
        <HeroLights palette={palette} />

        {/* On phones the canvas stays non-interactive for dragging so page scrolling works. */}
        {!isMobile && (
          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={!isTablet}
            maxDistance={20}
            minDistance={4}
            minPolarAngle={Math.PI / 5}
            maxPolarAngle={Math.PI / 2}
            target={OVERVIEW.target}
            onStart={onOrbitStart}
          />
        )}
        <CameraRig rigRef={rigRef} controlsRef={controlsRef} roomRef={roomRef} />

        <Suspense fallback={null}>
          <SwayGroup position={[0, isMobile ? -2 : -2.6, 0]} scale={isMobile ? 0.78 : isTablet ? 0.9 : 1}>
            <group ref={roomRef} rotation={[0, -Math.PI / 4, 0]}>
              {/* Built in turns (room, avatar, screen hotspots), then compiled. */}
              <StagedMount
                stages={[
                  <GltfModel
                    key="room"
                    url={assetUrl(heroScene.modelPath)}
                    scale={heroScene.scale}
                    position={heroScene.position}
                    rotation={heroScene.rotation}
                    fallback={<DeveloperRoom palette={palette} />}
                  />,
                  <DeveloperAvatar
                    key="avatar"
                    position={ROOM_LAYOUT.seat.position}
                    rotation={[0, ROOM_LAYOUT.seat.rotation[1] + Math.PI, 0]}
                  />,
                  <WorkstationHotspots key="hotspots" text={text} onNavigate={onNavigate} onTip={showTip} />,
                  <ShaderWarmup key="warmup" onReady={onCompiled} />,
                ]}
              />
            </group>
          </SwayGroup>
        </Suspense>

        {!isMobile && postFx && (
          <EffectComposer multisampling={4}>
            <Bloom intensity={0.25} luminanceThreshold={0.95} luminanceSmoothing={0.2} mipmapBlur />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        )}
      </Canvas>
      {!compiled && <SceneLoading />}
    </>
  );
};

export default HeroCanvas;
