import "./style.css";
import { AmbientLight, Color, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WarpMachine } from "./core/warpMachine";
import type { WarpState } from "./core/types";
import { CameraRig } from "./scene/cameraRig";
import { PostFX } from "./scene/postfx";
import { Ship } from "./scene/ship";
import { Starfield } from "./scene/starfield";
import { WarpAudio } from "./scene/audio";
import { HUD } from "./ui/hud";

function showError(message: string): void {
  const banner = document.querySelector<HTMLDivElement>("#error-banner");
  if (banner) {
    banner.textContent = message;
    banner.hidden = false;
  }
}

function main(): void {
  const canvas = document.querySelector<HTMLCanvasElement>("#scene");
  if (!canvas) throw new Error("#scene が見つかりません");

  if (!canvas.getContext("webgl2")) {
    showError("このブラウザは WebGL2 に対応していないため起動できません");
    return;
  }

  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new Scene();
  scene.background = new Color(0x000208);

  const ambient = new AmbientLight(0x8899bb, 0.55);
  const keyLight = new DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(6, 10, 8);
  const rimLight = new DirectionalLight(0xff8844, 0.6);
  rimLight.position.set(-8, -3, -10);
  scene.add(ambient, keyLight, rimLight);

  const camera = new PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(0, 4, 14);
  camera.lookAt(0, 0, 0);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 60;
  controls.target.set(0, 0.6, 0);

  const machine = new WarpMachine();
  const starfield = new Starfield();
  const ship = new Ship();
  scene.add(starfield.mesh, ship.group);

  const postfx = new PostFX(renderer, scene, camera);
  const cameraRig = new CameraRig(camera, controls);
  const audio = new WarpAudio();

  const hud = new HUD({
    requestWarpOut: () => {
      const accepted = machine.triggerWarpOut();
      if (accepted) audio.play("warp-out");
      return accepted;
    },
    requestWarpIn: () => {
      const accepted = machine.triggerWarpIn();
      if (accepted) audio.play("warp-in");
      return accepted;
    },
    requestSpace: () => {
      if (machine.state === "IDLE") {
        const accepted = machine.triggerWarpOut();
        if (accepted) audio.play("warp-out");
        return accepted;
      }
      if (machine.state === "AT_WARP") {
        const accepted = machine.triggerWarpIn();
        if (accepted) audio.play("warp-in");
        return accepted;
      }
      return false;
    },
  });

  const flashOverlay = document.querySelector<HTMLDivElement>("#flash-overlay");
  let prevState: WarpState = machine.state;
  hud.sync(prevState);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    postfx.setSize(window.innerWidth, window.innerHeight);
  });

  const loop = (): void => {
    requestAnimationFrame(loop);
    const now = performance.now();
    const derived = machine.update(now);

    if (machine.state !== prevState) {
      cameraRig.onStateChange(prevState, machine.state, now);
      prevState = machine.state;
      hud.sync(prevState);
    }

    starfield.update(now / 1000, derived.warpFactor);
    postfx.update(derived);
    cameraRig.update(now, derived.warpFactor, derived.flash);

    const s = machine.state;
    ship.setVisible(
      s === "IDLE" ||
        (s === "WARP_OUT" && derived.flash < 0.6) ||
        (s === "WARP_IN" && derived.flash > 0.6),
    );

    if (flashOverlay) flashOverlay.style.opacity = String(derived.flash);
    postfx.render();
  };
  requestAnimationFrame(loop);
}

main();
