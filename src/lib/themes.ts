export type ThemeId = "arctic" | "sandstone" | "obsidian" | "noir" | "gta6";

export interface ThemePreset {
  id: ThemeId;
  name: string;
  contrastLabel: string;
  description: string;
  isSpecial?: boolean;
  spotlightSurface: "light" | "dark";
  zenithColor: string;
  midSkyColor: string;
  horizonColor: string;
  auroraStops: [string, string, string];
  auroraIntensity: number;
  starMix: number;
  gtaMix: number;
  accentColor: string;
  accentStrong: string;
  accentSoft: string;
  heroGradient: string;
  swatches: [string, string, string];
}

export const THEME_STORAGE_KEY = "track-dsa:theme";
export const DEFAULT_THEME_ID: ThemeId = "obsidian";

export const CONTRAST_THEMES: ThemePreset[] = [
  {
    id: "arctic",
    name: "Arctic",
    contrastLabel: "Light Contrast",
    description: "Crisp daylight white & cobalt",
    spotlightSurface: "light",
    zenithColor: "#d9eafd",
    midSkyColor: "#eaf3fe",
    horizonColor: "#f8fbff",
    auroraStops: ["#3b82f6", "#38bdf8", "#818cf8"],
    auroraIntensity: 0.48,
    starMix: 0,
    gtaMix: 0,
    accentColor: "#2563eb",
    accentStrong: "#1d4ed8",
    accentSoft: "rgba(37, 99, 235, 0.11)",
    heroGradient: "linear-gradient(135deg, #16254c 0%, #2563eb 62%, #0284c7 100%)",
    swatches: ["#f4f8ff", "#ffffff", "#2563eb"],
  },
  {
    id: "sandstone",
    name: "Sandstone",
    contrastLabel: "Warm Contrast",
    description: "Soft parchment & espresso ink",
    spotlightSurface: "light",
    zenithColor: "#ece0cf",
    midSkyColor: "#f5ede0",
    horizonColor: "#fbf7ef",
    auroraStops: ["#d97706", "#c2410c", "#e11d48"],
    auroraIntensity: 0.36,
    starMix: 0,
    gtaMix: 0,
    accentColor: "#c2410c",
    accentStrong: "#9a3412",
    accentSoft: "rgba(194, 65, 12, 0.12)",
    heroGradient: "linear-gradient(135deg, #2a1b14 0%, #9a3412 58%, #d97706 100%)",
    swatches: ["#f5ede0", "#fffdf8", "#c2410c"],
  },
  {
    id: "obsidian",
    name: "Obsidian",
    contrastLabel: "Soft Dark",
    description: "Low-glare matte slate & sapphire",
    spotlightSurface: "dark",
    zenithColor: "#060913",
    midSkyColor: "#0c1528",
    horizonColor: "#13203b",
    auroraStops: ["#2563eb", "#1d9aa8", "#5c49b8"],
    auroraIntensity: 0.58,
    starMix: 0.85,
    gtaMix: 0,
    accentColor: "#60a5fa",
    accentStrong: "#2563eb",
    accentSoft: "rgba(96, 165, 250, 0.15)",
    heroGradient: "linear-gradient(135deg, #0d162c 0%, #2563eb 58%, #5c49b8 100%)",
    swatches: ["#0b1120", "#172036", "#60a5fa"],
  },
  {
    id: "noir",
    name: "Noir",
    contrastLabel: "High Contrast",
    description: "Pure OLED black & emerald razor edge",
    spotlightSurface: "dark",
    zenithColor: "#000000",
    midSkyColor: "#03070b",
    horizonColor: "#061015",
    auroraStops: ["#10b981", "#06b6d4", "#22c55e"],
    auroraIntensity: 0.44,
    starMix: 0.95,
    gtaMix: 0,
    accentColor: "#34d399",
    accentStrong: "#059669",
    accentSoft: "rgba(52, 211, 153, 0.16)",
    heroGradient: "linear-gradient(135deg, #020504 0%, #065f46 58%, #047857 100%)",
    swatches: ["#000000", "#111418", "#34d399"],
  },
];

export const GTA6_THEME: ThemePreset = {
  id: "gta6",
  name: "GTA VI · Vice",
  contrastLabel: "Vice Sunset",
  description: "Leonida neon magenta, amber & cyan",
  isSpecial: true,
  spotlightSurface: "dark",
  zenithColor: "#0c051d",
  midSkyColor: "#260d3d",
  horizonColor: "#53194f",
  auroraStops: ["#ff2e93", "#ff8a3d", "#22d3ee"],
  auroraIntensity: 0.72,
  starMix: 0.72,
  gtaMix: 1.0,
  accentColor: "#ff479b",
  accentStrong: "#db2777",
  accentSoft: "rgba(255, 71, 155, 0.18)",
  heroGradient: "linear-gradient(135deg, #2b0b42 0%, #db2777 54%, #f97316 100%)",
  swatches: ["#140826", "#ff3b9a", "#22d3ee"],
};

export const ALL_THEMES: ThemePreset[] = [...CONTRAST_THEMES, GTA6_THEME];

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return ALL_THEMES.some((item) => item.id === value);
}

export function getThemePreset(id: ThemeId): ThemePreset {
  return ALL_THEMES.find((item) => item.id === id) ?? CONTRAST_THEMES[2];
}
