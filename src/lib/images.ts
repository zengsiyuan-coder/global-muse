import { mkdir, readFile, readdir, realpath, stat, writeFile } from "fs/promises";
import path from "path";
import { REGION_LABELS } from "@/data/regionFeatures";
import { STYLES } from "@/data/styles";
import { SCENES } from "@/data/scenes";
import { SHOTS } from "@/data/shots";
import type { GenerateParams } from "@/lib/generate";

// Runtime images and settings are read from disk, not bundled into the server.
const IMAGE_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "public");
const STORE_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), ".image-store");
const IMAGE_EXTENSION = /\.(png|jpe?g|webp)$/i;

export function isGenerateParams(value: unknown): value is GenerateParams {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return typeof p.regionId === "string" && Object.hasOwn(REGION_LABELS, p.regionId)
    && (p.gender === "male" || p.gender === "female")
    && STYLES.some(s => s.id === p.style)
    && SCENES.some(s => s.id === p.scene)
    && SHOTS.some(s => s.id === p.shot)
    && typeof p.creativity === "number" && Number.isFinite(p.creativity) && p.creativity >= 0 && p.creativity <= 100
    && typeof p.intensity === "number" && Number.isFinite(p.intensity) && p.intensity >= 0 && p.intensity <= 100
    && (p.optionalPrompt === undefined || (typeof p.optionalPrompt === "string" && p.optionalPrompt.length <= 2000))
    && (p.batchIndex === undefined || (typeof p.batchIndex === "number" && Number.isInteger(p.batchIndex) && p.batchIndex >= 0 && p.batchIndex < 10));
}

export function imageUrl(filename: string): string {
  return `/api/images/${filename.split(path.sep).map(encodeURIComponent).join("/")}`;
}

export async function resolveImagePath(filename: string): Promise<string | null> {
  if (!IMAGE_EXTENSION.test(filename) || filename.includes("\\") || filename.includes("\0")
    || filename.split("/").some(part => !part || part === "." || part === "..")) return null;
  try {
    const root = await realpath(IMAGE_DIR);
    const file = await realpath(path.join(IMAGE_DIR, filename));
    return file.startsWith(root + path.sep) ? file : null;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function saveImageParams(filename: string, params: GenerateParams, prompt: string) {
  if (!isGenerateParams(params)) throw new Error("Invalid image settings");
  await mkdir(STORE_DIR, { recursive: true });
  await writeFile(path.join(STORE_DIR, encodeURIComponent(filename) + ".json"), JSON.stringify({ params, prompt }));
}

async function readImageParams(filename: string): Promise<GenerateParams | undefined> {
  try {
    const raw = await readFile(path.join(STORE_DIR, encodeURIComponent(filename) + ".json"), "utf8");
    const data = JSON.parse(raw);
    return isGenerateParams(data?.params) ? data.params : undefined;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT" || err instanceof SyntaxError) return undefined;
    throw err;
  }
}

export async function listImages() {
  // shortcut: scan the local library; add an index if it grows to thousands of images.
  let filenames: string[];
  try {
    filenames = await readdir(IMAGE_DIR, { recursive: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const images = await Promise.all(filenames.filter(name => IMAGE_EXTENSION.test(name)).map(async filename => {
    const file = await resolveImagePath(filename);
    if (!file) return null;
    const info = await stat(path.join(IMAGE_DIR, filename));
    if (!info.isFile()) return null;
    const params = await readImageParams(filename);
    return {
      type: "image" as const,
      url: imageUrl(filename),
      filename,
      country: params ? REGION_LABELS[params.regionId] : undefined,
      createdAt: info.mtimeMs,
      params,
    };
  }));
  return images.filter(image => image !== null).sort((a, b) => b.createdAt - a.createdAt);
}
