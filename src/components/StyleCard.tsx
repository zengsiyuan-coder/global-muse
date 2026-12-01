"use client";

import type { StyleOption } from "@/data/styles";

export default function StyleCard({
  style,
  selected,
  onSelect,
}: {
  style: StyleOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex min-w-0 flex-col items-center gap-1.5 rounded-lg p-1.5 transition-all ${
        selected
          ? "bg-stone-900 text-white shadow-md ring-2 ring-stone-900 ring-offset-2"
          : "bg-white text-stone-600 border border-stone-200 hover:border-stone-400 hover:shadow-sm"
      }`}
    >
      <div
        className="h-14 w-full rounded-md transition-transform group-hover:scale-[1.03]"
        style={{ backgroundColor: style.color }}
      />
      <span className="text-[10px] font-semibold">
        {style.label}
      </span>
      <span
        className={`whitespace-nowrap text-[10px] ${selected ? "text-stone-300" : "text-stone-400"}`}
      >
        {style.labelZh}
      </span>
    </button>
  );
}
