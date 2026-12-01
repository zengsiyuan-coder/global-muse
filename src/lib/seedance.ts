import { writeFile, mkdir } from "fs/promises";
import path from "path";

const ARK_BASE = "https://ark.cn-beijing.volces.com/api/v3";

const VIDEO_BASE_PROMPT =
  "Chest-up bust shot, the person stays centered in frame throughout the entire video. " +
  "Minimal camera movement — no zooms, no pans, no tracking shots, no dramatic angles. " +
  "Soft natural ambient lighting, solid color studio backdrop. " +
  "The motion must be subtle, natural, and human — gentle micro-movements only. " +
  "No sudden gestures, no exaggerated expressions, no full-body movement.";

export interface VideoOptions {
  ratio: string;
  duration: number;
}

export function buildVideoPrompt(userPrompt?: string): string {
  if (!userPrompt?.trim()) {
    return (
      VIDEO_BASE_PROMPT +
      " The person blinks softly, breathes naturally, and gazes calmly into the camera with a gentle expression."
    );
  }
  return VIDEO_BASE_PROMPT + " " + userPrompt.trim();
}

export async function submitVideoTask(
  imageBase64: string,
  prompt: string,
  options: VideoOptions
): Promise<string> {
  const apiKey = process.env.ARK_API_KEY;
  if (!apiKey) throw new Error("ARK_API_KEY environment variable is not set");

  const res = await fetch(`${ARK_BASE}/contents/generations/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "doubao-seedance-2-0-260128",
      content: [
        { type: "text", text: prompt },
        {
          type: "image_url",
          image_url: { url: imageBase64 },
          role: "first_frame",
        },
      ],
      ratio: options.ratio,
      duration: options.duration,
      resolution: "720p",
      watermark: false,
      generate_audio: false,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Seedance API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  const taskId = data.id;
  if (!taskId) throw new Error("No task ID returned from Seedance API");
  return taskId;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function pollVideoTask(
  taskId: string,
  onLog?: (msg: string) => void
): Promise<string> {
  const apiKey = process.env.ARK_API_KEY;
  if (!apiKey) throw new Error("ARK_API_KEY environment variable is not set");

  const log = onLog ?? (() => {});
  const start = Date.now();
  const MAX_WAIT = 5 * 60 * 1000;

  while (true) {
    await sleep(5000);
    const elapsed = Math.round((Date.now() - start) / 1000);

    if (Date.now() - start > MAX_WAIT) {
      throw new Error(`Video generation timed out after ${elapsed}s`);
    }

    const res = await fetch(
      `${ARK_BASE}/contents/generations/tasks/${taskId}`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Seedance poll error ${res.status}: ${text}`);
    }

    const data = await res.json();
    const status = data.status;

    if (status === "succeeded") {
      const videoUrl = data.content?.video_url;
      if (!videoUrl) throw new Error("Task succeeded but no video_url found");
      log(`Video ready (${elapsed}s)`);
      return videoUrl;
    }

    if (status === "failed") {
      const errMsg = data.error?.message || "Unknown Seedance error";
      throw new Error(`Video generation failed: ${errMsg}`);
    }

    log(`Generating video... ${status} (${elapsed}s elapsed)`);
  }
}

export async function downloadAndSaveVideo(
  remoteUrl: string,
  filename: string
): Promise<string> {
  const videosDir = path.join(process.cwd(), "public", "videos");
  await mkdir(videosDir, { recursive: true });

  const res = await fetch(remoteUrl);
  if (!res.ok) throw new Error(`Failed to download video: ${res.status}`);

  const buffer = Buffer.from(await res.arrayBuffer());
  const filePath = path.join(videosDir, filename);
  await writeFile(filePath, buffer);

  return `/videos/${filename}`;
}
