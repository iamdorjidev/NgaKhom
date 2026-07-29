import { api } from "./api";

const STORAGE_KEY = "ngakhom_offline_queue";

export interface QueuedAction {
  id: string;
  method: string;
  path: string;
  body?: string;
  description: string;
  createdAt: number;
}

type Listener = (queue: QueuedAction[]) => void;
const listeners = new Set<Listener>();

function readQueue(): QueuedAction[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as QueuedAction[]) : [];
}

function writeQueue(queue: QueuedAction[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  listeners.forEach((listener) => listener(queue));
}

export function subscribeToQueue(listener: Listener): () => void {
  listeners.add(listener);
  listener(readQueue());
  return () => listeners.delete(listener);
}

// Record an action taken while offline so it can replay once connectivity returns —
// this is what lets clock-in/clock-out keep working on poor/no connectivity, per the
// "cache today's/this week's shifts and timesheet data" accessibility requirement.
export function enqueue(action: Omit<QueuedAction, "id" | "createdAt">): QueuedAction {
  const queued: QueuedAction = { ...action, id: crypto.randomUUID(), createdAt: Date.now() };
  writeQueue([...readQueue(), queued]);
  return queued;
}

export function getQueue(): QueuedAction[] {
  return readQueue();
}

export async function flushQueue(): Promise<void> {
  const queue = readQueue();
  if (queue.length === 0) return;

  const remaining: QueuedAction[] = [];
  for (const action of queue) {
    try {
      await api(action.path, { method: action.method, body: action.body });
    } catch {
      // Still offline, or the server rejected it — keep it queued and try again next time.
      remaining.push(action);
    }
  }
  writeQueue(remaining);
}
