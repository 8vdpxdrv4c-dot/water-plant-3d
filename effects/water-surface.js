/**
 * water-surface.js — Basin water with absorption, caustic hint, clarity ladder
 * Tuned to sit beside Ultra-Water Lagoon without competing as open ocean.
 */
import * as THREE from 'three';

const WaterShader = {
  uniforms: {
    uTime: { value: 0 },
    uColorDeep: { value: new THREE.Color(0x0a4a78) },
    uColorShallow: { value: new THREE.Color(0x6ec8ef) },
    uOpacity: { value: 0.78 },
    uWave: { value: 0.45 },
    uClarity: { value: 0.5 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.75, 0.35).normalize() },
  },
  vertexShader: /* glsl */`
    uniform float uTime;
    uniform float uWave;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec3 vView;
    varying float vElev;

    void main() {
      vUv = uv;
      vec3 pos = position;
      float w1 = sin(pos.x * 2.1 + uTime * 0.9) * 0.018 * uWave;
      float w2 = cos(pos.y * 1.7 + uTime * 0.72) * 0.012 * uWave;
      float w3 = sin((pos.x + pos.y) * 3.4 + uTime * 1.15) * 0.006 * uWave;
      pos.z += w1 + w2 + w3;
      vElev = w1 + w2 + w3;

      // analytic normal from wave grads
      float dx = cos(pos.x * 2.1 + uTime * 0.9) * 2.1 * 0.018 * uWave
               + cos((pos.x + pos.y) * 3.4 + uTime * 1.15) * 3.4 * 0.006 * uWave;
      float dy = -sin(pos.y * 1.7 + uTime * 0.72) * 1.7 * 0.012 * uWave
               + cos((pos.x + pos.y) * 3.4 + uTime * 1.15) * 3.4 * 0.006 * uWave;
      vec3 n = normalize(vec3(-dx, -dy, 1.0));

      vec4 wp = modelMatrix * vec4(pos, 1.0);
      vWorld = wp.xyz;
      vNormal = normalize(mat3(modelMatrix) * n);
      vView = cameraPosition - wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */`
    uniform vec3 uColorDeep;
    uniform vec3 uColorShallow;
    uniform float uOpacity;
    uniform float uTime;
    uniform float uClarity;
    uniform vec3 uSunDir;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec3 vView;
    varying float vElev;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0; float a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.07 + 17.0; a *= 0.5; }
      return v;
    }

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vView);
      vec3 L = normalize(uSunDir);
      float ndv = max(dot(N, V), 0.0);
      float fres = pow(1.0 - ndv, 2.8);

      // absorption / turbidity by clarity (low = murky brown-green cast)
      vec3 murky = vec3(0.22, 0.28, 0.18);
      vec3 deep = mix(murky, uColorDeep, 0.35 + uClarity * 0.65);
      vec3 shallow = mix(vec3(0.45, 0.55, 0.42), uColorShallow, 0.4 + uClarity * 0.6);

      // soft caustic lattice under surface
      vec2 cuv = vWorld.xz * 0.55 + vec2(uTime * 0.05, -uTime * 0.03);
      float cau = fbm(cuv * 2.4) * fbm(cuv.yx * 1.7 + 3.1);
      cau = smoothstep(0.35, 0.75, cau) * (0.12 + uClarity * 0.22);

      // specular + sparkle
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 64.0) * (0.35 + uClarity * 0.4);
      float spark = 0.5 + 0.5 * sin((vUv.x * 18.0 + vUv.y * 11.0) + uTime * 1.3 + vElev * 50.0);
      spark *= fres * (0.05 + uClarity * 0.06);

      vec3 col = mix(deep, shallow, fres * 0.7 + 0.15 + cau * 0.35);
      col += vec3(0.75, 0.9, 1.0) * fres * (0.45 + uClarity * 0.25);
      col += vec3(1.0, 0.98, 0.92) * (spec + spark);
      col += vec3(0.55, 0.85, 1.0) * cau;

      // edge foam hint
      float edge = smoothstep(0.02, 0.12, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
      col = mix(col + vec3(0.35, 0.45, 0.5) * 0.15, col, edge);

      float a = mix(uOpacity * (0.92 - uClarity * 0.12), 0.94, fres * 0.85);
      gl_FragColor = vec4(col, clamp(a, 0.35, 0.95));
    }
  `,
};

export function createWaterSurface(opts = {}) {
  const w = opts.width ?? 4;
  const d = opts.depth ?? 3;
  const geo = new THREE.PlaneGeometry(w, d, 72, 52);
  const uniforms = THREE.UniformsUtils.clone(WaterShader.uniforms);
  if (opts.colorDeep) uniforms.uColorDeep.value.set(opts.colorDeep);
  if (opts.colorShallow) uniforms.uColorShallow.value.set(opts.colorShallow);
  uniforms.uOpacity.value = opts.opacity ?? 0.78;
  uniforms.uWave.value = opts.wave ?? 0.45;
  uniforms.uClarity.value = opts.clarity ?? 0.5;

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: WaterShader.vertexShader,
    fragmentShader: WaterShader.fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  mesh.name = 'basinWater';

  return {
    mesh,
    uniforms,
    update(dt, elapsed) {
      uniforms.uTime.value = elapsed ?? (uniforms.uTime.value + (dt || 0));
    },
    setClarity(t) {
      const c = THREE.MathUtils.clamp(t, 0, 1);
      uniforms.uClarity.value = c;
      // murky → clear tropical
      uniforms.uColorDeep.value.setRGB(
        0.04 + c * 0.06,
        0.22 + c * 0.28,
        0.38 + c * 0.32,
      );
      uniforms.uColorShallow.value.setRGB(
        0.35 + c * 0.28,
        0.62 + c * 0.25,
        0.72 + c * 0.22,
      );
      uniforms.uOpacity.value = 0.86 - c * 0.14;
      uniforms.uWave.value = 0.55 - c * 0.18;
    },
    setSunDir(v) {
      if (v) uniforms.uSunDir.value.copy(v).normalize();
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
