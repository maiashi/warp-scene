import type { WarpState } from "../core/types";

export interface HUDActions {
  requestWarpOut(): boolean;
  requestWarpIn(): boolean;
  /** Space キー: 現在アクティブなトリガーを発火する(US3) */
  requestSpace(): boolean;
}

/** HUD 契約(contracts/hud.md): ボタン有効化マトリクス・トリガー配線・Space キー(FR-006) */
export class HUD {
  private readonly outButton: HTMLButtonElement;
  private readonly inButton: HTMLButtonElement;

  constructor(actions: HUDActions) {
    const out = document.querySelector<HTMLButtonElement>("#btn-warp-out");
    const enter = document.querySelector<HTMLButtonElement>("#btn-warp-in");
    if (!out || !enter) throw new Error("HUD ボタンが見つかりません");
    this.outButton = out;
    this.inButton = enter;

    this.outButton.addEventListener("click", () => {
      actions.requestWarpOut();
      this.outButton.blur();
    });
    this.inButton.addEventListener("click", () => {
      actions.requestWarpIn();
      this.inButton.blur();
    });

    window.addEventListener("keydown", (event) => {
      if (event.code !== "Space" || event.repeat) return;
      event.preventDefault();
      actions.requestSpace();
    });
  }

  sync(state: WarpState): void {
    this.outButton.disabled = state !== "IDLE";
    this.inButton.disabled = state !== "AT_WARP";
  }
}
