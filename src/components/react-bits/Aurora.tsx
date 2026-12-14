"use client";

import { useEffect, useRef } from "react";
import type { ThemePreset } from "@/lib/themes";

interface AuroraProps {
  theme: ThemePreset;
  amplitude?: number;
  speed?: number;
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uAmplitude;
  uniform float uIntensity;
  uniform float uStarMix;
  uniform float uGtaMix;
  uniform vec3 uZenith;
  uniform vec3 uMidSky;
  uniform vec3 uHorizon;
  uniform vec3 uColor0;
  uniform vec3 uColor1;
  uniform vec3 uColor2;

  vec3 permute(vec3 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution.xy;
    float aspect = uResolution.x / max(1.0, uResolution.y);

    // Smooth atmospheric gradient
    vec3 bg = mix(uHorizon, uMidSky, smoothstep(0.0, 0.56, uv.y));
    bg = mix(bg, uZenith, smoothstep(0.42, 1.0, uv.y));

    // Silky three-stop organic aurora waves
    float n1 = snoise(vec2(uv.x * 1.45 + uTime * 0.045, uv.y * 0.9 - uTime * 0.035));
    float n2 = snoise(vec2(uv.x * 2.2 - uTime * 0.032 + 4.1, uv.y * 1.2 + uTime * 0.025));

    float yWave1 = 0.64 + n1 * 0.24 * uAmplitude;
    float yWave2 = 0.34 + n2 * 0.22 * uAmplitude;

    float ribbon1 = exp(-pow((uv.y - yWave1) * 3.0, 2.0));
    float ribbon2 = exp(-pow((uv.y - yWave2) * 3.4, 2.0));
    float glowOrb = exp(-pow(length((uv - vec2(0.18 + 0.08 * sin(uTime * 0.1), 0.72)) * vec2(1.0, 1.35)), 2.0) * 2.4);

    float mix1 = smoothstep(0.0, 0.85, clamp(uv.x + n1 * 0.18, 0.0, 1.0));
    float mix2 = smoothstep(0.15, 0.95, clamp(1.0 - uv.x + n2 * 0.18, 0.0, 1.0));

    vec3 silkA = mix(uColor0, uColor1, mix1);
    vec3 silkB = mix(uColor1, uColor2, mix2);

    vec3 col = bg;
    col = mix(col, silkA, clamp(ribbon1 * uIntensity * 0.56, 0.0, 0.74));
    col = mix(col, silkB, clamp(ribbon2 * uIntensity * 0.44, 0.0, 0.64));
    col += uColor2 * glowOrb * uIntensity * 0.18;

    // Special GTA VI Vice Sunset layer
    if (uGtaMix > 0.005) {
      vec2 sunPos = vec2(0.76, 0.25);
      vec2 pSun = (uv - sunPos) * vec2(aspect, 1.0);
      float dSun = length(pSun);

      // Warm coral-magenta horizon haze
      float haze = exp(-pow((uv.y - 0.16) * 4.2, 2.0));
      col += mix(vec3(1.0, 0.36, 0.28), vec3(1.0, 0.16, 0.58), uv.x) * haze * 0.28 * uGtaMix;

      // Retro Leonida sunset orb with subtle horizontal horizon cuts
      float sunMask = smoothstep(0.225, 0.218, dSun);
      float cut = smoothstep(0.0, 0.25, sin(uv.y * 175.0 - uTime * 0.35) + (uv.y - 0.12) * 5.2);
      vec3 sunGrad = mix(vec3(1.0, 0.22, 0.58), vec3(1.0, 0.82, 0.32), smoothstep(0.10, 0.40, uv.y));
      col = mix(col, sunGrad, sunMask * clamp(cut, 0.25, 1.0) * 0.68 * uGtaMix);

      // Sun halo & cyan edge rim highlight
      float halo = exp(-dSun * 4.4);
      col += vec3(1.0, 0.34, 0.62) * halo * 0.32 * uGtaMix;

      // Distant silhouetted Leonida coastline ridge & palm crown shimmer
      float ridge = 0.065 + 0.018 * snoise(vec2(uv.x * 5.5, 1.2)) + 0.009 * sin(uv.x * 24.0);
      float palmCluster = exp(-pow((uv.x - 0.86) * 14.0, 2.0)) * 0.032 + exp(-pow((uv.x - 0.64) * 18.0, 2.0)) * 0.022;
      float silhouette = smoothstep(ridge + palmCluster + 0.008, ridge + palmCluster, uv.y);
      vec3 silColor = vec3(0.045, 0.015, 0.11);
      col = mix(col, silColor, silhouette * 0.78 * uGtaMix);
    }

    // Subtle pinpoint micro-stars for dark themes
    if (uStarMix > 0.02) {
      vec2 grid = uv * vec2(150.0, 88.0);
      vec2 cell = floor(grid);
      vec2 f = fract(grid) - 0.5;
      float rnd = hash(cell);
      if (rnd > 0.978) {
        float d = length(f);
        float twinkle = 0.5 + 0.5 * sin(uTime * (1.2 + rnd * 2.0) + rnd * 50.0);
        float star = exp(-d * d * 75.0) * twinkle * smoothstep(0.2, 0.85, uv.y);
        col += vec3(0.86, 0.92, 1.0) * star * uStarMix * 0.36;
      }
    }

    // Subtle film dither to prevent banding
    col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.006;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function hexToVec3(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function lerpNum(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerpVec3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [lerpNum(a[0], b[0], t), lerpNum(a[1], b[1], t), lerpNum(a[2], b[2], t)];
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function Aurora({ theme, amplitude = 1.0, speed = 1.0 }: AuroraProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<ThemePreset>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement("canvas");
    canvas.className = "aurora-canvas";
    container.appendChild(canvas);

    const gl = canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "high-performance" });
    if (!gl) {
      return () => {
        if (canvas.parentNode === container) container.removeChild(canvas);
      };
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      return () => {
        if (canvas.parentNode === container) container.removeChild(canvas);
      };
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const posLoc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uAmplitude = gl.getUniformLocation(program, "uAmplitude");
    const uIntensity = gl.getUniformLocation(program, "uIntensity");
    const uStarMix = gl.getUniformLocation(program, "uStarMix");
    const uGtaMix = gl.getUniformLocation(program, "uGtaMix");
    const uZenith = gl.getUniformLocation(program, "uZenith");
    const uMidSky = gl.getUniformLocation(program, "uMidSky");
    const uHorizon = gl.getUniformLocation(program, "uHorizon");
    const uColor0 = gl.getUniformLocation(program, "uColor0");
    const uColor1 = gl.getUniformLocation(program, "uColor1");
    const uColor2 = gl.getUniformLocation(program, "uColor2");

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor((container.clientWidth || window.innerWidth) * dpr));
      const h = Math.max(1, Math.floor((container.clientHeight || window.innerHeight) * dpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uResolution, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const init = themeRef.current;
    let curZenith = hexToVec3(init.zenithColor);
    let curMid = hexToVec3(init.midSkyColor);
    let curHorizon = hexToVec3(init.horizonColor);
    let curC0 = hexToVec3(init.auroraStops[0]);
    let curC1 = hexToVec3(init.auroraStops[1]);
    let curC2 = hexToVec3(init.auroraStops[2]);
    let curIntensity = init.auroraIntensity;
    let curStarMix = init.starMix;
    let curGtaMix = init.gtaMix;

    let lastTime = performance.now();
    let elapsed = 0;
    let rafId = 0;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt * speed * (prefersReducedMotion ? 0.1 : 1);

      const target = themeRef.current;
      const blend = Math.min(1, dt * 6.5);

      curZenith = lerpVec3(curZenith, hexToVec3(target.zenithColor), blend);
      curMid = lerpVec3(curMid, hexToVec3(target.midSkyColor), blend);
      curHorizon = lerpVec3(curHorizon, hexToVec3(target.horizonColor), blend);
      curC0 = lerpVec3(curC0, hexToVec3(target.auroraStops[0]), blend);
      curC1 = lerpVec3(curC1, hexToVec3(target.auroraStops[1]), blend);
      curC2 = lerpVec3(curC2, hexToVec3(target.auroraStops[2]), blend);
      curIntensity = lerpNum(curIntensity, target.auroraIntensity, blend);
      curStarMix = lerpNum(curStarMix, target.starMix, blend);
      curGtaMix = lerpNum(curGtaMix, target.gtaMix, blend);

      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uAmplitude, amplitude);
      gl.uniform1f(uIntensity, curIntensity);
      gl.uniform1f(uStarMix, curStarMix);
      gl.uniform1f(uGtaMix, curGtaMix);
      gl.uniform3fv(uZenith, curZenith);
      gl.uniform3fv(uMidSky, curMid);
      gl.uniform3fv(uHorizon, curHorizon);
      gl.uniform3fv(uColor0, curC0);
      gl.uniform3fv(uColor1, curC1);
      gl.uniform3fv(uColor2, curC2);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (canvas.parentNode === container) container.removeChild(canvas);
    };
  }, [amplitude, speed]);

  return <div ref={containerRef} className="aurora-backdrop-layer" aria-hidden="true" />;
}
