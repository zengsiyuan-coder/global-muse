import { readFile } from "fs/promises";
import path from "path";
import { resolveImagePath } from "@/lib/images";

export async function GET(request: Request, { params }: { params: Promise<{ file: string[] }> }) {
  try {
    const { file } = await params;
    const filename = file.join("/");
    const resolved = await resolveImagePath(filename);
    if (!resolved) return new Response("Image not found", { status: 404 });
    const bytes = await readFile(resolved);
    const extension = path.extname(filename).toLowerCase();
    const headers: Record<string, string> = {
      "Content-Type": extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    };
    if (new URL(request.url).searchParams.has("download")) {
      headers["Content-Disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(filename))}`;
    }
    return new Response(bytes, { headers });
  } catch (err) {
    if (["ENOENT", "EISDIR"].includes((err as NodeJS.ErrnoException).code ?? "")) {
      return new Response("Image not found", { status: 404 });
    }
    console.error("Unable to read image", err);
    return new Response("Unable to read image", { status: 500 });
  }
}
