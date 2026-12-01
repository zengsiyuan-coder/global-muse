import { NextRequest } from "next/server";
import {
  generateSingleImage,
  type GenerateParams,
} from "@/lib/generate";
import {
  buildVideoPrompt,
  submitVideoTask,
  pollVideoTask,
  downloadAndSaveVideo,
} from "@/lib/seedance";
import { REGION_LABELS } from "@/data/regionFeatures";
import { imageUrl, isGenerateParams } from "@/lib/images";

type ImageRequest = {
  mode: "image";
  regions: string[];
  gender: "male" | "female";
  style: string;
  scene: string;
  shot: string;
  creativity: number;
  intensity: number;
  count: number;
  optionalPrompt?: string;
};

type VideoRequest = {
  mode: "video";
  imageBase64: string;
  ratio: string;
  duration: number;
  optionalPrompt?: string;
};

type GenerateRequest = ImageRequest | VideoRequest;

function timestamp(): string {
  return new Date().toLocaleTimeString("en-GB", { hour12: false });
}

export async function POST(request: NextRequest) {
  let body: GenerateRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "请求格式不正确。" }, { status: 400 });
  }
  if (!body || (body.mode !== "image" && body.mode !== "video")) {
    return Response.json({ error: "请选择图片或视频模式。" }, { status: 400 });
  }
  if (body.mode === "image" && (
    !Array.isArray(body.regions) || body.regions.length < 1 || body.regions.length > 5
    || new Set(body.regions).size !== body.regions.length
    || !Number.isInteger(body.count) || body.count < 1 || body.count > 10
    || !body.regions.every(regionId => isGenerateParams({ ...body, regionId }))
  )) {
    return Response.json({ error: "请检查地区、数量和生成参数；附加指令最多 2000 字。" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const cancellation = new AbortController();
  const signal = AbortSignal.any([request.signal, cancellation.signal]);
  const stream = new ReadableStream({
    start(controller) {
      const send = (data: Record<string, unknown>) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };
      const run = async () => {
        try {
          if (body.mode === "video") await handleVideoGeneration(body, send);
          else await handleImageGeneration(body, send, signal);
        } catch (err) {
          if (!signal.aborted) controller.error(err);
          return;
        }
        if (!cancellation.signal.aborted) controller.close();
      };
      void run();
    },
    cancel() { cancellation.abort(); },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    },
  });
}

// ─── Video Generation (unchanged) ───

async function handleVideoGeneration(
  body: VideoRequest,
  send: (data: Record<string, unknown>) => void
) {
  const { imageBase64, ratio, duration, optionalPrompt } = body;

  send({
    type: "log",
    time: timestamp(),
    msg: `[ INIT ] Starting video generation (ratio=${ratio}, duration=${duration}s)`,
  });

  try {
    const prompt = buildVideoPrompt(optionalPrompt);
    send({
      type: "log",
      time: timestamp(),
      msg: `[ VIDEO ] Prompt: "${prompt.slice(0, 100)}..."`,
    });

    send({
      type: "log",
      time: timestamp(),
      msg: "[ VIDEO ] Submitting to Seedance 2.0...",
    });

    const taskId = await submitVideoTask(imageBase64, prompt, {
      ratio,
      duration,
    });
    send({
      type: "log",
      time: timestamp(),
      msg: `[ VIDEO ] Task submitted (taskId: ${taskId})`,
    });

    const remoteUrl = await pollVideoTask(taskId, (msg) => {
      send({ type: "log", time: timestamp(), msg: `[ VIDEO ] ${msg}` });
    });

    send({
      type: "log",
      time: timestamp(),
      msg: "[ VIDEO ] Downloading video...",
    });

    const filename = `video_${Date.now()}.mp4`;
    const localUrl = await downloadAndSaveVideo(remoteUrl, filename);

    send({
      type: "media",
      time: timestamp(),
      mediaType: "video",
      url: localUrl,
      msg: `[ VIDEO ] ✓ Video saved: ${filename}`,
    });

    send({
      type: "done",
      time: timestamp(),
      msg: "[ DONE ] Video generation complete.",
      success: 1,
      failed: 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    send({
      type: "error",
      time: timestamp(),
      msg: `[ ERR  ] Video generation failed: ${message}`,
    });
    send({
      type: "done",
      time: timestamp(),
      msg: "[ DONE ] Video generation complete. 0/1 succeeded, 1 failed.",
      success: 0,
      failed: 1,
    });
  }
}

// ─── Image Generation (new: region-based) ───

async function handleImageGeneration(
  body: ImageRequest,
  send: (data: Record<string, unknown>) => void,
  signal: AbortSignal
) {
  const {
    regions,
    gender,
    style,
    scene,
    shot,
    creativity,
    intensity,
    count,
    optionalPrompt,
  } = body;

  const perRegion = Math.max(1, Math.min(10, count));
  const totalImages = regions.length * perRegion;

  send({
    type: "log",
    time: timestamp(),
    msg: `[ INIT ] Starting generation: ${regions.length} region(s) × ${perRegion} face(s) = ${totalImages} images | style=${style} scene=${scene} shot=${shot}`,
  });
  send({
    type: "log",
    time: timestamp(),
    msg: `[ INIT ] Creative Freedom: ${creativity}/100, Style Intensity: ${intensity}/100`,
  });

  let success = 0;
  let failed = 0;
  let globalIndex = 0;

  for (const regionId of regions) {
    const regionLabel =
      REGION_LABELS[regionId] ?? regionId;

    for (let i = 0; i < perRegion; i++) {
      if (signal.aborted) return;
      globalIndex++;
      const label = `${regionLabel} #${i + 1}`;

      send({
        type: "log",
        time: timestamp(),
        msg: `[ GEN  ] (${globalIndex}/${totalImages}) Generating ${gender} — ${label}...`,
      });
      send({
        type: "progress",
        current: globalIndex,
        total: totalImages,
        country: label,
      });

      const params: GenerateParams = {
        regionId,
        gender,
        style,
        scene,
        shot,
        creativity,
        intensity,
        optionalPrompt,
        batchIndex: i,
      };

      try {
        const result = await generateSingleImage(params, (msg) => {
          send({ type: "log", time: timestamp(), msg: `[ GEN  ] ${msg}` });
        }, signal);

        success++;
        send({
          type: "media",
          time: timestamp(),
          mediaType: "image",
          url: imageUrl(`icons/${result.filename}`),
          filename: `icons/${result.filename}`,
          createdAt: Date.now(),
          params,
          region: regionLabel,
          msg: `[ GEN  ] ✓ ${label} saved (${result.sizeKB} KB)`,
        });
      } catch (err) {
        if (signal.aborted) return;
        const message = err instanceof Error ? err.message : "Unknown error";
        send({
          type: "error",
          time: timestamp(),
          msg: `[ ERR  ] Failed for ${label}: ${message}`,
        });
        failed++;
      }
    }
  }

  send({
    type: "done",
    time: timestamp(),
    msg: `[ DONE ] Generation complete. ${success}/${totalImages} succeeded, ${failed} failed.`,
    success,
    failed,
  });
}
