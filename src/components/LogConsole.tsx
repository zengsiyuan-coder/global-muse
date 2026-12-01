"use client";

import { useEffect, useRef } from "react";

export interface LogEntry {
  type: "log" | "error" | "progress" | "done" | "cancelled";
  time?: string;
  msg?: string;
  current?: number;
  total?: number;
  country?: string;
  success?: number;
  failed?: number;
}

export default function LogConsole({ logs, isGenerating: isRunning }: { logs: LogEntry[]; isGenerating: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const lastProgress = [...logs].reverse().find((l) => l.type === "progress");

  return (
    <div className="flex h-full flex-col rounded-lg bg-[#F0EEEB] p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400">
          System Log
        </h2>
        <div className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isRunning ? "bg-emerald-500 animate-pulse" : "bg-stone-300"
            }`}
          />
          <span className="text-xs text-stone-400">
            {isRunning
              ? `running${lastProgress ? ` (${lastProgress.current}/${lastProgress.total})` : ""}`
              : logs.some((l) => l.type === "cancelled") ? "cancelled" : logs.some((l) => l.type === "done")
                ? "complete"
                : "standby"}
          </span>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="space-y-0.5">
          {logs.length === 0 ? (
            <>
              <p className="font-mono text-xs leading-relaxed text-[#2A2A2A]">
                <span className="text-stone-400">--:--:--</span>
                {"  "}[ IDLE ] Waiting for launch command
              </p>
              <p className="font-mono text-xs leading-relaxed text-[#2A2A2A]">
                <span className="text-stone-400">--:--:--</span>
                {"  "}[ INFO ] Select countries and press &quot;Launch&quot; to
                begin
              </p>
            </>
          ) : (
            logs
              .filter((l) => l.msg)
              .map((log, i) => (
                <p
                  key={i}
                  className={`font-mono text-xs leading-relaxed ${
                    log.type === "error"
                      ? "text-red-700"
                      : log.type === "done"
                        ? "text-emerald-800 font-semibold"
                        : "text-[#2A2A2A]"
                  }`}
                >
                  <span className="text-stone-400">{log.time}</span>
                  {"  "}
                  {log.msg}
                </p>
              ))
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-stone-300/40 pt-3">
        <p className="font-mono text-xs text-stone-400">
          <span className={isRunning ? "animate-pulse" : ""}>▊</span>{" "}
          {isRunning ? "generating..." : "ready"}
        </p>
      </div>
    </div>
  );
}
