import { NextRequest } from "next/server";
import { generateSingleIcon, findCountryAndRegion } from "@/lib/generate";
import { uploadImage, sendBatchCard, type CardCountry } from "@/lib/feishu";
import path from "path";

interface GenerateRequest {
  countries: string[];
  gender: "male" | "female";
  optionalPrompt?: string;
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

          const messageId = await sendBatchCard(cardItems, gender, batchIndex, totalBatches);
          send({
            type: "log",
            time: timestamp(),
            msg: `[ PUSH ] ✓ Batch ${batchIndex} card sent (msgId: ${messageId})`,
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

        const { country } = match;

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
          const result = await generateSingleIcon(code, gender, optionalPrompt, (msg) => {
            send({ type: "log", time: timestamp(), msg: `[ GEN  ] ${msg}` });
          });

          success++;
          batch.push({
            code,
            name: country.name,
            nameEn: country.nameEn,
            filename: result.filename,
          });

          if (batch.length >= BATCH_SIZE) {
            await flushBatch();
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : "Unknown error";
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
