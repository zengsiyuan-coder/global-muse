import { NextRequest } from "next/server";
import OpenAI from "openai";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { REGIONS } from "@/data/countries";
import { REGION_FEATURES } from "@/data/regionFeatures";
import { uploadImage, sendBatchCard, type CardCountry } from "@/lib/feishu";

const GLOBAL_BASE_PROMPT =
  "Chest-up bust shot portrait, shot on 35mm film, Kodak Portra 400, soft natural ambient lighting. Matte, unretouched skin texture with natural soft pores. STRICTLY NO HDR, no CGI, no oily or plastic skin reflections, no over-sharpening. Authentic, raw, and effortless editorial photography. CRITICAL: The background MUST be a pure, plain, solid-color minimalist studio backdrop. No outdoor scenes, no architectural elements, no environmental details.";

const ART_DIRECTOR_SYSTEM_PROMPT = `You are an elite editorial art director for a global high-fashion photography campaign shot in a clean minimalist studio.

For each country and gender given, output EXACTLY 1-2 sentences of vivid, photorealistic visual direction in English. Your description MUST cover ALL of the following in a single cohesive passage:

OUTFIT — Design a unique, stylish everyday look that subtly channels the contemporary fashion aesthetics of that specific country. Think effortless everyday chic, premium ready-to-wear, and modern casual elegance. Emphasize high-quality everyday materials (e.g., fine knitwear, relaxed linen, cashmere, tailored denim, soft leather, quality cotton). The clothes should look stylish but entirely wearable in daily life. ABSOLUTELY FORBIDDEN: standard blazers, business suits, plain white T-shirts, traditional/historical ethnic costumes, or national dress. Each country must look distinctly different.

FACE & HAIR — Describe the person's face with ethnically authentic and nuanced features unique to that country (skin tone, bone structure, eye shape, lip fullness). Include subtle realistic skin imperfections (freckles, beauty marks, visible pores). For hairstyle, randomly pick ONE from this diverse pool and do NOT default to wavy/curly: buzz cut, textured crop, slicked-back undercut, clean side part, tousled messy fringe, long straight hair, braids, cornrows, afro, tapered fade, pixie cut, bob with bangs, loose low bun, high ponytail, shaved sides with volume on top. Choose something that feels authentic to this specific country.

POSE & EXPRESSION — Natural, candid, and relaxed poses with subtle variations (e.g., slight head tilt, relaxed asymmetric shoulders, gentle 3/4 turn, looking over shoulder, or casual direct gaze). For expression, randomly select exactly ONE from: genuine candid laughter, warm radiant smile, calm composed neutral gaze, thoughtful far-off look, playful smirk, or serene closed-mouth confidence. Do NOT always choose laughter or smiling — vary it unpredictably. ANTI-AGING WARNING: When describing smiles or laughter, ensure the facial muscles remain soft and natural. DO NOT exaggerate wrinkles, crow's feet, or nasolabial folds. The skin must remain matte, soft, and natural with no oily sheen.

CRITICAL RULES:
- Do NOT describe any background, setting, location, or environment. Only describe the person, their clothes, face, hair, pose, and expression.
- Do NOT mention studio, backdrop, or lighting in your output.
- Output ONLY the visual description. No explanations, no labels, no bullet points.`;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface GenerateRequest {
  countries: string[];
  gender: "male" | "female";
  optionalPrompt?: string;
}

function findCountryAndRegion(code: string) {
  for (const region of REGIONS) {
    const country = region.countries.find((c) => c.code === code);
    if (country) return { country, regionId: region.id };
  }
  return null;
}

