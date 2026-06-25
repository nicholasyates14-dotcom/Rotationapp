import { AlarmClock, ArrowRight, Clock, LayoutGrid, LayoutList, MoreHorizontal, RotateCcw, Store, Trophy, Users, Wifi } from "lucide-react";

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

export default function SlateClean() {
  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans">
      {/* Top bar */}
      <div className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="bg-sky-500 p-1.5 rounded-md">
              <LayoutList className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight">Rotation Tracker</span>
            <span className="text-slate-500 text-xs">/ Space Coast</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Wifi className="w-3.5 h-3.5" />
            Connected
          </div>
        </div>
      </div>

      {/* Store navigation */}
      <div className="bg-slate-900/50 border-b border-slate-800/50">
        <div className="max-w-6xl mx-auto px-6 flex items-center gap-1 py-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-sky-500 text-white">
            <LayoutGrid className="w-3 h-3" />
            All Stores
          </button>
          {stores.map((s, i) => (
            <button key={s} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all">
              <Store className="w-3 h-3" />
              {s}
              {i === 0 && <span className="bg-slate-700 text-slate-300 text-[10px] font-mono px-1 py-0.5 rounded">3</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-5">

        {/* Summary strip */}
        <div className="grid grid-cols-4 gap-3">
          {stores.map((s, i) => (
            <div key={s} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">{s}</p>
                <p className="text-xl font-black text-white mt-0.5">{[3, 1, 2, 0][i]}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">in queue</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-semibold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-full">
                  {["Active", "Active", "Active", "Empty"][i]}
                </span>
                {i < 3 && <span className="text-[10px] text-slate-500">{[2, 1, 1][i]} w/ cust.</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-5">
          {/* Queue */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-4 rounded-full bg-sky-500" />
                <div>
                  <h2 className="text-sm font-bold text-white">Rotation Queue</h2>
                  <p className="text-[10px] text-slate-500 mt-0">Order of who is up next</p>
                </div>
                <span className="text-[11px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700">
                  {queue.length}
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-800/50">
              {queue.map((p, i) => (
                <div key={p.id} className={`flex items-center justify-between gap-3 px-5 py-3.5 ${i === 0 ? "bg-sky-500/5" : "hover:bg-slate-800/40"} transition-colors`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`flex-shrink-0 text-sm font-black tabular-nums w-6 text-center ${
                      i === 0 ? "text-sky-400" : i === 1 ? "text-slate-400" : "text-slate-600"
                    }`}>{p.pos}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm ${i === 0 ? "text-white" : "text-slate-300"}`}>{p.name}</span>
                        {i === 0 && (
                          <span className="text-[9px] font-black uppercase tracking-widest text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-full">
                            Up Next
                          </span>
                        )}
                      </div>
                      {p.shiftEnd && (
                        <span className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                          <AlarmClock className="w-2.5 h-2.5" />
                          Off {p.shiftEnd}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {i === 0 && (
                      <button className="flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold rounded-lg transition-colors shadow-sm shadow-sky-500/20">
                        With Customer <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    <button className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-300 hover:bg-slate-800 transition-all">
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add form */}
            <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/50 space-y-2.5">
              <div className="flex gap-2">
                <input
                  placeholder="Enter name..."
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500/50 transition-all"
                  readOnly
                />
                <button className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold rounded-lg transition-colors shadow-sm shadow-sky-500/15">
                  Add
                </button>
              </div>
              <div className="flex items-center gap-2">
                <AlarmClock className="w-3 h-3 text-slate-500" />
                <span className="text-[11px] text-slate-500">Shift ends at</span>
                <span className="text-[11px] text-slate-600 border border-slate-700/50 rounded px-2 py-0.5 bg-slate-800/50 font-mono">--:--</span>
                <span className="text-[10px] text-slate-600 italic">(optional)</span>
              </div>
            </div>
          </div>

          {/* With Customer */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-4 rounded-full bg-emerald-500" />
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    With Customer
                    <span className="text-[11px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      {withCustomer.length}
                    </span>
                  </h2>
                  <p className="text-[10px] text-slate-500 mt-0">Currently helping customers</p>
                </div>
              </div>
            </div>
            <div className="divide-y divide-slate-800/50">
              {withCustomer.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-800/40 transition-colors group">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                        {p.name.split(" ").map(n => n[0]).join("")}
                      </div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" />
                    </div>
                    <div className="min-w-0">
                      <span className="font-semibold text-sm text-slate-200 block">{p.name}</span>
                      <span className={`flex items-center gap-1 text-[11px] font-mono mt-0.5 ${p.long ? "text-amber-400" : "text-slate-500"}`}>
                        <Clock className="w-2.5 h-2.5" />
                        {p.elapsed}
                      </span>
                    </div>
                  </div>
                  <button className="px-3 py-1.5 text-[11px] font-semibold border border-slate-700 text-slate-400 rounded-lg hover:text-white hover:border-slate-500 hover:bg-slate-800 transition-all">
                    Back in Rotation
                  </button>
                </div>
              ))}
              <div className="px-5 py-6 flex flex-col items-center gap-2 text-slate-600">
                <Users className="w-8 h-8 opacity-30" />
                <p className="text-xs text-center">Use "With Customer" on the queue<br />to track active interactions</p>
              </div>
            </div>
          </div>
        </div>

        {/* Leaderboard */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Trophy className="w-4 h-4 text-yellow-400" />
              <h2 className="text-sm font-bold text-white">Today's Leaderboard</h2>
              <span className="text-[11px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md border border-slate-700">{leaderboard.length}</span>
            </div>
            <button className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300 transition-colors">
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
          <div className="p-4 grid grid-cols-5 gap-2.5">
            {leaderboard.map((e, i) => {
              const bars = ["bg-yellow-400", "bg-slate-400", "bg-amber-600/70", "bg-slate-700", "bg-slate-700"];
              const labels = ["text-yellow-400", "text-slate-300", "text-amber-600", "text-slate-400", "text-slate-500"];
              return (
                <div key={e.name} className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex flex-col gap-2">
                  <div className={`text-[10px] font-bold uppercase tracking-wider ${labels[i]}`}>#{i + 1}</div>
                  <div className="text-2xl font-black text-white tabular-nums">{e.count}</div>
                  <div className="w-full h-1 rounded-full bg-slate-700">
                    <div className={`h-full rounded-full ${bars[i]} transition-all`} style={{ width: `${(e.count / 8) * 100}%` }} />
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 leading-tight">{e.name}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
