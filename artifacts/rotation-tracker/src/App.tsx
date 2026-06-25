import React, { useState, useEffect, useRef, useCallback } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, UserPlus, LayoutList,
  ChevronsDown, Clock, Trophy, RotateCcw, Wifi, WifiOff,
  Store, LayoutGrid, AlarmClock, MoreHorizontal, Trash2, Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const queryClient = new QueryClient();

const FIXED_STORE_ORDER = ["malabar", "sebastian", "satellite-beach", "north-wickham"];

type Person = { id: string; name: string; startTime?: number; shiftEnd?: string };
type LeaderboardEntry = { name: string; count: number };
type StoreData = {
  id: string;
  name: string;
  queue: Person[];
  withCustomer: Person[];
  leaderboard: Record<string, LeaderboardEntry>;
  leaderboardDate: string;
};
type ServerState = { stores: Record<string, StoreData> };

function getWsUrl() {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/api/ws`;
}

function formatShiftEnd(shiftEnd: string): string {
  const [hh, mm] = shiftEnd.split(":").map(Number);
  const ampm = hh >= 12 ? "PM" : "AM";
  const h = hh % 12 || 12;
  return `${h}:${String(mm).padStart(2, "0")} ${ampm}`;
}

function minutesUntilShiftEnd(shiftEnd: string): number {
  const now = new Date();
  const [hh, mm] = shiftEnd.split(":").map(Number);
  const end = new Date(now);
  end.setHours(hh, mm, 0, 0);
  return Math.floor((end.getTime() - now.getTime()) / 60_000);
}

function ShiftEndBadge({ shiftEnd }: { shiftEnd: string }) {
  return (
    <span className="flex items-center gap-1 text-[10px] text-slate-500">
      <AlarmClock className="w-2.5 h-2.5" />
      Off {formatShiftEnd(shiftEnd)}
    </span>
  );
}

function ElapsedTimer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - startTime) / 1000));
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    ref.current = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [startTime]);
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;
  const display = h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  const isLong = elapsed >= 600;
  return (
    <span className={`flex items-center gap-1 font-mono text-[11px] tabular-nums ${isLong ? "text-amber-400 font-semibold" : "text-slate-500"}`}>
      <Clock className="w-2.5 h-2.5" />{display}
    </span>
  );
}

function initials(name: string) {
  return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
}

const MEDAL_TEXT = ["text-yellow-400", "text-slate-400", "text-amber-500"];
const MEDAL_BAR = ["bg-yellow-400", "bg-slate-400", "bg-amber-500"];

function useRotationWs() {
  const [serverState, setServerState] = useState<ServerState | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState < 2) return;
    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "STATE") setServerState(msg.state);
      } catch {}
    };
    ws.onclose = () => {
      setConnected(false);
      reconnectTimer.current = setTimeout(connect, 2000);
    };
    ws.onerror = () => ws.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((action: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(action));
    }
  }, []);

  return { serverState, connected, send };
}

function AllStoresView({ stores, onSelectStore }: { stores: StoreData[]; onSelectStore: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stores.map((store) => {
        const upNext = store.queue[0];
        return (
          <motion.div key={store.id} layout
            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}>
            <button
              onClick={() => onSelectStore(store.id)}
              className="w-full text-left bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/60 rounded-2xl p-5 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Store className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-sm font-semibold text-slate-200">{store.name}</span>
                </div>
                {store.withCustomer.length > 0 && (
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Active
                  </span>
                )}
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <p className="text-3xl font-black text-white tabular-nums">{store.withCustomer.length}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">with customer</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-slate-400 tabular-nums">{store.queue.length}</p>
                  <p className="text-[10px] text-slate-600">in queue</p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800">
                {upNext ? (
                  <div>
                    <p className="text-[10px] text-slate-600 uppercase tracking-wider font-semibold mb-0.5">Up Next</p>
                    <p className="text-sm font-semibold text-sky-400 truncate">{upNext.name}</p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 italic">Queue is empty</p>
                )}
              </div>
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}

function StoreView({ store, connected, send }: { store: StoreData; connected: boolean; send: (a: object) => void }) {
  const [newName, setNewName] = useState("");
  const [shiftEnd, setShiftEnd] = useState("");
  const sortedLeaderboard = Object.values(store.leaderboard).sort((a, b) => b.count - a.count);
  const maxCount = sortedLeaderboard[0]?.count || 1;

  const handleAdd = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) return;
    send({ type: "ADD", storeId: store.id, name: newName.trim(), shiftEnd: shiftEnd || undefined });
    setNewName("");
    setShiftEnd("");
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">

        {/* Queue */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-sky-500 flex-shrink-0" />
            <div className="flex-1">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                Rotation Queue
                <span className="text-[11px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                  {store.queue.length}
                </span>
              </h2>
              <p className="text-[10px] text-slate-500 mt-0.5">Order of who is up next</p>
            </div>
          </div>

          <div className="flex flex-col" style={{ height: 480 }}>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
              <AnimatePresence mode="popLayout">
                {store.queue.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="h-full flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <UserPlus className="w-8 h-8 text-slate-700" />
                    <p className="text-sm text-slate-500">Queue is empty</p>
                    <p className="text-xs text-slate-600">Add someone below to start the rotation.</p>
                  </motion.div>
                ) : (
                  store.queue.map((person, index) => (
                    <motion.div layout key={person.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      className={`flex items-center justify-between gap-3 px-5 py-3.5 ${index === 0 ? "bg-sky-500/5" : "hover:bg-slate-800/40"} transition-colors`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`flex-shrink-0 text-sm font-black tabular-nums w-6 text-center ${
                          index === 0 ? "text-sky-400" : index === 1 ? "text-slate-400" : "text-slate-600"
                        }`}>
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-semibold text-sm ${index === 0 ? "text-white" : "text-slate-300"}`}>
                              {person.name}
                            </span>
                            {index === 0 && (
                              <span className="text-[9px] font-black uppercase tracking-widest text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-full flex-shrink-0">
                                Up Next
                              </span>
                            )}
                          </div>
                          {person.shiftEnd && (
                            <div className="mt-0.5">
                              <ShiftEndBadge shiftEnd={person.shiftEnd} />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {index === 0 && (
                          <button
                            onClick={() => send({ type: "WITH_CUSTOMER", storeId: store.id, id: person.id })}
                            disabled={!connected}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white text-xs font-bold rounded-lg transition-colors shadow-sm shadow-sky-500/20"
                          >
                            With Customer <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              disabled={!connected}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-300 hover:bg-slate-800 transition-all disabled:opacity-40"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => send({ type: "SKIP", storeId: store.id, id: person.id })}>
                              <ChevronsDown className="w-4 h-4 mr-2" />
                              Skip — move to back
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => send({ type: "REMOVE", storeId: store.id, id: person.id })}
                              className="text-destructive focus:text-destructive">
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>

            {/* Add form */}
            <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/50 space-y-2.5">
              <form onSubmit={handleAdd} className="flex gap-2">
                <input
                  placeholder="Enter name..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  disabled={!connected}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500/60 transition-all disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!newName.trim() || !connected}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white text-sm font-bold rounded-lg transition-colors shadow-sm shadow-sky-500/15"
                >
                  Add
                </button>
              </form>
              <div className="flex items-center gap-2">
                <AlarmClock className="w-3 h-3 text-slate-600 flex-shrink-0" />
                <span className="text-[11px] text-slate-500 flex-shrink-0">Shift ends at</span>
                <input
                  type="time"
                  value={shiftEnd}
                  onChange={(e) => setShiftEnd(e.target.value)}
                  disabled={!connected}
                  className="h-6 text-[11px] rounded border border-slate-700 bg-slate-800 px-2 text-slate-300 font-mono focus:outline-none focus:border-sky-500/50 disabled:opacity-50 transition-all"
                />
                {shiftEnd && (
                  <button type="button" onClick={() => setShiftEnd("")}
                    className="text-slate-600 hover:text-slate-400 transition-colors text-xs">
                    ✕
                  </button>
                )}
                <span className="text-[10px] text-slate-600 italic">(optional)</span>
              </div>
            </div>
          </div>
        </div>

        {/* With Customer */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-emerald-500 flex-shrink-0" />
            <div className="flex-1">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                With Customer
                <span className="text-[11px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                  {store.withCustomer.length}
                </span>
              </h2>
              <p className="text-[10px] text-slate-500 mt-0.5">Currently helping customers</p>
            </div>
          </div>

          <div className="flex flex-col" style={{ height: 480 }}>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
              <AnimatePresence mode="popLayout">
                {store.withCustomer.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="h-full flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <Users className="w-8 h-8 text-slate-700" />
                    <p className="text-sm text-slate-500">No one is with a customer</p>
                    <p className="text-xs text-slate-600">Use "With Customer" on the queue to track interactions.</p>
                  </motion.div>
                ) : (
                  store.withCustomer.map((person) => (
                    <motion.div layout key={person.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-800/40 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative flex-shrink-0">
                          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                            {initials(person.name)}
                          </div>
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold text-sm text-slate-200 block truncate">{person.name}</span>
                          <div className="flex items-center gap-3 mt-0.5">
                            {person.startTime && <ElapsedTimer startTime={person.startTime} />}
                            {person.shiftEnd && <ShiftEndBadge shiftEnd={person.shiftEnd} />}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => send({ type: "BACK_TO_ROTATION", storeId: store.id, id: person.id })}
                          disabled={!connected}
                          className="px-3 py-1.5 text-[11px] font-semibold border border-slate-700 text-slate-400 rounded-lg hover:text-white hover:border-slate-500 hover:bg-slate-800 disabled:opacity-40 transition-all"
                        >
                          Back in Rotation
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              disabled={!connected}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-300 hover:bg-slate-800 transition-all disabled:opacity-40 opacity-0 group-hover:opacity-100"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => send({ type: "REMOVE", storeId: store.id, id: person.id })}
                              className="text-destructive focus:text-destructive">
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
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
            <span className="text-[11px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
              {sortedLeaderboard.length}
            </span>
          </div>
          {sortedLeaderboard.length > 0 && (
            <button
              onClick={() => send({ type: "RESET_LEADERBOARD", storeId: store.id })}
              disabled={!connected}
              className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300 disabled:opacity-40 transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
        <div className="p-4">
          <AnimatePresence mode="popLayout">
            {sortedLeaderboard.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center gap-3 p-8 text-center">
                <Trophy className="w-8 h-8 text-slate-700" />
                <p className="text-sm text-slate-500">No customers helped yet today.</p>
                <p className="text-xs text-slate-600">Counts appear once someone clicks "Back in Rotation."</p>
              </motion.div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {sortedLeaderboard.map((entry, index) => (
                  <motion.div layout key={entry.name}
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex flex-col gap-2"
                  >
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${index < 3 ? MEDAL_TEXT[index] : "text-slate-500"}`}>
                      #{index + 1}
                    </span>
                    <span className="text-2xl font-black text-white tabular-nums">{entry.count}</span>
                    <div className="w-full h-1 rounded-full bg-slate-700">
                      <div
                        className={`h-full rounded-full transition-all ${index < 3 ? MEDAL_BAR[index] : "bg-slate-600"}`}
                        style={{ width: `${(entry.count / maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 leading-tight">{entry.name}</span>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Home() {
  const { serverState, connected, send } = useRotationWs();
  const [activeStoreId, setActiveStoreId] = useState<string | "all">("all");

  useEffect(() => { document.title = "Rotation Tracker"; }, []);

  const stores = FIXED_STORE_ORDER
    .map(id => serverState?.stores[id])
    .filter((s): s is StoreData => !!s);

  const activeStore = activeStoreId !== "all" && serverState?.stores[activeStoreId]
    ? serverState.stores[activeStoreId]
    : null;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Top bar */}
      <div className="bg-slate-900 border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="bg-sky-500 p-1.5 rounded-md shadow-sm shadow-sky-500/20">
              <LayoutList className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">Rotation Tracker</h1>
              <p className="text-[11px] text-slate-500">Space Coast Stores</p>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md border ${
            connected
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : "bg-slate-800 border-slate-700 text-slate-500"
          }`}>
            {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {connected ? "Live" : "Connecting..."}
          </div>
        </div>
      </div>

      {/* Store tabs — horizontally swipeable */}
      <div className="bg-slate-900/50 border-b border-slate-800/60 sticky top-[53px] z-10">
        <div className="flex items-center gap-1 py-2 px-4 overflow-x-auto no-scrollbar touch-pan-x select-none">
          <button
            onClick={() => setActiveStoreId("all")}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeStoreId === "all"
                ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            <LayoutGrid className="w-3 h-3" />
            All Stores
          </button>
          {stores.map((store) => (
            <button key={store.id} onClick={() => setActiveStoreId(store.id)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeStoreId === store.id
                  ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <Store className="w-3 h-3" />
              {store.name}
              {store.queue.length > 0 && (
                <span className={`font-mono text-[10px] px-1 py-0.5 rounded ${
                  activeStoreId === store.id ? "bg-white/20 text-white" : "bg-slate-700 text-slate-400"
                }`}>
                  {store.queue.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        <AnimatePresence mode="wait">
          {activeStore ? (
            <motion.div key={activeStore.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}>
              <StoreView store={activeStore} connected={connected} send={send} />
            </motion.div>
          ) : (
            <motion.div key="all"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}>
              <AllStoresView stores={stores} onSelectStore={setActiveStoreId} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
