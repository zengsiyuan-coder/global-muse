"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { REGIONS } from "@/data/countries";

type Gender = "male" | "female";

function GenderToggle({
  value,
  onChange,
}: {
  value: Gender;
  onChange: (g: Gender) => void;
}) {
  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-2">
        Gender
      </label>
      <div className="inline-flex rounded-md border border-stone-200 bg-stone-50 p-0.5">
        {(["male", "female"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => onChange(g)}
            className={`px-5 py-1.5 text-sm font-medium rounded transition-all ${
              value === g
                ? "bg-white text-stone-900 shadow-sm border border-stone-300"
                : "text-stone-500 border border-transparent hover:text-stone-700"
            }`}
          >
            {g === "male" ? "Male" : "Female"}
          </button>
        ))}
      </div>
    </div>
  );
}

function PromptInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="mb-6">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-300 mb-2">
        附加风格修饰 (Optional Style Settings)
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=""
        rows={3}
        className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-400 resize-none"
      />
    </div>
  );
}

function RegionCheckbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="h-3.5 w-3.5 rounded border-stone-300 text-stone-900 accent-stone-900 cursor-pointer"
    />
  );
}

function CountrySelector({
  selected,
  onToggle,
  onToggleRegion,
}: {
  selected: Set<string>;
  onToggle: (code: string) => void;
  onToggleRegion: (regionId: string) => void;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleCollapse = useCallback((regionId: string) => {
    setCollapsed((prev) => ({ ...prev, [regionId]: !prev[regionId] }));
  }, []);

  return (
    <div className="mb-4">
      <label className="block text-xs font-medium uppercase tracking-widest text-stone-400 mb-3">
        Countries
      </label>
      <div className="space-y-1">
        {REGIONS.map((region) => {
          const codes = region.countries.map((c) => c.code);
          const selectedCount = codes.filter((c) => selected.has(c)).length;
          const allSelected = selectedCount === codes.length;
          const someSelected = selectedCount > 0 && !allSelected;
          const isCollapsed = collapsed[region.id] ?? false;

          return (
            <div key={region.id}>
              <button
                type="button"
                onClick={() => toggleCollapse(region.id)}
                className="flex w-full items-center justify-between py-2 group"
              >
                <span className="flex items-center gap-2">
                  <svg
                    className={`h-3 w-3 text-stone-400 transition-transform ${
                      isCollapsed ? "-rotate-90" : ""
                    }`}
                    viewBox="0 0 12 12"
                    fill="currentColor"
                  >
                    <path d="M2 4l4 4 4-4z" />
                  </svg>
                  <span className="text-sm font-medium text-stone-700">
                    {region.label}
                  </span>
                  <span className="text-xs text-stone-400">
                    {selectedCount}/{codes.length}
                  </span>
                </span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleRegion(region.id);
                  }}
                >
                  <RegionCheckbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={() => onToggleRegion(region.id)}
                  />
                </span>
              </button>

              {!isCollapsed && (
                <div className="grid grid-cols-3 gap-1.5 pb-3 pl-5">
                  {region.countries.map((country) => {
                    const isSelected = selected.has(country.code);
                    return (
                      <button
                        key={country.code}
                        type="button"
                        onClick={() => onToggle(country.code)}
                        className={`rounded-md px-2 py-1.5 text-xs font-medium transition-all truncate ${
                          isSelected
                            ? "bg-[#1A1A1A] text-white"
                            : "bg-white border border-stone-200 text-stone-600 hover:border-stone-300"
                        }`}
                        title={country.name}
                      >
                        {country.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ControlPanel({
  onLaunch,
  isGenerating,
}: {
  onLaunch: (data: {
    countries: string[];
    gender: Gender;
    optionalPrompt: string;
  }) => void;
  isGenerating: boolean;
}) {
  const [gender, setGender] = useState<Gender>("female");
  const [prompt, setPrompt] = useState("");
  const [selectedCountries, setSelectedCountries] = useState<Set<string>>(
    new Set()
  );

  const handleToggleCountry = useCallback((code: string) => {
    setSelectedCountries((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  }, []);

  const handleToggleRegion = useCallback((regionId: string) => {
    const region = REGIONS.find((r) => r.id === regionId);
    if (!region) return;

    setSelectedCountries((prev) => {
      const next = new Set(prev);
      const codes = region.countries.map((c) => c.code);
      const allSelected = codes.every((c) => next.has(c));

      if (allSelected) {
        codes.forEach((c) => next.delete(c));
      } else {
        codes.forEach((c) => next.add(c));
      }
      return next;
    });
  }, []);

  const handleLaunch = () => {
    onLaunch({
      countries: [...selectedCountries],
      gender,
      optionalPrompt: prompt,
    });
  };

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-6">
        <h2 className="mb-6 text-lg font-semibold tracking-tight text-stone-900">
          Control Panel
        </h2>

        <GenderToggle value={gender} onChange={setGender} />
        <PromptInput value={prompt} onChange={setPrompt} />
        <CountrySelector
          selected={selectedCountries}
          onToggle={handleToggleCountry}
          onToggleRegion={handleToggleRegion}
        />
      </div>

      <div className="sticky bottom-0 border-t border-stone-100 bg-white p-4">
        <button
          type="button"
          onClick={handleLaunch}
          disabled={selectedCountries.size === 0 || isGenerating}
          className="w-full rounded-md bg-[#1A1A1A] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isGenerating ? "Generating..." : "Launch Generation"}
        </button>
      </div>
    </div>
  );
}
