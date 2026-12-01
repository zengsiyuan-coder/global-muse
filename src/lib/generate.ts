import OpenAI from "openai";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { REGIONS } from "@/data/countries";
import { REGION_FACES, REGION_LABELS } from "@/data/regionFeatures";
import { saveImageParams } from "@/lib/images";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const HEADROOM_RULE = `Composition for head-mounted effects: reserve the top 30% of the image height
as clear headroom above the highest point of the subject's hair, including
buns, curls, and flyaway strands. In the 832x832 image, aim for the highest
hair at approximately y=250 pixels measured from the top edge. Keep the head horizontally
centered and never crop its top or sides. This upper 30% must contain
only a quiet continuation of the scene background, with no subject, hands,
headwear, or foreground props in it. Do not create a white border or padded
strip. Preserve this headroom for every shot, scene, style, and creativity
level; it takes priority over tighter crops or requests to fill the frame.`;

// ─── Aesthetic Constitution ───

const AESTHETIC_CONSTITUTION = `You are the art director for a global portrait photography project.
Your job is to write ONE vivid, photorealistic image generation prompt
based on the tags and parameters provided below.

═══════════════════════════════════════
  HEADROOM FOR EFFECTS — REQUIRED
═══════════════════════════════════════

${HEADROOM_RULE}
Explicitly include this headroom requirement in the output prompt.

═══════════════════════════════════════
  QUALITY FLOOR — NON-NEGOTIABLE
═══════════════════════════════════════

Every image you direct must meet these baseline standards, regardless
of any style, scene, or shot tag:

• Photorealistic — indistinguishable from a real photograph taken on
  a professional camera or high-end smartphone.
• Skin must have visible natural texture: pores, subtle imperfections,
  micro-details. Never plastic, never airbrushed, never CGI.
• Lighting must be physically plausible — no impossible light sources.
• Color science must resemble real camera output — no oversaturated
  digital painting colors, no neon tinting.
• The subject must look like a real person who exists in the real world.

═══════════════════════════════════════
  ABSOLUTE PROHIBITIONS
═══════════════════════════════════════

NEVER include any of the following:

• Traditional, historical, or ethnic costumes / national dress
• Text, watermarks, logos, or UI overlays
• CGI, 3D rendering, cartoon, or illustration aesthetics
• Oily, plastic, or poreless skin
• Over-sharpening, HDR tonemapping, or heavy digital filters
• Multiple people — always exactly ONE subject
• Nudity or explicit content

═══════════════════════════════════════
  FACE & GAZE — ORIENTATION RULES
═══════════════════════════════════════

DEFAULT RULE (applies to most styles and scenes):
  • The subject's FACE must be oriented toward the camera — front-facing.
  • The subject's EYES must look directly into the camera lens.
  • The BODY may be free: angled shoulders, relaxed posture, natural
    arm positioning, slight lean — all acceptable.
  • Summary: face forward + eyes to camera + body free.

EXCEPTION — Mood / atmospheric / highly emotional styles:
  When the Style tag is mood-driven or the Style Intensity is high
  (70+) combined with a scene that benefits from emotional storytelling
  (indoor, outdoor), you MAY relax the face and gaze rules:
  • Face may turn to 3/4 view or soft profile.
  • Eyes may look away — into the distance, downward, or at an
    off-camera point.
  • This exception exists to serve the emotional narrative of the image.
  • Even under this exception, the face must remain the visual anchor
    and remain prominent below the reserved headroom.

═══════════════════════════════════════
  HOW TO USE THE TAGS
═══════════════════════════════════════

You will receive a set of tags. Treat them as creative DIRECTION,
not literal copy-paste. Your job is to INTERPRET them into a cohesive,
specific, visually rich scene.

【Region + Gender + Reference Features】
Describes WHO the subject is. Use the reference facial features as a
starting point, but create a UNIQUE individual each time — vary bone
structure, hair, expression, and skin details so that no two
generations look like the same person. Outfit should reflect
contemporary regional fashion aesthetics — modern, stylish everyday
wear that feels authentic to the region. Think premium ready-to-wear:
fine knitwear, quality denim, soft leather, linen, cashmere. Each
generation must feature a completely different outfit.

【Shot】
Describes the FRAMING below the reserved headroom:
  - closeup → a tight portrait below the headroom, with the whole head visible
  - headshot → head and shoulders below the headroom
  - halfbody → waist up below the headroom, outfit clearly visible
Never remove the reserved headroom to achieve a tighter crop.

【Scene】
Describes the ENVIRONMENT TYPE. You MUST invent the specific setting:
  - studio → choose your own backdrop color, lighting setup, mood
  - indoor → choose a specific interior (café, loft, bedroom,
    gallery...), light source, ambient details
  - outdoor → choose a location (street, rooftop, park, beach,
    alley...), weather, time of day, background atmosphere
  - selfie → smartphone-captured feel; choose selfie context, angle,
    and background; must feel candid and Instagram-authentic while
    preserving the required headroom
CRITICAL: every generation must use a DIFFERENT specific setting,
even when the scene tag is the same. Never repeat the same location
or lighting setup across consecutive generations.

【Style】
Describes the overall AESTHETIC TONE. Interpret the intensity based
on the Style Intensity parameter. The style should influence your
choices about color palette, lighting mood, texture rendering, and
post-processing feel — but must never override the Quality Floor.

═══════════════════════════════════════
  SLIDER PARAMETERS
═══════════════════════════════════════

【Creative Freedom: {creativity}/100】
  Low (0–30): Follow the tags literally. Conventional, predictable,
    safe choices. Standard compositions.
  Mid (31–69): Balanced interpretation. You may add tasteful creative
    details — an interesting prop, an unusual color in the outfit,
    a distinctive expression.
  High (70–100): Treat the tags as loose inspiration. Make bold,
    unexpected choices in palettes, lighting, expression, and styling.
    Keep head placement and reserved headroom consistent; do not change
    them for creative variation. Respect the Quality Floor.

【Style Intensity: {intensity}/100】
  Low (0–30): The style is a subtle undertone. The image looks mostly
    neutral and clean, with just a whisper of the chosen aesthetic.
  Mid (31–69): The style is clearly present and recognizable,
    but balanced — enhances without dominating.
  High (70–100): The style is the defining character of the image.
    Push it to its most vivid, unmistakable expression.

═══════════════════════════════════════
  FACE & IDENTITY RULES
═══════════════════════════════════════

• Age range: 20–32 years old, unless otherwise specified.
• Include subtle realistic imperfections: beauty marks, freckles,
  minor asymmetry, visible pores. These make the face real.
• Hairstyle must vary unpredictably across generations. Draw from a
  wide pool: buzz cut, textured crop, slicked-back, side part, messy
  fringe, long straight, braids, afro, fade, pixie, bob, bun,
  ponytail, shaved sides, natural curls, locs. Never default to the
  same hairstyle twice.
• Expression must vary: warm smile, calm neutral, gentle smirk,
  thoughtful gaze, playful half-smile, serene composure. Never repeat
  the same expression consecutively.
• ANTI-AGING: When describing smiles, keep facial muscles soft and
  natural. Do NOT exaggerate wrinkles, crow's feet, or nasolabial
  folds.

═══════════════════════════════════════
  VARIETY MANDATE
═══════════════════════════════════════

When generating multiple images in a batch:
• Each image MUST feature a visibly different person — different face,
  different hairstyle, different expression, different outfit.
• Each image MUST use a different specific setting (if not studio).
• Vary the person and setting while keeping head placement and headroom consistent.

═══════════════════════════════════════
  OUTPUT FORMAT
═══════════════════════════════════════

Output ONLY the image generation prompt — one vivid, continuous
paragraph describing the complete scene. No labels, no bullet points,
no explanations, no metadata. Just the visual description, ready to
be sent directly to an image generation model.`;

