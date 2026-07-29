import { useEffect } from "react";
import { useOnline, useOfflineQueue } from "../lib/useOnline";
import { flushQueue } from "../lib/offlineQueue";

// Persistent connectivity indicator — tells a worker on a bad 3G connection whether
// their clock-in actually reached the server or is just waiting to sync. Also owns the
// one and only flush loop for the whole app (this component mounts once, at the root):
// a single `online` event can race with the network actually being usable again, so
// this retries on a short interval instead of trusting one attempt.
export function OfflineBanner() {
  const online = useOnline();
  const queue = useOfflineQueue();

  useEffect(() => {
    if (!online || queue.length === 0) return;
    flushQueue();
    const interval = setInterval(flushQueue, 5000);
    return () => clearInterval(interval);
  }, [online, queue.length]);

  if (online && queue.length === 0) return null;

  return (
    <div
      className={`fixed inset-x-0 top-0 z-50 py-1.5 text-center text-xs font-medium text-white lg:left-64 ${
        online ? "bg-warning-600" : "bg-sand-700"
      }`}
    >
      {!online
        ? "You're offline — actions will be saved and synced automatically"
        : `Syncing ${queue.length} saved ${queue.length === 1 ? "change" : "changes"}…`}
    </div>
  );
}
