"use client";

import { useRef, useState } from "react";
import type { GenerateParams } from "@/lib/generate";
import { STYLES } from "@/data/styles";
import { SCENES } from "@/data/scenes";
import { SHOTS } from "@/data/shots";

export interface MediaItem {
  type: "image" | "video";
  url: string;
  country?: string;
  filename?: string;
  createdAt?: number;
  params?: GenerateParams;
}

function settingsLabel(params?: GenerateParams) {
  if (!params) return "旧图 · 未保存生成参数";
  return [STYLES.find(s => s.id === params.style)?.labelZh,
    SCENES.find(s => s.id === params.scene)?.labelZh,
    SHOTS.find(s => s.id === params.shot)?.labelZh].filter(Boolean).join(" · ");
}

export default function MediaGallery({ items, isLoading, isGenerating, redoingUrl, onRedo, onRefresh, onCancel }: {
  items: MediaItem[];
  isLoading: boolean;
  isGenerating: boolean;
  redoingUrl: string | null;
  onRedo: (item: MediaItem) => void;
  onRefresh: () => void;
  onCancel?: () => void;
}) {
  const [visibleCount, setVisibleCount] = useState(24);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <section aria-labelledby="library-title">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 id="library-title" className="text-2xl font-semibold tracking-tight">图片库</h1>
            <span className="text-sm text-stone-500">{items.length} 个作品</span>
          </div>
          <p className="mt-1 text-sm text-stone-500">保存在这台电脑，刷新后仍可查看。Redo 会生成新图，保留原图。</p>
        </div>
        <button type="button" onClick={onRefresh} disabled={isLoading || isGenerating}
          className="shrink-0 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100 disabled:opacity-40">
          {isLoading ? "读取中…" : "刷新图片库"}
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center text-sm text-stone-500">
          {isLoading ? "正在读取本地图片…" : "还没有图片。在左侧选择参数，生成第一张照片。"}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-3 2xl:grid-cols-4">
          {items.slice(0, visibleCount).map(item => (
            <article key={item.url} className="overflow-hidden rounded-lg border border-stone-200 bg-white">
              {item.type === "image" ? (
                <button type="button" aria-label={`放大查看 ${item.filename ?? item.country ?? "图片"}`}
                  onClick={() => { setPreview(item); dialogRef.current?.showModal(); }}
                  className="block w-full cursor-zoom-in bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-stone-900">
                  <img src={item.url} alt={item.country ?? item.filename ?? "生成的照片"}
                    loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
                </button>
              ) : (
                <video src={item.url} controls muted loop playsInline className="aspect-square w-full object-cover" />
              )}
              <div className="p-3">
                <p title={item.filename} className="truncate text-sm font-medium text-stone-800">{item.country ?? item.filename ?? "视频"}</p>
                <p className="mt-1 truncate text-xs text-stone-500">{item.type === "image" ? settingsLabel(item.params) : "视频"}</p>
                <div className="mt-3 flex items-center gap-2">
                  <a href={`${item.url}?download=1`} download={item.filename ?? true}
                    className="rounded-md border border-stone-200 px-3 py-1.5 text-xs hover:bg-stone-50">下载</a>
                  {item.type === "image" && (
                    <button type="button" onClick={() => redoingUrl === item.url && onCancel ? onCancel() : onRedo(item)} disabled={isGenerating && !(redoingUrl === item.url && onCancel)}
                      title={redoingUrl === item.url && onCancel ? "取消这次重新生成；已提交的任务仍可能计费" : item.params ? "沿用原参数生成一张新照片，不替换原图" : "使用左侧当前参数生成一张新照片，请只选择一个地区"}
                      className="flex-1 rounded-md bg-stone-900 px-2 py-1.5 text-xs font-medium text-white hover:bg-stone-700 disabled:opacity-40">
                      {redoingUrl === item.url ? onCancel ? "取消 Redo" : "生成中…" : item.params ? "Redo · 沿用原参数" : "Redo · 使用当前设置"}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {visibleCount < items.length && (
        <button type="button" onClick={() => setVisibleCount(n => n + 24)}
          className="mt-5 w-full rounded-md border border-stone-300 bg-white py-3 text-sm hover:bg-stone-100">
          加载更多（还有 {items.length - visibleCount} 个）
        </button>
      )}

      <dialog ref={dialogRef} aria-labelledby="preview-title" onClose={() => setPreview(null)}
        onClick={event => { if (event.target === event.currentTarget) dialogRef.current?.close(); }}
        className="fixed inset-0 m-auto max-h-[92vh] w-[min(900px,94vw)] overflow-y-auto rounded-xl bg-white p-0 text-stone-900 shadow-xl backdrop:bg-black/65">
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 px-5 py-3">
          <h2 id="preview-title" className="min-w-0 truncate text-sm font-medium">{preview?.filename ?? "图片预览"}</h2>
          <button type="button" onClick={() => dialogRef.current?.close()}
            className="shrink-0 rounded-md border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100">关闭预览</button>
        </div>
        {preview && <img src={preview.url} alt={preview.country ?? preview.filename ?? "照片预览"} className="max-h-[70vh] w-full bg-stone-100 object-contain" />}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-stone-600">{settingsLabel(preview?.params)}</p>
            {preview?.params?.optionalPrompt && <p className="mt-1 break-words text-sm text-stone-500">附加指令：{preview.params.optionalPrompt}</p>}
          </div>
          {preview && <a href={`${preview.url}?download=1`} download={preview.filename ?? true}
            className="rounded-md bg-stone-900 px-4 py-2 text-sm text-white hover:bg-stone-700">下载原图</a>}
        </div>
      </dialog>
    </section>
  );
}