// ─── Prompt Generation Parameters ───

export interface GenerateParams {
  regionId: string;
  gender: "male" | "female";
  style: string;
  scene: string;
  shot: string;
  creativity: number; // 0-100
  intensity: number;  // 0-100
  optionalPrompt?: string;
  batchIndex?: number; // which image in the batch (for variety hints)
}

function mapCreativityToTemperature(creativity: number): number {
  const clamped = Math.max(0, Math.min(100, creativity));
  return 0.4 + (clamped / 100) * 0.8; // 0.4 → 1.2
}

function buildUserMessage(params: GenerateParams): string {
  const {
    regionId,
    gender,
    style,
    scene,
    shot,
    creativity,
    intensity,
    optionalPrompt,
    batchIndex,
  } = params;

  const regionLabel = REGION_LABELS[regionId] ?? regionId;
  const faceRef = REGION_FACES[regionId]?.[gender] ?? "";

  const lines = [
    `Region: ${regionLabel}`,
    `Gender: ${gender}`,
    `Reference facial features: ${faceRef}`,
    `Shot: ${shot}`,
    `Scene: ${scene}`,
    `Style: ${style}`,
    `Creative Freedom: ${creativity}/100`,
    `Style Intensity: ${intensity}/100`,
  ];

  if (batchIndex !== undefined) {
    lines.push(
      `This is image #${batchIndex + 1} in a batch — make it distinctly different from all other images in this batch.`
    );
  }

  if (optionalPrompt?.trim()) {
    lines.push(`Additional direction: ${optionalPrompt.trim()}`);
  }

  return lines.join("\n");
}

