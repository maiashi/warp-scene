import {
  AdditiveBlending,
  BufferAttribute,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";
import { flowSpeed, spikeLength, streakColor } from "../core/warpMath";

const STAR_COUNT = 3000;
const FLOW_RANGE = 92;
const FLOW_FAR = -90;

const VERTEX_SHADER = `
attribute vec2 aCorner;
attribute vec3 aPosition;
attribute float aBrightness;
attribute float aSeed;

uniform float uWarpFactor;
uniform float uTime;
uniform float uFlowSpeed;
uniform float uSpikeLength;

varying float vAlong;
varying float vAcross;
varying float vBrightness;

void main() {
  vec3 pos = aPosition;
  pos.z = mod(pos.z + uTime * uFlowSpeed * (0.3 + 0.7 * aSeed) - (-90.0), 92.0) + (-90.0);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  float ds = max(-mv.z, 0.2);
  vec2 radial = mv.xy / max(length(mv.xy), 1e-3);

  float len = uSpikeLength * (0.4 + 0.8 * aSeed) * ds * 0.12;
  float dotSpan = ds * 0.004;
  float alongSpan = max(len, dotSpan);
  float widthSpan = mix(dotSpan, ds * 0.0012, clamp(len / max(dotSpan, 1e-5), 0.0, 1.0));

  vec2 dir = radial;
  vec2 perp = vec2(-dir.y, dir.x);
  vec2 xy = mv.xy + dir * (aCorner.x * alongSpan) + perp * (aCorner.y * widthSpan);

  gl_Position = projectionMatrix * vec4(xy, mv.z, 1.0);
  vAlong = aCorner.x;
  vAcross = aCorner.y;
  vBrightness = aBrightness;
}
`;

const FRAGMENT_SHADER = `
uniform float uWarpFactor;
uniform vec3 uColor;

varying float vAlong;
varying float vAcross;
varying float vBrightness;

void main() {
  vec2 p = vec2(vAlong * 2.0 - 1.0, vAcross);
  float dotMask = smoothstep(1.0, 0.55, length(p));
  float streakMask = (1.0 - abs(vAcross))
    * smoothstep(0.0, 0.25, vAlong)
    * (0.25 + 0.75 * vAlong * vAlong);
  float mask = mix(dotMask, streakMask, uWarpFactor);
  vec3 col = mix(vec3(1.0), uColor, uWarpFactor) * vBrightness;
  gl_FragColor = vec4(col * mask, mask);
}
`;

/** 星野(FR-002/003)。単一の InstancedBufferGeometry で星⇔スパイク光条を連続変形させる */
export class Starfield {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;

  constructor(count = STAR_COUNT) {
    const positions = new Float32Array(count * 3);
    const brightness = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 4 + 56 * Math.pow(Math.random(), 0.6);
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius * 0.75;
      positions[i * 3 + 2] = FLOW_FAR + Math.random() * FLOW_RANGE;
      brightness[i] = 0.35 + Math.random() * 0.65;
      seeds[i] = Math.random();
    }

    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute(
      "aCorner",
      new BufferAttribute(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), 2),
    );
    geometry.setAttribute("aPosition", new InstancedBufferAttribute(positions, 3));
    geometry.setAttribute("aBrightness", new InstancedBufferAttribute(brightness, 1));
    geometry.setAttribute("aSeed", new InstancedBufferAttribute(seeds, 1));
    geometry.setIndex([0, 1, 2, 2, 1, 3]);
    geometry.instanceCount = count;

    this.material = new ShaderMaterial({
      uniforms: {
        uWarpFactor: { value: 0 },
        uTime: { value: 0 },
        uFlowSpeed: { value: 1 },
        uSpikeLength: { value: 0 },
        uColor: { value: new Vector3(1, 1, 1) },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });

    this.mesh = new Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
  }

  update(timeSec: number, warpFactor: number): void {
    const u = this.material.uniforms;
    u.uTime.value = timeSec;
    u.uWarpFactor.value = warpFactor;
    u.uFlowSpeed.value = 1 + 18 * (flowSpeed(warpFactor) - 1);
    u.uSpikeLength.value = spikeLength(warpFactor);
    const c = streakColor(warpFactor);
    (u.uColor.value as Vector3).set(c.r, c.g, c.b);
  }
}
