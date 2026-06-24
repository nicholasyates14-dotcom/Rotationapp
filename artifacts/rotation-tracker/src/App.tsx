import React, { useState, useEffect, useRef } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, UserPlus, X, RefreshCcw, LayoutList, ChevronsDown, Clock, Trophy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const queryClient = new QueryClient();

type Person = { id: string; name: string; startTime?: number };
type LeaderboardEntry = { name: string; count: number };

const todayKey = () => new Date().toISOString().slice(0, 10);

function ElapsedTimer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - startTime) / 1000));
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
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
      <Clock className="w-3.5 h-3.5" />
      {display}
    </span>
  );
}

const MEDAL_COLORS = ["text-yellow-500", "text-slate-400", "text-amber-700"];
const MEDAL_BG = ["bg-yellow-500/10", "bg-slate-400/10", "bg-amber-700/10"];

function Home() {
  const [queue, setQueue] = useState<Person[]>([]);
  const [withCustomer, setWithCustomer] = useState<Person[]>([]);
  const [leaderboard, setLeaderboard] = useState<Record<string, LeaderboardEntry>>({});
  const [newName, setNewName] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    document.title = "Rotation Tracker";
    const savedQueue = localStorage.getItem("rotation-queue");
    const savedWithCustomer = localStorage.getItem("rotation-with-customer");
    if (savedQueue) setQueue(JSON.parse(savedQueue));
    if (savedWithCustomer) setWithCustomer(JSON.parse(savedWithCustomer));

    const savedDate = localStorage.getItem("rotation-leaderboard-date");
    const today = todayKey();
    if (savedDate === today) {
      const savedBoard = localStorage.getItem("rotation-leaderboard");
      if (savedBoard) setLeaderboard(JSON.parse(savedBoard));
    } else {
      localStorage.setItem("rotation-leaderboard-date", today);
      localStorage.removeItem("rotation-leaderboard");
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("rotation-queue", JSON.stringify(queue));
      localStorage.setItem("rotation-with-customer", JSON.stringify(withCustomer));
      localStorage.setItem("rotation-leaderboard", JSON.stringify(leaderboard));
    }
  }, [queue, withCustomer, leaderboard, isLoaded]);

  const handleAdd = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) return;
    const person: Person = { id: crypto.randomUUID(), name: newName.trim() };
    setQueue([...queue, person]);
    setNewName("");
  };

  const handleToCustomer = (person: Person) => {
    setQueue(queue.filter(p => p.id !== person.id));
    setWithCustomer([...withCustomer, { ...person, startTime: Date.now() }]);
  };

  const handleBackToRotation = (person: Person) => {
    setWithCustomer(withCustomer.filter(p => p.id !== person.id));
    const { startTime: _, ...personWithoutTime } = person;
    setQueue([...queue, personWithoutTime]);
    setLeaderboard(prev => {
      const existing = prev[person.name];
      return {
        ...prev,
        [person.name]: {
          name: person.name,
          count: (existing?.count ?? 0) + 1,
        },
      };
    });
  };

  const handleRemoveFromQueue = (person: Person) => {
    setQueue(queue.filter(p => p.id !== person.id));
  };

  const handleSkip = (person: Person) => {
    setQueue([...queue.filter(p => p.id !== person.id), person]);
  };

  const handleResetLeaderboard = () => {
    setLeaderboard({});
    localStorage.removeItem("rotation-leaderboard");
  };

  const sortedLeaderboard = Object.values(leaderboard).sort((a, b) => b.count - a.count);

  if (!isLoaded) return null;

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex items-center gap-3 pb-6 border-b">
          <div className="bg-primary/10 p-2 rounded-lg">
            <LayoutList className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Rotation Tracker</h1>
            <p className="text-muted-foreground text-sm">Manage queue and active sessions</p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Queue Section */}
          <Card className="shadow-sm border-border/50">
            <CardHeader className="bg-muted/30 pb-4">
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  Rotation Queue
                  <Badge variant="secondary" className="font-mono">{queue.length}</Badge>
                </CardTitle>
              </div>
              <CardDescription>Order of who is up next.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="flex flex-col h-[500px]">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <AnimatePresence mode="popLayout">
                    {queue.length === 0 ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2 border-2 border-dashed border-muted/50 rounded-xl p-8 text-center"
                      >
                        <UserPlus className="w-8 h-8 opacity-20" />
                        <p>The queue is empty.</p>
                        <p className="text-sm">Add someone below to start the rotation.</p>
                      </motion.div>
                    ) : (
                      queue.map((person, index) => (
                        <motion.div
                          layout
                          initial={{ opacity: 0, y: 20, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                          key={person.id}
                          className={`group flex items-center justify-between p-4 rounded-xl border ${
                            index === 0
                              ? "bg-primary/5 border-primary/20 shadow-sm ring-1 ring-primary/10"
                              : "bg-card border-border/50 shadow-sm"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`flex items-center justify-center w-8 h-8 rounded-full font-mono text-sm font-bold ${
                              index === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                            }`}>
                              {index + 1}
                            </div>
                            <span className={`font-medium ${index === 0 ? "text-primary text-lg" : ""}`}>
                              {person.name}
                            </span>
                            {index === 0 && (
                              <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 uppercase text-[10px] tracking-wider font-bold">
                                Up Next
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {index === 0 ? (
                              <>
                                <Button
                                  variant="outline"
                                  onClick={() => handleSkip(person)}
                                  className="text-muted-foreground hover:text-foreground"
                                  data-testid={`button-skip-${person.id}`}
                                >
                                  <ChevronsDown className="w-4 h-4 mr-1" />
                                  Skip
                                </Button>
                                <Button
                                  onClick={() => handleToCustomer(person)}
                                  className="font-semibold shadow-sm hover:translate-y-[-1px] transition-transform"
                                  data-testid={`button-with-customer-${person.id}`}
                                >
                                  With Customer
                                  <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveFromQueue(person)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                data-testid={`button-remove-${person.id}`}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>

                <div className="p-4 bg-muted/20 border-t mt-auto">
                  <form onSubmit={handleAdd} className="flex gap-2">
                    <Input
                      placeholder="Enter name..."
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="flex-1 bg-background"
                      data-testid="input-new-name"
                    />
                    <Button type="submit" disabled={!newName.trim()} data-testid="button-add-name">
                      Add to Queue
                    </Button>
                  </form>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* With Customer Section */}
          <Card className="shadow-sm border-border/50">
            <CardHeader className="bg-muted/30 pb-4">
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  With Customer
                  <Badge variant="secondary" className="font-mono">{withCustomer.length}</Badge>
                </CardTitle>
              </div>
              <CardDescription>People currently occupied with a customer.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="flex flex-col h-[500px]">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <AnimatePresence mode="popLayout">
                    {withCustomer.length === 0 ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2 border-2 border-dashed border-muted/50 rounded-xl p-8 text-center"
                      >
                        <RefreshCcw className="w-8 h-8 opacity-20" />
                        <p>No one is currently with a customer.</p>
                      </motion.div>
                    ) : (
                      withCustomer.map((person) => (
                        <motion.div
                          layout
                          initial={{ opacity: 0, x: -20, scale: 0.95 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                          key={person.id}
                          className="flex items-center justify-between p-4 rounded-xl border bg-card border-border/50 shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                            <div className="flex flex-col">
                              <span className="font-medium">{person.name}</span>
                              {person.startTime && <ElapsedTimer startTime={person.startTime} />}
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => handleBackToRotation(person)}
                            className="text-muted-foreground hover:text-foreground"
                            data-testid={`button-back-in-rotation-${person.id}`}
                          >
                            Back in Rotation
                          </Button>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Leaderboard Section */}
        <Card className="shadow-sm border-border/50">
          <CardHeader className="bg-muted/30 pb-4">
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                Today's Leaderboard
                <Badge variant="secondary" className="font-mono">{sortedLeaderboard.length}</Badge>
              </CardTitle>
              {sortedLeaderboard.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetLeaderboard}
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </Button>
              )}
            </div>
            <CardDescription>Counts how many customers each person has helped today. Resets automatically at midnight.</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <AnimatePresence mode="popLayout">
              {sortedLeaderboard.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center text-muted-foreground space-y-2 border-2 border-dashed border-muted/50 rounded-xl p-8 text-center"
                >
                  <Trophy className="w-8 h-8 opacity-20" />
                  <p>No customers helped yet today.</p>
                  <p className="text-sm">Counts appear here once someone clicks "Back in Rotation."</p>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {sortedLeaderboard.map((entry, index) => (
                    <motion.div
                      layout
                      key={entry.name}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      className={`flex items-center justify-between p-4 rounded-xl border shadow-sm ${
                        index < 3 ? `${MEDAL_BG[index]} border-transparent` : "bg-card border-border/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-lg font-bold tabular-nums w-6 text-center ${index < 3 ? MEDAL_COLORS[index] : "text-muted-foreground"}`}>
                          {index + 1}
                        </span>
                        <span className="font-medium">{entry.name}</span>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`font-mono text-base px-3 py-1 ${index < 3 ? MEDAL_COLORS[index] : ""}`}
                      >
                        {entry.count}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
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
