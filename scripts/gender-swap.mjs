import OpenAI, { toFile } from "openai";
import fs from "fs";
import path from "path";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SOURCE_DIR = "/Users/bytedance/Downloads/主端11icon";
const OUTPUT_DIR = path.join(process.cwd(), "public", "icons-male-facepaint");

const FILE_MAP = [
  { file: "飞书文档 - 图片 (9).png", country: "netherlands" },
  { file: "飞书文档 - 图片 (10).png", country: "belgium" },
  { file: "飞书文档 - 图片 (11).png", country: "germany" },
  { file: "飞书文档 - 图片 (12).png", country: "croatia" },
  { file: "飞书文档 - 图片 (13).png", country: "usa" },
  { file: "飞书文档 - 图片 (14).png", country: "spain" },
  { file: "飞书文档 - 图片 (15).png", country: "argentina" },
  { file: "飞书文档 - 图片 (16).png", country: "france" },
  { file: "飞书文档 - 图片 (17).png", country: "england" },
  { file: "飞书文档 - 图片 (18).png", country: "brazil" },
  { file: "飞书文档 - 图片 (19).png", country: "portugal" },
];

const EDIT_PROMPT =
  "Transform this woman into a young man of the same ethnicity. " +
  "Completely remove ALL eye makeup (eyeshadow, eyeliner, mascara, false lashes). " +
  "The eyes must look completely natural and bare with no cosmetics. " +
  "Keep the national flag face paint on the cheek exactly as it is — same position, same size, same flag design. " +
  "Keep the exact same close-up face composition, camera angle, and background. " +
  "The man should have natural masculine features: stronger jawline, thicker eyebrows, short masculine hairstyle, no lipstick or lip gloss. " +
  "Matte natural skin, no makeup whatsoever. Photorealistic quality.";

async function processImage(item, index) {
  const inputPath = path.join(SOURCE_DIR, item.file);
  const outputPath = path.join(OUTPUT_DIR, `${item.country}_male.png`);

  console.log(`[${index + 1}/${FILE_MAP.length}] Processing ${item.country}...`);

  const imageBuffer = fs.readFileSync(inputPath);
  const imageFile = await toFile(imageBuffer, item.file, { type: "image/png" });

  const result = await openai.images.edit({
    model: "gpt-image-2",
    image: imageFile,
    prompt: EDIT_PROMPT,
    size: "1024x1024",
    quality: "medium",
  });

  const b64 = result.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error("No image data returned");
  }

  const buffer = Buffer.from(b64, "base64");
  fs.writeFileSync(outputPath, buffer);
  console.log(`[${index + 1}/${FILE_MAP.length}] ✓ Saved ${item.country}_male.png (${(buffer.length / 1024).toFixed(0)} KB)`);
}

async function main() {
  console.log("=== Gender Swap: Female → Male (11 countries) ===\n");
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  for (let i = 0; i < FILE_MAP.length; i++) {
    try {
      await processImage(FILE_MAP[i], i);
    } catch (err) {
      console.error(`[${i + 1}/${FILE_MAP.length}] ✗ Failed ${FILE_MAP[i].country}: ${err.message}`);
    }
  }

  console.log("\n=== Done! ===");
}

main();
