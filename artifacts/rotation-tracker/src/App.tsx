import React, { useState, useEffect, useRef, useCallback } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, UserPlus, X, RefreshCcw, LayoutList,
  ChevronsDown, Clock, Trophy, RotateCcw, Wifi, WifiOff,
  Store, LayoutGrid, AlarmClock, MoreHorizontal, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

/** Format "HH:MM" (24h) → "5:30 PM" */
function formatShiftEnd(shiftEnd: string): string {
  const [hh, mm] = shiftEnd.split(":").map(Number);
  const ampm = hh >= 12 ? "PM" : "AM";
  const h = hh % 12 || 12;
  return `${h}:${String(mm).padStart(2, "0")} ${ampm}`;
}

/** Minutes until shift ends (negative = already ended) */
function minutesUntilShiftEnd(shiftEnd: string): number {
  const now = new Date();
  const [hh, mm] = shiftEnd.split(":").map(Number);
  const end = new Date(now);
  end.setHours(hh, mm, 0, 0);
  return Math.floor((end.getTime() - now.getTime()) / 60_000);
}

function ShiftEndBadge({ shiftEnd }: { shiftEnd: string }) {
  const [mins, setMins] = useState(() => minutesUntilShiftEnd(shiftEnd));
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    ref.current = setInterval(() => setMins(minutesUntilShiftEnd(shiftEnd)), 30_000);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [shiftEnd]);

  const urgent = mins <= 10;
  const warning = mins <= 30;
  const color = urgent
    ? "text-red-600 bg-red-50 border-red-200"
    : warning
    ? "text-amber-600 bg-amber-50 border-amber-200"
    : "text-muted-foreground bg-muted/40 border-border";

  return (
    <span className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${color}`}>
      <AlarmClock className="w-3 h-3" />
      Off {formatShiftEnd(shiftEnd)}
      {urgent && " · soon!"}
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
    <span className={`flex items-center gap-1 font-mono text-sm tabular-nums ${isLong ? "text-amber-500 font-semibold" : "text-muted-foreground"}`}>
      <Clock className="w-3.5 h-3.5" />{display}
    </span>
  );
}

const MEDAL_COLORS = ["text-yellow-500", "text-slate-400", "text-amber-700"];
const MEDAL_BG = ["bg-yellow-500/10", "bg-slate-400/10", "bg-amber-700/10"];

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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {stores.map((store) => {
        const upNext = store.queue[0];
        return (
          <motion.div key={store.id} layout
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}>
            <Card
              className="shadow-sm border-border/50 hover:border-primary/30 hover:shadow-md transition-all cursor-pointer h-full"
              onClick={() => onSelectStore(store.id)}
            >
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Store className="w-4 h-4 text-primary flex-shrink-0" />
                  {store.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">In Queue</span>
                  <Badge variant="secondary" className="font-mono">{store.queue.length}</Badge>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">With Customer</span>
                  <Badge variant="secondary" className="font-mono">{store.withCustomer.length}</Badge>
                </div>
                <div className="pt-2 border-t">
                  {upNext ? (
                    <>
                      <p className="text-xs text-muted-foreground mb-1">Up Next</p>
                      <p className="font-semibold text-primary truncate">{upNext.name}</p>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Queue is empty</p>
                  )}
                </div>
              </CardContent>
            </Card>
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

  const handleAdd = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) return;
    send({ type: "ADD", storeId: store.id, name: newName.trim(), shiftEnd: shiftEnd || undefined });
    setNewName("");
    setShiftEnd("");
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

        {/* Queue */}
        <Card className="shadow-sm border-border/50">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="flex items-center gap-2">
              Rotation Queue
              <Badge variant="secondary" className="font-mono">{store.queue.length}</Badge>
            </CardTitle>
            <CardDescription>Order of who is up next.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="flex flex-col h-[480px]">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <AnimatePresence mode="popLayout">
                  {store.queue.length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2 border-2 border-dashed border-muted/50 rounded-xl p-8 text-center">
                      <UserPlus className="w-8 h-8 opacity-20" />
                      <p>The queue is empty.</p>
                      <p className="text-sm">Add someone below to start the rotation.</p>
                    </motion.div>
                  ) : (
                    store.queue.map((person, index) => (
                      <motion.div layout key={person.id}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className={`group flex items-center justify-between gap-3 p-4 rounded-xl border ${index === 0 ? "bg-primary/5 border-primary/20 shadow-sm ring-1 ring-primary/10" : "bg-card border-border/50 shadow-sm"}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full font-mono text-sm font-bold ${index === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                            {index + 1}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`font-medium truncate ${index === 0 ? "text-primary text-base" : ""}`}>{person.name}</span>
                              {index === 0 && (
                                <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 uppercase text-[10px] tracking-wider font-bold flex-shrink-0">
                                  Up Next
                                </Badge>
                              )}
                            </div>
                            {person.shiftEnd && (
                              <div className="mt-1">
                                <ShiftEndBadge shiftEnd={person.shiftEnd} />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {index === 0 && (
                            <Button size="sm"
                              onClick={() => send({ type: "WITH_CUSTOMER", storeId: store.id, id: person.id })}
                              className="font-semibold shadow-sm" disabled={!connected}>
                              With Customer<ArrowRight className="w-4 h-4 ml-1.5" />
                            </Button>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" disabled={!connected}
                                className="text-muted-foreground hover:text-foreground">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => send({ type: "SKIP", storeId: store.id, id: person.id })}>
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
              <div className="p-4 bg-muted/20 border-t space-y-2">
                <form onSubmit={handleAdd} className="flex gap-2">
                  <Input
                    placeholder="Enter name..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 bg-background"
                    disabled={!connected}
                  />
                  <Button type="submit" disabled={!newName.trim() || !connected}>
                    Add to Queue
                  </Button>
                </form>
                <div className="flex items-center gap-2">
                  <AlarmClock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <label className="text-xs text-muted-foreground flex-shrink-0">Shift ends at</label>
                  <input
                    type="time"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                    disabled={!connected}
                    className="h-7 text-xs rounded-md border border-input bg-background px-2 text-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                  />
                  {shiftEnd && (
                    <button type="button" onClick={() => setShiftEnd("")}
                      className="text-muted-foreground hover:text-foreground transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <span className="text-xs text-muted-foreground italic">(optional)</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* With Customer */}
        <Card className="shadow-sm border-border/50">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="flex items-center gap-2">
              With Customer
              <Badge variant="secondary" className="font-mono">{store.withCustomer.length}</Badge>
            </CardTitle>
            <CardDescription>People currently occupied with a customer.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="flex flex-col h-[480px]">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <AnimatePresence mode="popLayout">
                  {store.withCustomer.length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2 border-2 border-dashed border-muted/50 rounded-xl p-8 text-center">
                      <RefreshCcw className="w-8 h-8 opacity-20" />
                      <p>No one is currently with a customer.</p>
                    </motion.div>
                  ) : (
                    store.withCustomer.map((person) => (
                      <motion.div layout key={person.id}
                        initial={{ opacity: 0, x: -20, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="group flex items-center justify-between gap-3 p-4 rounded-xl border bg-card border-border/50 shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium truncate">{person.name}</span>
                            <div className="flex flex-wrap gap-2 mt-0.5">
                              {person.startTime && <ElapsedTimer startTime={person.startTime} />}
                              {person.shiftEnd && <ShiftEndBadge shiftEnd={person.shiftEnd} />}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <Button variant="outline" size="sm"
                            onClick={() => send({ type: "BACK_TO_ROTATION", storeId: store.id, id: person.id })}
                            className="text-muted-foreground hover:text-foreground" disabled={!connected}>
                            Back in Rotation
                          </Button>
                          <Button variant="ghost" size="icon"
                            onClick={() => send({ type: "REMOVE", storeId: store.id, id: person.id })}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            disabled={!connected}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard */}
      <Card className="shadow-sm border-border/50">
        <CardHeader className="bg-muted/30 pb-4">
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Today's Leaderboard
              <Badge variant="secondary" className="font-mono">{sortedLeaderboard.length}</Badge>
            </CardTitle>
            {sortedLeaderboard.length > 0 && (
              <Button variant="ghost" size="sm"
                onClick={() => send({ type: "RESET_LEADERBOARD", storeId: store.id })}
                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5" disabled={!connected}>
                <RotateCcw className="w-3.5 h-3.5" />Reset
              </Button>
            )}
          </div>
          <CardDescription>Counts how many customers each person helped today. Resets at midnight.</CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <AnimatePresence mode="popLayout">
            {sortedLeaderboard.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center text-muted-foreground space-y-2 border-2 border-dashed border-muted/50 rounded-xl p-8 text-center">
                <Trophy className="w-8 h-8 opacity-20" />
                <p>No customers helped yet today.</p>
                <p className="text-sm">Counts appear once someone clicks "Back in Rotation."</p>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {sortedLeaderboard.map((entry, index) => (
                  <motion.div layout key={entry.name}
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={`flex items-center justify-between p-4 rounded-xl border shadow-sm ${index < 3 ? `${MEDAL_BG[index]} border-transparent` : "bg-card border-border/50"}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-lg font-bold tabular-nums w-6 text-center ${index < 3 ? MEDAL_COLORS[index] : "text-muted-foreground"}`}>{index + 1}</span>
                      <span className="font-medium">{entry.name}</span>
                    </div>
                    <Badge variant="secondary" className={`font-mono text-base px-3 py-1 ${index < 3 ? MEDAL_COLORS[index] : ""}`}>{entry.count}</Badge>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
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
    <div className="min-h-screen bg-background text-foreground py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">

        <header className="flex items-center gap-3 pb-5 border-b">
          <div className="bg-primary/10 p-2 rounded-lg">
            <LayoutList className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight">Rotation Tracker</h1>
            <p className="text-muted-foreground text-sm">Manage queues across all your store locations</p>
          </div>
          <div className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-full border ${connected ? "text-emerald-600 border-emerald-200 bg-emerald-50" : "text-muted-foreground border-border bg-muted/40"}`}>
            {connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {connected ? "Live" : "Connecting..."}
          </div>
        </header>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveStoreId("all")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${activeStoreId === "all" ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"}`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            All Stores
          </button>
          {stores.map((store) => (
            <button key={store.id} onClick={() => setActiveStoreId(store.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${activeStoreId === store.id ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"}`}
            >
              <Store className="w-3.5 h-3.5" />
              {store.name}
              {store.queue.length > 0 && (
                <span className={`font-mono text-xs px-1.5 py-0.5 rounded-full ${activeStoreId === store.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {store.queue.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeStore ? (
            <motion.div key={activeStore.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}>
              <StoreView store={activeStore} connected={connected} send={send} />
            </motion.div>
          ) : (
            <motion.div key="all"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}>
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
