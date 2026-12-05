import * as THREE from "three";

export interface BlackHoleRig {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  update(elapsedSeconds: number, camera: THREE.Camera): void;
  dispose(): void;
}

const RAYMARCH_VERTEX = /* glsl */ `
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RAYMARCH_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLocalCameraPos;

  varying vec3 vLocalPos;

  const float BOUND_R = 480.0;
  const float RS = 36.0;
  const float DISK_IN = 68.4;   // 1.90 * RS
  const float DISK_OUT = 378.0; // 10.5 * RS
  const int MAX_STEPS = 192;

  float hash21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  const mat2 FBM_ROT = mat2(0.80, 0.60, -0.60, 0.80);

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * valueNoise(p);
      p = FBM_ROT * p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  vec2 rotate2D(vec2 v, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
  }

  float diskHeight(float t) {
    // Flared vertical disk envelope H(r)
    return RS * (0.075 + 0.22 * pow(t, 0.85));
  }

  // Dual-phase crossfaded Keplerian plasma pattern (zero windup, zero Moire)
  float sampleDiskPhase(vec2 xz, float rNorm, float angle, float omega, float phaseOffset) {
    float dt = phaseOffset * 6.0;
    float swirl = angle + omega * dt;
    vec2 rotXZ = rotate2D(xz / RS, omega * dt);

    float warp = fbm(rotXZ * 1.15 + vec2(2.3, 5.1));
    vec2 dir1 = vec2(cos(swirl), sin(swirl));
    vec2 dir2 = vec2(cos(swirl * 2.0 + 1.1), sin(swirl * 2.0 + 1.1));

    float lanes = fbm(vec2(rNorm * 10.5 + warp * 1.5, 0.0) + dir1 * 1.65);
    float wisps = fbm(vec2(rNorm * 22.0 - warp * 2.0, 4.3) + dir2 * 2.25);
    float clouds = fbm(rotXZ * 1.85 + vec2(warp * 1.2, -warp * 0.9));

    return lanes * 0.52 + wisps * 0.30 + clouds * 0.18;
  }

  // Returns vec4(sourceRadiance.rgb, extinctionDensity)
  vec4 sampleDiskVolume(vec3 p, vec3 ro, float r, float t, float verticalWeight) {
    float angle = atan(p.z, p.x);

    // Keplerian differential angular velocity
    float omega = 1.25 / pow(t + 0.18, 1.15);

    // Dual-phase crossfade so shear flows forever without winding up
    float rate = 0.16;
    float p1 = fract(uTime * rate);
    float p2 = fract(uTime * rate + 0.5);
    float w1 = 1.0 - abs(p1 * 2.0 - 1.0);
    float w2 = 1.0 - w1;

    float n1 = sampleDiskPhase(p.xz, t, angle, omega, p1 - 0.5);
    float n2 = sampleDiskPhase(p.xz, t, angle, omega, p2 - 0.5);
    float normFactor = inversesqrt(max(w1 * w1 + w2 * w2, 1e-4));
    float turb = clamp(0.5 + ((w1 * (n1 - 0.5) + w2 * (n2 - 0.5)) * normFactor), 0.0, 1.0);

    float filaments = smoothstep(0.24, 0.84, turb);
    float plasma = mix(0.22, 1.15, filaments);

    // Relativistic Doppler beaming: left side (x < 0) approaches camera (+z)
    vec3 velDir = normalize(vec3(p.z, 0.0, -p.x));
    vec3 toCam = normalize(ro - p);
    float cosTheta = dot(velDir, toCam);
    float beta = clamp(sqrt(RS / max(2.0 * (r - RS * 0.7), RS * 0.8)), 0.0, 0.54);
    float dopplerFactor = clamp(1.0 / max(1.0 - beta * cosTheta, 0.42), 0.42, 2.05);
    float beaming = pow(dopplerFactor, 1.15);

    float innerFade = smoothstep(0.0, 0.04, t);
    float outerFade = pow(1.0 - t, 2.25);
    float innerRim = exp(-t * 16.0) * 0.85;

    // Interstellar Gargantua palette (approaching: cream-white/peach, receding: amber/terracotta)
    vec3 creamWhite = vec3(1.0, 0.973, 0.925);   // #fff8ec
    vec3 warmPeach  = vec3(1.0, 0.843, 0.639);   // #ffd7a3
    vec3 amber      = vec3(0.851, 0.420, 0.153); // #d96b27
    vec3 terracotta = vec3(0.369, 0.114, 0.031); // #5e1d08

    vec3 col = mix(creamWhite, warmPeach, smoothstep(0.0, 0.22, t));
    col = mix(col, amber, smoothstep(0.18, 0.62, t));
    col = mix(col, terracotta, smoothstep(0.58, 0.98, t));

    // Doppler color shift
    col = mix(col, creamWhite, clamp(cosTheta * 0.38, 0.0, 0.42) * (1.0 - t * 0.45));
    col = mix(col, terracotta, clamp(-cosTheta * 0.42, 0.0, 0.48) * smoothstep(0.04, 0.55, t));

    // Calibrated HDR source radiance:
    // Mid/outer disk stays in ~0.20..0.75 (rich contrast, no bloom washout),
    // while hottest inner rim & approaching side reach ~1.10..1.45 for filmic bloom.
    float hdrBrightness = (plasma * 0.46 + innerRim * 0.62) * beaming * mix(1.0, 0.45, smoothstep(0.15, 0.95, t));
    vec3 sourceCol = col * hdrBrightness;

    float density = clamp((plasma * 0.75 + innerRim * 0.5) * innerFade * outerFade * verticalWeight * 0.11, 0.0, 0.32);

    return vec4(sourceCol, density);
  }

  vec3 geodesicAccel(vec3 p, vec3 v, float r) {
    vec3 h = cross(p, v);
    float h2 = dot(h, h);
    float r2 = r * r;
    float r5 = r2 * r2 * r;
    return (-1.5 * RS * h2 / max(r5, 1e-4)) * p;
  }

  void main() {
    vec3 ro = uLocalCameraPos;
    vec3 rd = normalize(vLocalPos - ro);

    // Intersect ray with bounding sphere so it works both inside and outside BOUND_R
    float b = dot(ro, rd);
    float c = dot(ro, ro) - BOUND_R * BOUND_R;
    float disc = b * b - c;
    if (disc < 0.0) {
      discard;
    }

    float tNear = max(0.0, -b - sqrt(disc));
    vec3 p = ro + rd * tNear;
    vec3 v = rd;

    vec3 accumCol = vec3(0.0);
    float accumAlpha = 0.0;
    bool hitHorizon = false;
    float minR = 1e6;

    for (int i = 0; i < MAX_STEPS; i++) {
      float r = length(p);
      minR = min(minR, r);

      if (r <= RS * 1.01) {
        hitHorizon = true;
        break;
      }

      if (r > BOUND_R + 2.0 && dot(p, v) > 0.0) {
        break;
      }

      // Adaptive spatial step: proportional to r, capped inside disk envelope scaled by r
      float stepDist = clamp((r - RS * 0.95) * 0.14, 0.85, 12.0);
      float rXZ_pre = length(p.xz);
      if (rXZ_pre >= DISK_IN && rXZ_pre <= DISK_OUT) {
        float tPre = clamp((rXZ_pre - DISK_IN) / (DISK_OUT - DISK_IN), 0.0, 1.0);
        float hPre = diskHeight(tPre);
        if (abs(p.y) < hPre * 4.0) {
          stepDist = min(stepDist, max(hPre * 0.65, r * 0.05));
        }
      }

      float vMag = length(v);
      float dt = stepDist / max(vMag, 1e-4);

      // RK2 midpoint integration of true Schwarzschild null geodesic
      vec3 a0 = geodesicAccel(p, v, r);
      vec3 pMid = p + v * (0.5 * dt);
      vec3 vMid = v + a0 * (0.5 * dt);
      float rMid = length(pMid);
      vec3 aMid = geodesicAccel(pMid, vMid, rMid);

      vec3 pNext = p + vMid * dt;
      vec3 vNext = v + aMid * dt;
      float ds = length(pNext - p);

      // Silky volumetric accretion disk integration inside flared envelope |p.y| < H(r)
      float rXZ = length(pMid.xz);
      if (rXZ >= DISK_IN && rXZ <= DISK_OUT) {
        float t = clamp((rXZ - DISK_IN) / (DISK_OUT - DISK_IN), 0.0, 1.0);
        float H = diskHeight(t);
        if (abs(pMid.y) < H * 2.6) {
          float yNorm = pMid.y / H;
          float verticalWeight = exp(-yNorm * yNorm * 2.1);
          vec4 vol = sampleDiskVolume(pMid, ro, rXZ, t, verticalWeight);
          float tau = vol.a * ds;
          if (tau > 1e-4) {
            float trans = exp(-tau);
            vec3 stepCol = vol.rgb * (1.0 - trans);
            accumCol += (1.0 - accumAlpha) * stepCol;
            accumAlpha += (1.0 - accumAlpha) * (1.0 - trans);
          }
        }
      }

      if ((p.y > 0.0 && pNext.y <= 0.0) || (p.y < 0.0 && pNext.y >= 0.0)) {
        float frac = abs(p.y) / max(abs(p.y - pNext.y), 1e-5);
        vec3 pHit = mix(p, pNext, frac);
        float rHit = length(pHit.xz);
        if (rHit >= DISK_IN && rHit <= DISK_OUT) {
          float tHit = clamp((rHit - DISK_IN) / (DISK_OUT - DISK_IN), 0.0, 1.0);
          float steepness = smoothstep(0.12, 0.55, abs(normalize(vMid).y));
          if (steepness > 0.001) {
            vec4 sheet = sampleDiskVolume(pHit, ro, rHit, tHit, 1.0);
            float sheetTau = sheet.a * max(diskHeight(tHit) * 4.2, 16.0) * steepness;
            if (sheetTau > 1e-4) {
              float sheetTrans = exp(-sheetTau);
              accumCol += (1.0 - accumAlpha) * (sheet.rgb * 1.45) * (1.0 - sheetTrans);
              accumAlpha += (1.0 - accumAlpha) * (1.0 - sheetTrans);
            }
          }
        }
      }

      if (accumAlpha > 0.992) {
        accumAlpha = 1.0;
        break;
      }

      p = pNext;
      v = vNext;
    }

    if (!hitHorizon && length(p) <= RS * 1.8) {
      hitHorizon = true;
    }

    if (!hitHorizon && dot(p, v) > 0.0) {
      // Razor-thin primary photon ring hugging the photon sphere (1.5 * RS) + subtle cool halo
      float dPhoton = max(minR - RS * 1.50, 0.0);
      float primaryRing = exp(-dPhoton * 4.2) * 1.65;
      float secondaryRing = exp(-dPhoton * 1.2) * 0.12;

      vec3 warmRing = vec3(1.0, 0.95, 0.86) * primaryRing;
      vec3 coolHalo = vec3(0.84, 0.91, 1.0) * secondaryRing;
      vec3 photonCol = warmRing + coolHalo;

      float photonAlpha = clamp(primaryRing * 0.55 + secondaryRing * 0.45, 0.0, 0.95);
      accumCol += (1.0 - accumAlpha) * photonCol;
      accumAlpha = clamp(accumAlpha + (1.0 - accumAlpha) * photonAlpha, 0.0, 1.0);
    } else if (hitHorizon) {
      // Event horizon shadow is 100% opaque pitch-black behind any front-side disk plasma
      accumAlpha = 1.0;
    }

    if (accumAlpha < 0.004) {
      discard;
    }

    gl_FragColor = vec4(accumCol, accumAlpha);
  }
`;

