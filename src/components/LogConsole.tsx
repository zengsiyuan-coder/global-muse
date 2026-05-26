const MOCK_LOGS = [
  { time: "16:32:01", msg: "[ INIT ] System initialized. Awaiting instructions..." },
  { time: "16:32:03", msg: "[ CONF ] Model: GPT-4o · Resolution: 1024×1024" },
  { time: "16:32:04", msg: "[ CONN ] Connected to generation pipeline" },
  { time: "16:32:05", msg: "[ IDLE ] Waiting for launch command" },
  { time: "16:32:06", msg: "─────────────────────────────────────────" },
  { time: "16:32:07", msg: '[ INFO ] Select countries and press "Launch" to begin' },
  { time: "16:32:08", msg: "[ INFO ] Logs will stream here in real time" },
];

export default function LogConsole() {
  return (
    <div className="flex h-full flex-col rounded-lg bg-[#F0EEEB] p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400">
          System Log
        </h2>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-stone-300" />
          <span className="text-xs text-stone-400">standby</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="space-y-1">
          {MOCK_LOGS.map((log, i) => (
            <p key={i} className="font-mono text-xs leading-relaxed text-[#2A2A2A]">
              <span className="text-stone-400">{log.time}</span>
              {"  "}
              {log.msg}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-stone-300/40 pt-3">
        <p className="font-mono text-xs text-stone-400">
          <span className="animate-pulse">▊</span> ready
        </p>
      </div>
    </div>
  );
}
