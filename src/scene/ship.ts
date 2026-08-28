import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";

/**
 * TOS 型エンタープライズ NCC-1701 の手続き的簡易モデル(FR-008 のフォールバック)。
 * research.md R6 の採用条件を満たす CC ライセンス GLB を同梱しないため、
 * 同型のシルエットをプリミティブで構築する。
 */
export class Ship {
  readonly group = new Group();

  constructor() {
    const hull = new MeshStandardMaterial({ color: 0xb9bdc6, metalness: 0.6, roughness: 0.35 });
    const hullDark = new MeshStandardMaterial({ color: 0xa8adb8, metalness: 0.55, roughness: 0.4 });
    const accent = new MeshStandardMaterial({ color: 0xd8dce2, metalness: 0.5, roughness: 0.3 });
    const collector = new MeshStandardMaterial({
      color: 0x441800,
      emissive: 0xff6622,
      emissiveIntensity: 1.4,
    });

    const saucer = new Mesh(new CylinderGeometry(3.2, 2.7, 0.5, 48), hull);
    saucer.position.set(0, 1.15, 0.4);

    const saucerTop = new Mesh(new CylinderGeometry(1.9, 3.05, 0.32, 48), hull);
    saucerTop.position.set(0, 1.53, 0.4);

    const bridge = new Mesh(new SphereGeometry(0.42, 24, 12), accent);
    bridge.position.set(0, 1.85, 0.4);
    bridge.scale.y = 0.6;

    const neck = new Mesh(new BoxGeometry(0.55, 1.15, 1.5), hullDark);
    neck.position.set(0, 0.55, 2.6);
    neck.rotation.x = -0.18;

    const secondaryHull = new Mesh(new CylinderGeometry(0.78, 1.05, 5.2, 32), hull);
    secondaryHull.rotation.x = Math.PI / 2;
    secondaryHull.position.set(0, 0, 4.6);

    const dish = new Mesh(new ConeGeometry(0.66, 0.4, 32), accent);
    dish.rotation.x = Math.PI / 2;
    dish.position.set(0, 0, 7.35);

    const dishHub = new Mesh(new CylinderGeometry(0.14, 0.14, 0.5, 16), accent);
    dishHub.rotation.x = Math.PI / 2;
    dishHub.position.set(0, 0, 7.45);

    for (const side of [-1, 1]) {
      const pylon = new Mesh(new BoxGeometry(0.14, 0.09, 2.6), hullDark);
      pylon.position.set(side * 0.85, 0.85, 5.4);
      pylon.rotation.z = side * 0.42;
      pylon.rotation.y = -side * 0.12;
      this.group.add(pylon);

      const nacelle = new Mesh(new CylinderGeometry(0.34, 0.34, 5.6, 24), hullDark);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(side * 1.7, 1.6, 4.6);
      this.group.add(nacelle);

      const bussard = new Mesh(new SphereGeometry(0.4, 20, 14), collector);
      bussard.position.set(side * 1.7, 1.6, 7.45);
      this.group.add(bussard);

      const tail = new Mesh(new CylinderGeometry(0.2, 0.3, 0.6, 20), accent);
      tail.rotation.x = Math.PI / 2;
      tail.position.set(side * 1.7, 1.6, 1.7);
      this.group.add(tail);
    }

    this.group.add(saucer, saucerTop, bridge, neck, secondaryHull, dish, dishHub);
    this.group.scale.setScalar(0.62);
  }

  setVisible(visible: boolean): void {
    this.group.visible = visible;
  }
}
