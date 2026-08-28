import { PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { clamp01 } from "../core/warpMath";
import type { WarpState } from "../core/types";

const CINEMATIC_POS = new Vector3(9.5, 3.2, 12.5);
const CINEMATIC_TARGET = new Vector3(0, 0.6, 0);
const TWEEN_MS = 900;

const easeInOut = (p: number): number => {
  const c = clamp01(p);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

type Mode = "free" | "toCinematic" | "cinematic" | "toFree";

/** カメラリグ(FR-007): 通常は自由回転、演出中は固定アングルへ遷移+微小シェイク、完了後復帰 */
export class CameraRig {
  private mode: Mode = "free";
  private tweenStart = 0;
  private readonly fromPos = new Vector3();
  private readonly fromTarget = new Vector3();
  private readonly savedPos = new Vector3();
  private readonly savedTarget = new Vector3();

  constructor(
    private readonly camera: PerspectiveCamera,
    private readonly controls: OrbitControls,
  ) {}

  onStateChange(prev: WarpState, next: WarpState, now: number): void {
    if (next === "WARP_OUT" && prev === "IDLE") {
      this.savedPos.copy(this.camera.position);
      this.savedTarget.copy(this.controls.target);
      this.fromPos.copy(this.camera.position);
      this.fromTarget.copy(this.controls.target);
      this.controls.enabled = false;
      this.mode = "toCinematic";
      this.tweenStart = now;
      return;
    }
    if (prev === "WARP_IN" && next === "IDLE") {
      this.fromPos.copy(this.camera.position);
      this.fromTarget.copy(this.controls.target);
      this.mode = "toFree";
      this.tweenStart = now;
    }
  }

  get isFree(): boolean {
    return this.mode === "free";
  }

  update(now: number, warpFactor: number, flash: number): void {
    const p = (now - this.tweenStart) / TWEEN_MS;

    if (this.mode === "toCinematic") {
      const e = easeInOut(p);
      this.camera.position.lerpVectors(this.fromPos, CINEMATIC_POS, e);
      this.controls.target.lerpVectors(this.fromTarget, CINEMATIC_TARGET, e);
      if (p >= 1) this.mode = "cinematic";
    } else if (this.mode === "toFree") {
      const e = easeInOut(p);
      this.camera.position.lerpVectors(this.fromPos, this.savedPos, e);
      this.controls.target.lerpVectors(this.fromTarget, this.savedTarget, e);
      if (p >= 1) {
        this.mode = "free";
        this.controls.enabled = true;
      }
    } else if (this.mode === "cinematic") {
      this.camera.position.copy(CINEMATIC_POS);
      this.controls.target.copy(CINEMATIC_TARGET);
    } else {
      this.controls.update();
      return;
    }

    const amp = 0.045 * warpFactor + 0.09 * flash;
    const t = now / 1000;
    this.camera.position.x += Math.sin(t * 13.7) * amp;
    this.camera.position.y += Math.sin(t * 17.3 + 1.7) * amp;
    this.camera.position.z += Math.sin(t * 11.1 + 4.2) * amp;
    this.camera.lookAt(this.controls.target);
  }
}