export function createGargantuaBlackHole(): BlackHoleRig {
  const group = new THREE.Group();
  group.name = "gargantua-black-hole";

  const disposables: Array<{ dispose(): void }> = [];

  // Apparent Schwarzschild shadow radius = 3*sqrt(3)/2 * RS ≈ 93.53 for RS = 36
  const apparentShadowRadius = (3 * Math.sqrt(3) * 36) / 2;
  const horizonOccluderRadius = Math.round(0.92 * apparentShadowRadius); // ~86
  const boundRadius = 480;

  // 1. Invisible depth-only occluder sphere for graph nodes behind horizon & CLAUDE.md raycasting
  const coreGeo = new THREE.SphereGeometry(horizonOccluderRadius, 48, 48);
  const coreMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.name = "gargantua-event-horizon";
  coreMesh.visible = true;
  coreMesh.renderOrder = 1;
  group.add(coreMesh);
  disposables.push(coreGeo, coreMat);

  // 2. Raymarched 3D Schwarzschild Gravitational-Lensing Gargantua bounding sphere
  const boundGeo = new THREE.SphereGeometry(boundRadius, 48, 32);
  const boundMat = new THREE.ShaderMaterial({
    vertexShader: RAYMARCH_VERTEX,
    fragmentShader: RAYMARCH_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uLocalCameraPos: { value: new THREE.Vector3(0, 30, 415) },
    },
    transparent: true,
    blending: THREE.NormalBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const boundMesh = new THREE.Mesh(boundGeo, boundMat);
  boundMesh.name = "gargantua-raymarch-volume";
  boundMesh.renderOrder = 5;
  // Iconic Interstellar diagonal tilt
  boundMesh.rotation.z = -0.20;
  group.add(boundMesh);
  disposables.push(boundGeo, boundMat);

  const camWorldPos = new THREE.Vector3();
  const invBoundMatrix = new THREE.Matrix4();

  function update(elapsedSeconds: number, camera: THREE.Camera): void {
    boundMat.uniforms.uTime.value = elapsedSeconds;
    camera.getWorldPosition(camWorldPos);
    boundMesh.updateMatrixWorld();
    invBoundMatrix.copy(boundMesh.matrixWorld).invert();
    (boundMat.uniforms.uLocalCameraPos.value as THREE.Vector3)
      .copy(camWorldPos)
      .applyMatrix4(invBoundMatrix);
  }

  function dispose(): void {
    for (const item of disposables) {
      item.dispose();
    }
    group.clear();
  }

  return { group, coreMesh, update, dispose };
}
