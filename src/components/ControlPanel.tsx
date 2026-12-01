"use client";

import { useState, useRef, useCallback, useImperativeHandle, type Ref } from "react";
import { REGIONS } from "@/data/countries";
import { STYLES } from "@/data/styles";
import { SCENES } from "@/data/scenes";
import { SHOTS } from "@/data/shots";
import StyleCard from "@/components/StyleCard";
import SliderControl from "@/components/SliderControl";

type Gender = "male" | "female";
type Mode = "image" | "video";

export type ImageLaunchData = {
  mode: "image";
  regions: string[];
  gender: Gender;
  style: string;
  scene: string;
  shot: string;
  creativity: number;
  intensity: number;
  count: number;
  optionalPrompt: string;
};

export type VideoLaunchData = {
  mode: "video";
  imageBase64: string;
  ratio: string;
  duration: number;
  optionalPrompt: string;
};

export type LaunchData = ImageLaunchData | VideoLaunchData;

export type ControlPanelHandle = { getImageSettings: () => ImageLaunchData };

// ─── Shared sub-components ───

function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  renderLabel,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  renderLabel?: (v: T) => string;
}) {
  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
        {label}
      </label>
      <div className="flex w-full rounded-md border border-stone-200 bg-stone-50 p-0.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`min-w-0 flex-1 px-2 py-1.5 text-sm font-medium rounded transition-all ${
              value === opt
                ? "bg-white text-stone-900 shadow-sm border border-stone-300"
                : "text-stone-500 border border-transparent hover:text-stone-700"
            }`}
          >
            {renderLabel ? renderLabel(opt) : opt.charAt(0).toUpperCase() + opt.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}

function PromptInput({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  placeholder?: string;
}) {
  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
        {label ?? "附加指令 (Optional Prompt)"}
      </label>
      <textarea
        maxLength={2000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "e.g. wearing a red scarf, looking confident..."}
        rows={2}
        className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-400 resize-none"
      />
    </div>
  );
}

function ImageUpload({
  preview,
  onSelect,
}: {
  preview: string | null;
  onSelect: (base64: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onSelect(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
        First Frame Image
      </label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
      />
      {preview ? (
        <div className="relative group">
          <img
            src={preview}
            alt="First frame preview"
            className="w-full rounded-lg border border-stone-200 object-cover aspect-square"
          />
          <button
            type="button"
            onClick={() => {
              onSelect(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 py-10 text-stone-400 hover:border-stone-400 hover:text-stone-500 transition-colors"
        >
          <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path d="M12 16V4m0 0l-4 4m4-4 4 4" />
            <path d="M2 17l.621 2.485A2 2 0 004.561 21h14.878a2 2 0 001.94-1.515L22 17" />
          </svg>
          <span className="text-xs font-medium">Click to upload or drag & drop</span>
        </button>
      )}
    </div>
  );
}

// ─── Region Multi-Select ───

function RegionSelector({
  selected,
  onToggle,
}: {
  selected: Set<string>;
  onToggle: (regionId: string) => void;
}) {
  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
        Regions
      </label>
      <div className="grid grid-cols-2 gap-2">
        {REGIONS.map((region) => {
          const isSelected = selected.has(region.id);
          return (
            <button
              key={region.id}
              type="button"
              onClick={() => onToggle(region.id)}
              className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-all text-left ${
                isSelected
                  ? "bg-stone-900 text-white shadow-md"
                  : "bg-white border border-stone-200 text-stone-600 hover:border-stone-400"
              }`}
            >
              <div className="text-xs font-semibold">{region.label}</div>
              <div
                className={`text-[10px] mt-0.5 ${isSelected ? "text-stone-400" : "text-stone-400"}`}
              >
                {region.countries.length} countries
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Count Selector ───

const COUNT_OPTIONS = [1, 2, 3, 4, 5] as const;

function CountSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
        Faces per Region
      </label>
      <div className="inline-flex rounded-md border border-stone-200 bg-stone-50 p-0.5">
        {COUNT_OPTIONS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`px-4 py-1.5 text-sm font-medium rounded transition-all ${
              value === n
                ? "bg-white text-stone-900 shadow-sm border border-stone-300"
                : "text-stone-500 border border-transparent hover:text-stone-700"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Video constants ───

const RATIO_OPTIONS = ["1:1", "16:9", "9:16", "3:4", "4:3"] as const;
const DURATION_OPTIONS = [5, 10, 15] as const;

// ─── Main Component ───

export default function ControlPanel({
  onLaunch,
  isGenerating,
  onCancel,
  ref,
}: {
  onLaunch: (data: LaunchData) => void;
  isGenerating: boolean;
  onCancel?: () => void;
  ref?: Ref<ControlPanelHandle>;
}) {
  const [mode, setMode] = useState<Mode>("image");

  // Image mode state
  const [gender, setGender] = useState<Gender>("female");
  const [style, setStyle] = useState("natural");
  const [scene, setScene] = useState("studio");
  const [shot, setShot] = useState("headshot");
  const [selectedRegions, setSelectedRegions] = useState<Set<string>>(new Set());
  const [count, setCount] = useState(3);
  const [creativity, setCreativity] = useState(50);
  const [intensity, setIntensity] = useState(50);
  const [prompt, setPrompt] = useState("");

  useImperativeHandle(ref, () => ({
    getImageSettings: () => ({
      mode: "image", regions: [...selectedRegions], gender, style, scene, shot,
      creativity, intensity, count, optionalPrompt: prompt,
    }),
  }), [selectedRegions, gender, style, scene, shot, creativity, intensity, count, prompt]);

  // Video mode state
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [ratio, setRatio] = useState<string>("1:1");
  const [duration, setDuration] = useState<number>(5);
  const [videoPrompt, setVideoPrompt] = useState("");

  const handleToggleRegion = useCallback((regionId: string) => {
    setSelectedRegions((prev) => {
      const next = new Set(prev);
      if (next.has(regionId)) {
        next.delete(regionId);
      } else {
        next.add(regionId);
      }
      return next;
    });
  }, []);

  const handleLaunch = () => {
    if (mode === "video") {
      if (!imageBase64) return;
      onLaunch({
        mode: "video",
        imageBase64,
        ratio,
        duration,
        optionalPrompt: videoPrompt,
      });
    } else {
      if (selectedRegions.size === 0) return;
      onLaunch({
        mode: "image",
        regions: [...selectedRegions],
        gender,
        style,
        scene,
        shot,
        creativity,
        intensity,
        count,
        optionalPrompt: prompt,
      });
    }
  };

  const canLaunch =
    mode === "image"
      ? selectedRegions.size > 0 && !isGenerating
      : !!imageBase64 && !isGenerating;

  const totalImages = selectedRegions.size * count;

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-6">
        <h2 className="mb-6 text-lg font-semibold tracking-tight text-stone-900">
          Control Panel
        </h2>

        <ToggleGroup
          label="Mode"
          options={["image", "video"] as const}
          value={mode}
          onChange={setMode}
          renderLabel={(v) => (v === "image" ? "Image" : "Video")}
        />

        {mode === "image" ? (
          <>
            <ToggleGroup
              label="Gender"
              options={["male", "female"] as const}
              value={gender}
              onChange={setGender}
              renderLabel={(v) => (v === "male" ? "Male" : "Female")}
            />

            {/* Style Cards */}
            <div className="mb-6">
              <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
                Style
              </label>
              <div className="grid grid-cols-5 gap-2">
                {STYLES.map((s) => (
                  <StyleCard
                    key={s.id}
                    style={s}
                    selected={style === s.id}
                    onSelect={() => setStyle(s.id)}
                  />
                ))}
              </div>
            </div>

            {/* Shot */}
            <ToggleGroup
              label="Shot"
              options={SHOTS.map((s) => s.id) as unknown as readonly string[]}
              value={shot}
              onChange={setShot}
              renderLabel={(v) => {
                const found = SHOTS.find((s) => s.id === v);
                return found ? `${found.label}` : v;
              }}
            />

            {/* Scene */}
            <ToggleGroup
              label="Scene"
              options={SCENES.map((s) => s.id) as unknown as readonly string[]}
              value={scene}
              onChange={setScene}
              renderLabel={(v) => {
                const found = SCENES.find((s) => s.id === v);
                return found ? `${found.label}` : v;
              }}
            />

            {/* Region Multi-Select */}
            <RegionSelector
              selected={selectedRegions}
              onToggle={handleToggleRegion}
            />

            {/* Faces per Region */}
            <CountSelector value={count} onChange={setCount} />

            {/* Sliders */}
            <SliderControl
              label="Creative Freedom"
              labelLeft="严谨 Strict"
              labelRight="自由 Free"
              value={creativity}
              onChange={setCreativity}
            />

            <SliderControl
              label="Style Intensity"
              labelLeft="轻柔 Subtle"
              labelRight="浓烈 Intense"
              value={intensity}
              onChange={setIntensity}
            />

            {/* Optional Prompt */}
            <PromptInput value={prompt} onChange={setPrompt} />
          </>
        ) : (
          <>
            <ImageUpload preview={imageBase64} onSelect={setImageBase64} />

            <ToggleGroup
              label="Aspect Ratio"
              options={RATIO_OPTIONS}
              value={ratio as (typeof RATIO_OPTIONS)[number]}
              onChange={setRatio}
            />

            <div className="mb-6">
              <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
                Duration
              </label>
              <div className="inline-flex rounded-md border border-stone-200 bg-stone-50 p-0.5">
                {DURATION_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuration(d)}
                    className={`px-5 py-1.5 text-sm font-medium rounded transition-all ${
                      duration === d
                        ? "bg-white text-stone-900 shadow-sm border border-stone-300"
                        : "text-stone-500 border border-transparent hover:text-stone-700"
                    }`}
                  >
                    {d}s
                  </button>
                ))}
              </div>
            </div>

            <PromptInput
              value={videoPrompt}
              onChange={setVideoPrompt}
              label="Motion Prompt (Optional)"
              placeholder="e.g. 微微转头，自然地微笑，头发随风轻飘"
            />
          </>
        )}
      </div>

      <div className="sticky bottom-0 border-t border-stone-100 bg-white p-4">
        {mode === "image" && selectedRegions.size > 0 && (
          <p className="mb-2 text-center text-xs text-stone-400">
            {selectedRegions.size} region(s) × {count} face(s) ={" "}
            <span className="font-semibold text-stone-600">{totalImages} images</span>
          </p>
        )}
        <button
          type="button"
          onClick={onCancel ?? handleLaunch}
          disabled={!onCancel && !canLaunch}
          className="w-full rounded-md bg-[#1A1A1A] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {onCancel ? "取消生成" : isGenerating
            ? "Generating..."
            : mode === "image"
              ? `Generate ${totalImages > 0 ? totalImages + " Images" : ""}`
              : "Generate Video"}
        </button>
        {onCancel && <p className="mt-2 text-xs text-stone-500">停止后续图片；已提交服务商的任务仍可能计费。</p>}
      </div>
    </div>
  );
}