async function expandPromptWithLLM(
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

function assemblePrompt(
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

function timestamp(): string {
  return new Date().toLocaleTimeString("en-GB", { hour12: false });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as GenerateRequest;
  const { countries, gender, optionalPrompt } = body;

  const iconsDir = path.join(process.cwd(), "public", "icons");

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };

      send({
        type: "log",
        time: timestamp(),
        msg: `[ INIT ] Starting generation: ${countries.length} countries, gender=${gender}`,
      });

      await mkdir(iconsDir, { recursive: true });

      const BATCH_SIZE = 6;
      const totalBatches = Math.ceil(countries.length / BATCH_SIZE);
      let success = 0;
      let failed = 0;
      let batchIndex = 0;
      const batch: { code: string; name: string; nameEn: string; filename: string }[] = [];

      async function flushBatch() {
        if (batch.length === 0) return;
        batchIndex++;
        send({
          type: "log",
          time: timestamp(),
          msg: `[ PUSH ] Uploading batch ${batchIndex} (${batch.length} icons) to Feishu...`,
        });

        try {
          const cardItems: CardCountry[] = [];
          for (const item of batch) {
            const filePath = path.join(iconsDir, item.filename);
            const imageKey = await uploadImage(filePath);
            cardItems.push({
              code: item.code,
              name: item.name,
              nameEn: item.nameEn,
              imageKey,
            });
            send({
              type: "log",
              time: timestamp(),
              msg: `[ PUSH ] Uploaded ${item.filename} → ${imageKey}`,
            });
          }

          await sendBatchCard(cardItems, gender, batchIndex, totalBatches);
          send({
            type: "log",
            time: timestamp(),
            msg: `[ PUSH ] ✓ Batch ${batchIndex} card sent to Feishu`,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Unknown error";
          send({
            type: "error",
            time: timestamp(),
            msg: `[ PUSH ] Failed to send batch ${batchIndex}: ${message}`,
          });
        }

        batch.length = 0;
      }

      for (let i = 0; i < countries.length; i++) {
        const code = countries[i];
        const match = findCountryAndRegion(code);

        if (!match) {
          send({
            type: "error",
            time: timestamp(),
            msg: `[ ERR  ] Unknown country code: ${code}`,
          });
          failed++;
          continue;
        }

        const { country, regionId } = match;
        const filename = `${code}_${gender}.png`;

        send({
          type: "log",
          time: timestamp(),
          msg: `[ GEN  ] (${i + 1}/${countries.length}) Generating ${gender} icon for ${country.nameEn}...`,
        });
        send({
          type: "progress",
          current: i + 1,
          total: countries.length,
          country: country.name,
        });

        try {
          send({
            type: "log",
            time: timestamp(),
            msg: `[ LLM  ] Art Director designing look for ${country.nameEn}...`,
          });

          const llmDescription = await expandPromptWithLLM(country.nameEn, gender);

          send({
            type: "log",
            time: timestamp(),
            msg: `[ LLM  ] ✓ "${llmDescription.slice(0, 80)}..."`,
          });

          const prompt = assemblePrompt(
            regionId,
            llmDescription,
            country.nameEn,
            optionalPrompt
          );

          const result = await openai.images.generate({
            model: "gpt-image-2",
            prompt,
            n: 1,
            size: "832x832",
            quality: "medium",
          });

          const b64 = result.data?.[0]?.b64_json;
          if (!b64) {
            throw new Error("No image data returned from API");
          }

          const buffer = Buffer.from(b64, "base64");
          const filePath = path.join(iconsDir, filename);
          await writeFile(filePath, buffer);

          send({
            type: "log",
            time: timestamp(),
            msg: `[ SAVE ] Saved ${filename} (${(buffer.length / 1024).toFixed(0)} KB)`,
          });

          success++;
          batch.push({ code, name: country.name, nameEn: country.nameEn, filename });

          if (batch.length >= BATCH_SIZE) {
            await flushBatch();
          }
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Unknown error";
          send({
            type: "error",
            time: timestamp(),
            msg: `[ ERR  ] Failed for ${country.nameEn}: ${message}`,
          });
          failed++;
        }
      }

      await flushBatch();

      send({
        type: "done",
        time: timestamp(),
        msg: `[ DONE ] Generation complete. ${success}/${countries.length} succeeded, ${failed} failed.`,
        success,
        failed,
      });

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    },
  });
}
