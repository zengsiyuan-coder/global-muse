import { listImages } from "@/lib/images";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await listImages(), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Unable to load image library", err);
    return Response.json({ error: "图片库加载失败，请稍后重试。" }, { status: 500 });
  }
}
