import { AlarmClock, ArrowRight, ChevronsDown, Clock, LayoutGrid, LayoutList, MoreHorizontal, RotateCcw, Store, Trophy, Wifi } from "lucide-react";

const queue = [
  { id: "1", name: "Marcus Rivera", pos: 1, shiftEnd: "6:00 PM" },
  { id: "2", name: "Jenna Park", pos: 2, shiftEnd: "7:30 PM" },
  { id: "3", name: "Devon Cole", pos: 3 },
  { id: "4", name: "Ashley Torres", pos: 4, shiftEnd: "5:00 PM" },
];

const withCustomer = [
  { id: "a", name: "Blake Nguyen", elapsed: "04:32" },
  { id: "b", name: "Taylor Kim", elapsed: "11:07", long: true },
];

const leaderboard = [
  { name: "Taylor Kim", count: 8 },
  { name: "Marcus Rivera", count: 6 },
  { name: "Jenna Park", count: 5 },
  { name: "Devon Cole", count: 3 },
  { name: "Ashley Torres", count: 2 },
];

const stores = ["Malabar", "Sebastian", "Satellite Beach", "North Wickham"];

export default function DarkPro() {
  return (
    <div className="min-h-screen bg-[#0d0f14] text-white font-sans flex flex-col">
      {/* Header */}
      <header className="border-b border-white/8 bg-[#0d0f14]/95 backdrop-blur-md sticky top-0 z-20 px-6 py-3 flex items-center gap-4">
        <div className="flex items-center gap-3 flex-1">
          <div className="bg-gradient-to-br from-violet-500 to-indigo-600 p-2 rounded-lg shadow-lg shadow-violet-500/20">
            <LayoutList className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">Rotation Tracker</h1>
            <p className="text-[11px] text-white/40">Space Coast Stores</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <Wifi className="w-3.5 h-3.5" />
          Live
        </div>
      </header>

      {/* Store tabs */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-white/8 bg-[#0f1117]">
        <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
          <LayoutGrid className="w-3 h-3" />
          All Stores
        </button>
        {stores.map((s, i) => (
          <button key={s} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white/50 hover:text-white hover:bg-white/6 transition-all border border-transparent">
            <Store className="w-3 h-3" />
            {s}
            {i === 0 && <span className="bg-white/10 text-white/70 text-[10px] font-mono px-1.5 py-0.5 rounded-full">3</span>}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 p-6 space-y-5 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-2 gap-5">
          {/* Queue panel */}
          <div className="bg-[#13151d] border border-white/8 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-white/6 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  Rotation Queue
                  <span className="text-[11px] font-mono bg-violet-500/15 text-violet-400 border border-violet-500/20 px-2 py-0.5 rounded-full">
                    {queue.length}
                  </span>
                </h2>
                <p className="text-[11px] text-white/35 mt-0.5">Order of who is up next</p>
              </div>
            </div>
            <div className="p-4 space-y-2.5 max-h-[340px] overflow-y-auto">
              {queue.map((p, i) => (
                <div key={p.id} className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                  i === 0
                    ? "bg-gradient-to-r from-violet-500/10 to-indigo-500/5 border-violet-500/25 shadow-sm"
                    : "bg-white/3 border-white/6 hover:bg-white/5"
                }`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-mono ${
                      i === 0 ? "bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md shadow-violet-500/25" : "bg-white/8 text-white/50"
                    }`}>
                      {p.pos}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm truncate ${i === 0 ? "text-white" : "text-white/75"}`}>{p.name}</span>
                        {i === 0 && (
                          <span className="text-[9px] font-bold tracking-widest uppercase text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full flex-shrink-0">
                            Up Next
                          </span>
                        )}
                      </div>
                      {p.shiftEnd && (
                        <span className="flex items-center gap-1 text-[10px] text-white/35 mt-0.5">
                          <AlarmClock className="w-2.5 h-2.5" />
                          Off {p.shiftEnd}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {i === 0 && (
                      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-violet-500/20 transition-all">
                        With Customer <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    <button className="w-7 h-7 flex items-center justify-center rounded-lg text-white/25 hover:text-white/60 hover:bg-white/8 transition-all">
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add form */}
            <div className="p-4 border-t border-white/6 bg-white/2 space-y-2.5">
              <div className="flex gap-2">
                <input
                  placeholder="Enter name..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-violet-500/50 focus:bg-white/8 transition-all"
                  readOnly
                />
                <button className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold rounded-lg shadow-md shadow-violet-500/15 transition-all">
                  Add
                </button>
              </div>
              <div className="flex items-center gap-2">
                <AlarmClock className="w-3 h-3 text-white/25" />
                <span className="text-[11px] text-white/30">Shift ends at</span>
                <span className="text-[11px] text-white/20 border border-white/10 rounded px-2 py-0.5 bg-white/3">--:--</span>
                <span className="text-[10px] text-white/20 italic">(optional)</span>
              </div>
            </div>
          </div>

          {/* With Customer panel */}
          <div className="bg-[#13151d] border border-white/8 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-white/6 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  With Customer
                  <span className="text-[11px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    {withCustomer.length}
                  </span>
                </h2>
                <p className="text-[11px] text-white/35 mt-0.5">Currently occupied with a customer</p>
              </div>
            </div>
            <div className="p-4 space-y-2.5">
              {withCustomer.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3.5 rounded-xl border bg-white/3 border-white/6 hover:bg-white/5 transition-all group">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex-shrink-0 w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
                    <div className="min-w-0">
                      <span className="font-semibold text-sm text-white/85 block truncate">{p.name}</span>
                      <span className={`flex items-center gap-1 text-[11px] font-mono mt-0.5 ${p.long ? "text-amber-400" : "text-white/35"}`}>
                        <Clock className="w-2.5 h-2.5" />
                        {p.elapsed}
                      </span>
                    </div>
                  </div>
                  <button className="px-3 py-1.5 text-[11px] font-semibold border border-white/12 text-white/50 rounded-lg hover:text-white hover:border-white/25 transition-all">
                    Back in Rotation
                  </button>
                </div>
              ))}
              <div className="mt-4 p-6 rounded-xl border-2 border-dashed border-white/6 flex flex-col items-center gap-2 text-white/20">
                <ArrowRight className="w-6 h-6 rotate-90 opacity-30" />
                <p className="text-xs">Move people here when they take a customer</p>
              </div>
            </div>
          </div>
        </div>

        {/* Leaderboard */}
        <div className="bg-[#13151d] border border-white/8 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-5 py-4 border-b border-white/6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Trophy className="w-4 h-4 text-yellow-400" />
              <h2 className="text-sm font-bold text-white">Today's Leaderboard</h2>
              <span className="text-[11px] font-mono bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded-full">
                {leaderboard.length}
              </span>
            </div>
            <button className="flex items-center gap-1 text-[11px] text-white/30 hover:text-white/60 transition-colors">
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
          <div className="p-4 grid grid-cols-5 gap-2.5">
            {leaderboard.map((e, i) => {
              const medalColors = ["text-yellow-400", "text-slate-400", "text-amber-600"];
              const medalBg = ["bg-yellow-400/8 border-yellow-400/15", "bg-slate-400/8 border-slate-400/15", "bg-amber-600/8 border-amber-600/15"];
              return (
                <div key={e.name} className={`flex flex-col items-center justify-center p-3.5 rounded-xl border gap-1 ${i < 3 ? medalBg[i] : "bg-white/3 border-white/6"}`}>
                  <span className={`text-lg font-black tabular-nums ${i < 3 ? medalColors[i] : "text-white/30"}`}>{e.count}</span>
                  <span className="text-[11px] font-medium text-white/60 text-center leading-tight">{e.name}</span>
                  <span className={`text-[10px] font-bold ${i < 3 ? medalColors[i] : "text-white/25"}`}>#{i + 1}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
