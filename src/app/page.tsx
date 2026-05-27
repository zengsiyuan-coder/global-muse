"use client";

import { useState, useCallback } from "react";
import ControlPanel from "@/components/ControlPanel";
import LogConsole, { type LogEntry } from "@/components/LogConsole";

export default function Home() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleLaunch = useCallback(
    async (data: {
      countries: string[];
      gender: "male" | "female";
      optionalPrompt: string;
    }) => {
      setIsGenerating(true);
      setLogs([]);

      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            countries: data.countries,
            gender: data.gender,
            optionalPrompt: data.optionalPrompt || undefined,
          }),
        });

        if (!response.ok || !response.body) {
          setLogs([
            {
              type: "error",
              time: new Date().toLocaleTimeString("en-GB", { hour12: false }),
              msg: `[ ERR  ] Server responded with status ${response.status}`,
            },
          ]);
          setIsGenerating(false);
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const entry = JSON.parse(line) as LogEntry;
              setLogs((prev) => [...prev, entry]);
            } catch {
              // skip malformed lines
            }
          }
        }

        if (buffer.trim()) {
          try {
            const entry = JSON.parse(buffer) as LogEntry;
            setLogs((prev) => [...prev, entry]);
          } catch {
            // skip
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Network error";
        setLogs((prev) => [
          ...prev,
          {
            type: "error",
            time: new Date().toLocaleTimeString("en-GB", { hour12: false }),
            msg: `[ ERR  ] ${message}`,
          },
        ]);
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] md:flex-row">
      <aside className="w-full border-b border-stone-200 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] md:w-1/3 md:border-b-0 md:border-r md:h-screen md:sticky md:top-0">
        <ControlPanel onLaunch={handleLaunch} isGenerating={isGenerating} />
      </aside>

      <main className="flex-1 p-4 md:p-6 md:h-screen md:overflow-y-auto">
        <LogConsole logs={logs} />
      </main>
    </div>
  );
}