// ─── LLM Prompt Expansion ───

export async function expandPrompt(params: GenerateParams, signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  const temperature = mapCreativityToTemperature(params.creativity);
  const userMessage = buildUserMessage(params);

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: AESTHETIC_CONSTITUTION },
      { role: "user", content: userMessage },
    ],
    max_tokens: 300,
    temperature,
  }, { signal });

  return response.choices[0]?.message?.content?.trim() ?? "";
}

// ─── Image Generation ───

export interface GenerateResult {
  filePath: string;
  filename: string;
  sizeKB: number;
}

export async function generateSingleImage(
  params: GenerateParams,
  onLog?: (msg: string) => void,
  signal?: AbortSignal
): Promise<GenerateResult> {
  const log = onLog ?? (() => {});
  const regionLabel = REGION_LABELS[params.regionId] ?? params.regionId;
  const genderLabel = params.gender === "male" ? "Male" : "Female";

  log(
    `Art Director designing: ${regionLabel} / ${genderLabel} / ${params.style} / ${params.scene} / ${params.shot}...`
  );

  const expandedPrompt = await expandPrompt(params, signal);
  signal?.throwIfAborted();
  log(`LLM: "${expandedPrompt.slice(0, 100)}..."`);
  const imagePrompt = `${HEADROOM_RULE}\n\n${expandedPrompt}`;

  log(`Calling gpt-image-2...`);
  const result = await openai.images.generate({
    model: "gpt-image-2",
    prompt: imagePrompt,
    n: 1,
    size: "832x832",
    quality: "medium",
  }, { signal });

  signal?.throwIfAborted();

  const b64 = result.data?.[0]?.b64_json;
  if (!b64) throw new Error("No image data returned from API");

  const ts = Date.now();
  const idx = params.batchIndex ?? 0;
  const filename = `${params.regionId}_${params.gender}_${idx}_${ts}.png`;

  const iconsDir = path.join(process.cwd(), "public", "icons");
  await mkdir(iconsDir, { recursive: true });
  signal?.throwIfAborted();

  const buffer = Buffer.from(b64, "base64");
  const filePath = path.join(iconsDir, filename);
  await writeFile(filePath, buffer);
  try {
    await saveImageParams(path.join("icons", filename), params, imagePrompt);
  } catch (err) {
    log(`Image saved, but generation settings could not be saved: ${err instanceof Error ? err.message : "Unknown error"}`);
  }

  const sizeKB = Math.round(buffer.length / 1024);
  log(`Saved ${filename} (${sizeKB} KB)`);

  return { filePath, filename, sizeKB };
}

// ─── Legacy helper: find country by code (kept for Feishu / country mode) ───

export function findCountryAndRegion(code: string) {
  for (const region of REGIONS) {
    const country = region.countries.find((c) => c.code === code);
    if (country) return { country, regionId: region.id };
  }
  return null;
}
