import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage, Server } from "http";

type Person = { id: string; name: string; startTime?: number };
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
  | { type: "CREATE_STORE"; name: string }
  | { type: "DELETE_STORE"; storeId: string }
  | { type: "RENAME_STORE"; storeId: string; name: string }
  | { type: "ADD"; storeId: string; name: string }
  | { type: "WITH_CUSTOMER"; storeId: string; id: string }
  | { type: "BACK_TO_ROTATION"; storeId: string; id: string }
  | { type: "REMOVE"; storeId: string; id: string }
  | { type: "SKIP"; storeId: string; id: string }
  | { type: "RESET_LEADERBOARD"; storeId: string };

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

const state: ServerState = { stores: {} };

function applyAction(action: Action) {
  switch (action.type) {
    case "CREATE_STORE": {
      const id = crypto.randomUUID();
      state.stores[id] = makeStore(id, action.name.trim());
      break;
    }
    case "DELETE_STORE": {
      delete state.stores[action.storeId];
      break;
    }
    case "RENAME_STORE": {
      const store = state.stores[action.storeId];
      if (!store) break;
      store.name = action.name.trim();
      break;
    }
    case "ADD": {
      const store = state.stores[action.storeId];
      if (!store) break;
      checkStoreDayRollover(store);
      store.queue = [...store.queue, { id: crypto.randomUUID(), name: action.name.trim() }];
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
      store.queue = [...store.queue, personWithoutTime];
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

  wss.on("connection", (ws: WebSocket, _req: IncomingMessage) => {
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
