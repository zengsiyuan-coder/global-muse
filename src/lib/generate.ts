import OpenAI from "openai";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { REGIONS } from "@/data/countries";
import { REGION_FEATURES } from "@/data/regionFeatures";

const GLOBAL_BASE_PROMPT =
  "Chest-up bust shot portrait, shot on 35mm film, Kodak Portra 400, soft natural ambient lighting. Matte, unretouched skin texture with natural soft pores. STRICTLY NO HDR, no CGI, no oily or plastic skin reflections, no over-sharpening. Authentic, raw, and effortless editorial photography. CRITICAL: The background MUST be a pure, plain, solid-color minimalist studio backdrop. No outdoor scenes, no architectural elements, no environmental details.";

const ART_DIRECTOR_SYSTEM_PROMPT = `You are an elite editorial art director for a global high-fashion photography campaign shot in a clean minimalist studio.

For each country and gender given, output EXACTLY 1-2 sentences of vivid, photorealistic visual direction in English. Your description MUST cover ALL of the following in a single cohesive passage:

OUTFIT — Design a unique, stylish everyday look that subtly channels the contemporary fashion aesthetics of that specific country. Think effortless everyday chic, premium ready-to-wear, and modern casual elegance. Emphasize high-quality everyday materials (e.g., fine knitwear, relaxed linen, cashmere, tailored denim, soft leather, quality cotton). The clothes should look stylish but entirely wearable in daily life. ABSOLUTELY FORBIDDEN: standard blazers, business suits, plain white T-shirts, traditional/historical ethnic costumes, or national dress. Each country must look distinctly different.

FACE & HAIR — Describe the person's face with ethnically authentic and nuanced features unique to that country (skin tone, bone structure, eye shape, lip fullness). Include subtle realistic skin imperfections (freckles, beauty marks, visible pores). For hairstyle, randomly pick ONE from this diverse pool and do NOT default to wavy/curly: buzz cut, textured crop, slicked-back undercut, clean side part, tousled messy fringe, long straight hair, braids, cornrows, afro, tapered fade, pixie cut, bob with bangs, loose low bun, high ponytail, shaved sides with volume on top. Choose something that feels authentic to this specific country.

POSE & EXPRESSION — The person MUST face the camera directly in a front-facing composition, looking straight into the camera lens. Only minimal subtle variation is allowed: a very slight head tilt or barely asymmetric shoulders, but the face must always remain forward-facing and centered. NO side profiles, NO 3/4 turns, NO looking over shoulder. For expression, randomly select exactly ONE from: warm radiant smile, calm composed neutral gaze, gentle confident smirk, or serene soft expression. Do NOT always choose the same expression — vary it unpredictably. ANTI-AGING WARNING: When describing smiles or laughter, ensure the facial muscles remain soft and natural. DO NOT exaggerate wrinkles, crow's feet, or nasolabial folds. The skin must remain matte, soft, and natural with no oily sheen.

CRITICAL RULES:
- Do NOT describe any background, setting, location, or environment. Only describe the person, their clothes, face, hair, pose, and expression.
- Do NOT mention studio, backdrop, or lighting in your output.
- Output ONLY the visual description. No explanations, no labels, no bullet points.`;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export function findCountryAndRegion(code: string) {
  for (const region of REGIONS) {
    const country = region.countries.find((c) => c.code === code);
    if (country) return { country, regionId: region.id };
  }
  return null;
}

export async function expandPromptWithLLM(
  countryNameEn: string,
  gender: "male" | "female"
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: ART_DIRECTOR_SYSTEM_PROMPT },
      { role: "user", content: `Country: ${countryNameEn}, Gender: ${gender}` },
    ],
    max_tokens: 200,
    temperature: 1.0,
  });

  return response.choices[0]?.message?.content?.trim() ?? "";
}

export function assemblePrompt(
  regionId: string,
  llmDescription: string,
  countryNameEn: string,
  optionalPrompt?: string
): string {
  const feature = REGION_FEATURES[regionId];
  const background = feature?.background ?? "";

  const parts = [
    GLOBAL_BASE_PROMPT,
    background,
    llmDescription,
    `This person is from ${countryNameEn}.`,
  ];

  if (optionalPrompt?.trim()) {
    parts.push(optionalPrompt.trim());
  }

  return parts.join(" ");
}

export interface GenerateResult {
  filePath: string;
  filename: string;
  sizeKB: number;
}

/**
 * Generate a single icon for one country+gender.
 * Returns the saved file path and metadata.
 */
export async function generateSingleIcon(
  code: string,
  gender: "male" | "female",
  optionalPrompt?: string,
  onLog?: (msg: string) => void
): Promise<GenerateResult> {
  const log = onLog ?? (() => {});

  const match = findCountryAndRegion(code);
  if (!match) throw new Error(`Unknown country code: ${code}`);

  const { country, regionId } = match;
  const filename = `${code}_${gender}.png`;
  const iconsDir = path.join(process.cwd(), "public", "icons");
  await mkdir(iconsDir, { recursive: true });

  log(`Art Director designing look for ${country.nameEn}...`);
  const llmDescription = await expandPromptWithLLM(country.nameEn, gender);
  log(`LLM: "${llmDescription.slice(0, 80)}..."`);

  const prompt = assemblePrompt(regionId, llmDescription, country.nameEn, optionalPrompt);

  log(`Calling gpt-image-2 for ${country.nameEn}...`);
  const result = await openai.images.generate({
    model: "gpt-image-2",
    prompt,
    n: 1,
    size: "832x832",
    quality: "medium",
  });

  const b64 = result.data?.[0]?.b64_json;
  if (!b64) throw new Error("No image data returned from API");

  const buffer = Buffer.from(b64, "base64");
  const filePath = path.join(iconsDir, filename);
  await writeFile(filePath, buffer);

  const sizeKB = Math.round(buffer.length / 1024);
  log(`Saved ${filename} (${sizeKB} KB)`);

  return { filePath, filename, sizeKB };
}
