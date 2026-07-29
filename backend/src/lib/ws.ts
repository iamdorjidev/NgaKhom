import type { Server as HttpServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";

const jobRooms = new Map<string, Set<WebSocket>>();

export function attachWebSocketServer(server: HttpServer) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket, request) => {
    const url = new URL(request.url ?? "", "http://localhost");
    const jobId = url.searchParams.get("jobId");
    if (!jobId) {
      socket.close(1008, "jobId query param required");
      return;
    }

    if (!jobRooms.has(jobId)) jobRooms.set(jobId, new Set());
    jobRooms.get(jobId)!.add(socket);

    socket.on("close", () => {
      jobRooms.get(jobId)?.delete(socket);
    });
  });

  return wss;
}

export function broadcastToJob(jobId: string, payload: unknown) {
  const room = jobRooms.get(jobId);
  if (!room) return;
  const data = JSON.stringify(payload);
  for (const socket of room) {
    if (socket.readyState === WebSocket.OPEN) socket.send(data);
  }
}
