import ControlPanel from "@/components/ControlPanel";
import LogConsole from "@/components/LogConsole";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] md:flex-row">
      {/* Left — Control Panel (1/3) */}
      <aside className="w-full border-b border-stone-200 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] md:w-1/3 md:border-b-0 md:border-r md:h-screen md:sticky md:top-0">
        <ControlPanel />
      </aside>

      {/* Right — Log Console (2/3) */}
      <main className="flex-1 p-4 md:p-6 md:h-screen md:overflow-y-auto">
        <LogConsole />
      </main>
    </div>
  );
}
