import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage, Server } from "http";

type Person = { id: string; name: string; startTime?: number };
type LeaderboardEntry = { name: string; count: number };

type Action =
  | { type: "ADD"; name: string }
  | { type: "WITH_CUSTOMER"; id: string }
  | { type: "BACK_TO_ROTATION"; id: string }
  | { type: "REMOVE"; id: string }
  | { type: "SKIP"; id: string }
  | { type: "RESET_LEADERBOARD" };

const todayKey = () => new Date().toISOString().slice(0, 10);

let state = {
  queue: [] as Person[],
  withCustomer: [] as Person[],
  leaderboard: {} as Record<string, LeaderboardEntry>,
  leaderboardDate: todayKey(),
};

function checkDayRollover() {
  const today = todayKey();
  if (state.leaderboardDate !== today) {
    state.leaderboard = {};
    state.leaderboardDate = today;
  }
}

function applyAction(action: Action) {
  checkDayRollover();

  switch (action.type) {
    case "ADD": {
      const person: Person = { id: crypto.randomUUID(), name: action.name.trim() };
      state.queue = [...state.queue, person];
      break;
    }
    case "WITH_CUSTOMER": {
      const person = state.queue.find(p => p.id === action.id);
      if (!person) break;
      state.queue = state.queue.filter(p => p.id !== action.id);
      state.withCustomer = [...state.withCustomer, { ...person, startTime: Date.now() }];
      break;
    }
    case "BACK_TO_ROTATION": {
      const person = state.withCustomer.find(p => p.id === action.id);
      if (!person) break;
      state.withCustomer = state.withCustomer.filter(p => p.id !== action.id);
      const { startTime: _, ...personWithoutTime } = person;
      state.queue = [...state.queue, personWithoutTime];
      const existing = state.leaderboard[person.name];
      state.leaderboard = {
        ...state.leaderboard,
        [person.name]: { name: person.name, count: (existing?.count ?? 0) + 1 },
      };
      break;
    }
    case "REMOVE": {
      state.queue = state.queue.filter(p => p.id !== action.id);
      break;
    }
    case "SKIP": {
      const person = state.queue.find(p => p.id === action.id);
      if (!person) break;
      state.queue = [...state.queue.filter(p => p.id !== action.id), person];
      break;
    }
    case "RESET_LEADERBOARD": {
      state.leaderboard = {};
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
    checkDayRollover();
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
