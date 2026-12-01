"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import ControlPanel, { type LaunchData, type ControlPanelHandle } from "@/components/ControlPanel";
import LogConsole, { type LogEntry } from "@/components/LogConsole";
import MediaGallery, { type MediaItem } from "@/components/MediaGallery";

export default function Home() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [generationMode, setGenerationMode] = useState<LaunchData["mode"] | null>(null);
  const isGenerating = generationMode !== null;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [redoingUrl, setRedoingUrl] = useState<string | null>(null);
  const panelRef = useRef<ControlPanelHandle>(null);
  const generationRef = useRef<AbortController | null>(null);

  const addMedia = useCallback((items: MediaItem[]) => {
    setMediaItems(previous => Array.from(new Map([...previous, ...items].map(item => [item.url, item])).values())
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)));
  }, []);

  const loadLibrary = useCallback(() => fetch("/api/images", { cache: "no-store" })
    .then(response => {
      if (!response.ok) throw new Error("图片库加载失败，请点击“刷新图片库”重试。");
      return response.json();
    })
    .then(addMedia)
    .catch(err => setError(err instanceof Error ? err.message : "图片库加载失败。"))
    .finally(() => setIsLoading(false)), [addMedia]);

  useEffect(() => {
    void loadLibrary();
    return () => generationRef.current?.abort();
  }, [loadLibrary]);

  const handleLaunch = useCallback(async (data: LaunchData) => {
    if (generationRef.current) return;
    const controller = new AbortController();
    generationRef.current = controller;
    setGenerationMode(data.mode);
    setError("");
    setLogs([]);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `生成失败（${response.status}），请稍后重试。`);
      }

      const receive = (line: string) => {
        if (controller.signal.aborted || !line.trim()) return;
        const entry = JSON.parse(line);
        if (entry.type === "media") {
          addMedia([{
            type: entry.mediaType, url: entry.url, country: entry.region ?? entry.country,
            filename: entry.filename, createdAt: entry.createdAt ?? Date.now(), params: entry.params,
          }]);
        }
        if (entry.type === "error") setError(entry.msg);
        setLogs(previous => [...previous, entry as LogEntry]);
      };
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) receive(line);
      }
      receive(buffer + decoder.decode());
    } catch (err) {
      if (controller.signal.aborted) {
        setLogs(previous => [...previous, {
          type: "cancelled", time: new Date().toLocaleTimeString("en-GB", { hour12: false }),
          msg: "已取消生成：停止后续图片并中止当前请求。已提交服务商的任务仍可能产生费用。",
        }]);
        void loadLibrary();
        return;
      }
      const message = err instanceof Error ? err.message : "网络连接失败，请稍后重试。";
      setError(message);
      setLogs(previous => [...previous, {
        type: "error", time: new Date().toLocaleTimeString("en-GB", { hour12: false }), msg: message,
      }]);
    } finally {
      generationRef.current = null;
      setGenerationMode(null);
      setRedoingUrl(null);
    }
  }, [addMedia, loadLibrary]);

  const handleCancel = () => generationRef.current?.abort();
  const onCancel = generationMode === "image" ? handleCancel : undefined;

  const handleRedo = (item: MediaItem) => {
    if (isGenerating) return;
    const p = item.params;
    const current = panelRef.current?.getImageSettings();
    if (!p && (!current || current.regions.length !== 1)) {
      setError("这张旧图没有保存参数。请先在左侧选择一个地区，再点击 Redo；其他参数会使用左侧当前设置。");
      return;
    }
    const data: LaunchData = p ? {
      mode: "image", regions: [p.regionId], gender: p.gender, style: p.style, scene: p.scene,
      shot: p.shot, creativity: p.creativity, intensity: p.intensity,
      optionalPrompt: p.optionalPrompt ?? "", count: 1,
    } : { ...current!, count: 1 };
    setRedoingUrl(item.url);
    void handleLaunch(data);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] md:flex-row">
      <aside className="w-full border-b border-stone-200 bg-white md:sticky md:top-0 md:h-screen md:w-[320px] md:shrink-0 md:border-b-0 md:border-r lg:w-[360px]">
        <ControlPanel ref={panelRef} onLaunch={handleLaunch} isGenerating={isGenerating} onCancel={onCancel} />
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-5 p-4 md:h-screen md:overflow-y-auto md:p-6">
        {error && <p role="alert" className="sticky top-0 z-10 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        <details open={isGenerating || logs.some(log => log.type === "error" || log.type === "cancelled")} className="rounded-lg border border-stone-200 bg-white">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-stone-600">
            生成日志<span aria-live="polite" className="ml-3 font-normal text-stone-500">{isGenerating ? "正在生成…" : logs.some(log => log.type === "cancelled") ? "已取消" : logs.some(log => log.type === "done") ? "生成结束" : ""}</span>
          </summary>
          <div className="h-64 px-3 pb-3"><LogConsole logs={logs} isGenerating={isGenerating} /></div>
        </details>
        <MediaGallery items={mediaItems} isLoading={isLoading} isGenerating={isGenerating}
          redoingUrl={redoingUrl} onRedo={handleRedo}
          onCancel={onCancel}
          onRefresh={() => { setIsLoading(true); setError(""); void loadLibrary(); }} />
      </main>
    </div>
  );
}
