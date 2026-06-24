import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage, Server } from "http";

type Person = { id: string; name: string; startTime?: number; shiftEnd?: string };
type LeaderboardEntry = { name: string; count: number };

type Store = {
  id: string;
  name: string;
  queue: Person[];
  withCustomer: Person[];
  leaderboard: Record<string, LeaderboardEntry>;
  leaderboardDate: string;
};

type ServerState = {
  stores: Record<string, Store>;
};

type Action =
  | { type: "ADD"; storeId: string; name: string; shiftEnd?: string }
  | { type: "WITH_CUSTOMER"; storeId: string; id: string }
  | { type: "BACK_TO_ROTATION"; storeId: string; id: string }
  | { type: "REMOVE"; storeId: string; id: string }
  | { type: "SKIP"; storeId: string; id: string }
  | { type: "RESET_LEADERBOARD"; storeId: string };

const FIXED_STORES = [
  { id: "malabar", name: "Malabar" },
  { id: "sebastian", name: "Sebastian" },
  { id: "satellite-beach", name: "Satellite Beach" },
  { id: "north-wickham", name: "North Wickham" },
];

const todayKey = () => new Date().toISOString().slice(0, 10);

function makeStore(id: string, name: string): Store {
  return { id, name, queue: [], withCustomer: [], leaderboard: {}, leaderboardDate: todayKey() };
}

function checkStoreDayRollover(store: Store) {
  const today = todayKey();
  if (store.leaderboardDate !== today) {
    store.leaderboard = {};
    store.leaderboardDate = today;
  }
}

/** Returns true if a "HH:MM" shift-end time has passed for today. */
function shiftHasEnded(shiftEnd: string): boolean {
  const now = new Date();
  const [hh, mm] = shiftEnd.split(":").map(Number);
  const end = new Date(now);
  end.setHours(hh, mm, 0, 0);
  return now >= end;
}

const state: ServerState = {
  stores: Object.fromEntries(FIXED_STORES.map(s => [s.id, makeStore(s.id, s.name)])),
};

function applyAction(action: Action) {
  switch (action.type) {
    case "ADD": {
      const store = state.stores[action.storeId];
      if (!store) break;
      checkStoreDayRollover(store);
      store.queue = [...store.queue, {
        id: crypto.randomUUID(),
        name: action.name.trim(),
        shiftEnd: action.shiftEnd || undefined,
      }];
      break;
    }
    case "WITH_CUSTOMER": {
      const store = state.stores[action.storeId];
      if (!store) break;
      const person = store.queue.find(p => p.id === action.id);
      if (!person) break;
      store.queue = store.queue.filter(p => p.id !== action.id);
      store.withCustomer = [...store.withCustomer, { ...person, startTime: Date.now() }];
      break;
    }
    case "BACK_TO_ROTATION": {
      const store = state.stores[action.storeId];
      if (!store) break;
      const person = store.withCustomer.find(p => p.id === action.id);
      if (!person) break;
      store.withCustomer = store.withCustomer.filter(p => p.id !== action.id);
      const { startTime: _, ...personWithoutTime } = person;
      // Only put back in queue if shift hasn't ended
      if (!personWithoutTime.shiftEnd || !shiftHasEnded(personWithoutTime.shiftEnd)) {
        store.queue = [...store.queue, personWithoutTime];
      }
      const existing = store.leaderboard[person.name];
      store.leaderboard[person.name] = { name: person.name, count: (existing?.count ?? 0) + 1 };
      break;
    }
    case "REMOVE": {
      const store = state.stores[action.storeId];
      if (!store) break;
      store.queue = store.queue.filter(p => p.id !== action.id);
      break;
    }
    case "SKIP": {
      const store = state.stores[action.storeId];
      if (!store) break;
      const person = store.queue.find(p => p.id === action.id);
      if (!person) break;
      store.queue = [...store.queue.filter(p => p.id !== action.id), person];
      break;
    }
    case "RESET_LEADERBOARD": {
      const store = state.stores[action.storeId];
      if (!store) break;
      store.leaderboard = {};
      break;
    }
  }
}

/** Remove expired people from all queues and withCustomer lists. Returns true if anything changed. */
function purgeExpired(): boolean {
  let changed = false;
  for (const store of Object.values(state.stores)) {
    const queueBefore = store.queue.length;
    const wcBefore = store.withCustomer.length;
    store.queue = store.queue.filter(p => !p.shiftEnd || !shiftHasEnded(p.shiftEnd));
    store.withCustomer = store.withCustomer.filter(p => !p.shiftEnd || !shiftHasEnded(p.shiftEnd));
    if (store.queue.length !== queueBefore || store.withCustomer.length !== wcBefore) {
      changed = true;
    }
  }
  return changed;
}

function broadcast(wss: WebSocketServer, payload: object) {
  const msg = JSON.stringify(payload);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

export function attachWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: "/api/ws" });

  // Check for expired shifts every 30 seconds
  setInterval(() => {
    if (purgeExpired()) {
      broadcast(wss, { type: "STATE", state });
    }
  }, 30_000);

  wss.on("connection", (ws: WebSocket, _req: IncomingMessage) => {
    // Purge on connect so new clients don't see stale data
    purgeExpired();
    ws.send(JSON.stringify({ type: "STATE", state }));

    ws.on("message", (data) => {
      try {
        const action = JSON.parse(data.toString()) as Action;
        applyAction(action);
        broadcast(wss, { type: "STATE", state });
      } catch {
        ws.send(JSON.stringify({ type: "ERROR", message: "Invalid message" }));
      }
    });
  });

  return wss;
}
