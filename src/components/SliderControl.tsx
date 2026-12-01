"use client";

export default function SliderControl({
  label,
  labelLeft,
  labelRight,
  value,
  onChange,
}: {
  label: string;
  labelLeft: string;
  labelRight: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-medium uppercase tracking-widest text-stone-400">
          {label}
        </label>
        <span className="text-xs font-mono tabular-nums text-stone-500">
          {value}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none bg-stone-200 accent-stone-900 cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:h-4
          [&::-webkit-slider-thumb]:w-4
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-stone-900
          [&::-webkit-slider-thumb]:shadow-sm
          [&::-webkit-slider-thumb]:cursor-pointer
          [&::-moz-range-thumb]:h-4
          [&::-moz-range-thumb]:w-4
          [&::-moz-range-thumb]:rounded-full
          [&::-moz-range-thumb]:bg-stone-900
          [&::-moz-range-thumb]:border-0
          [&::-moz-range-thumb]:cursor-pointer"
      />
      <div className="mt-1 flex justify-between">
        <span className="text-[10px] text-stone-400">{labelLeft}</span>
        <span className="text-[10px] text-stone-400">{labelRight}</span>
      </div>
    </div>
  );
}
