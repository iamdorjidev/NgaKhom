import { useEffect, useState } from "react";
import { getQueue, subscribeToQueue, type QueuedAction } from "./offlineQueue";

export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    function goOnline() {
      setOnline(true);
    }
    function goOffline() {
      setOnline(false);
    }
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return online;
}

export function useOfflineQueue(): QueuedAction[] {
  const [queue, setQueue] = useState<QueuedAction[]>(getQueue());

  useEffect(() => subscribeToQueue(setQueue), []);

  return queue;
}
