import type { Context } from "hono";
import { sessions } from "../manager/SessionManager";

const BRIDGE_USER_ID = process.env.BRIDGE_USER_ID || "";

function getBridgeUser() {
  if (BRIDGE_USER_ID) return sessions.get(BRIDGE_USER_ID);
  return sessions.getFirst();
}

/** GET /status — 200 when bridge is ready, 503 otherwise */
export function bridgeStatus(c: Context) {
  const user = getBridgeUser();
  if (!user?.appSession) {
    return c.json({ status: "no_session" }, 503);
  }
  if (!user.frameBridge.isReady()) {
    return c.json({ status: "waiting_for_frame" }, 503);
  }
  return c.json({ status: "ok" });
}

/** GET /photo — latest frame as raw bytes, or 503 */
export function bridgePhoto(c: Context) {
  const user = getBridgeUser();
  if (!user?.appSession) {
    return new Response("No active session", { status: 503 });
  }

  const frame = user.frameBridge.getLatestFrame();
  if (!frame) {
    return new Response("No frame available", { status: 503 });
  }

  return new Response(new Uint8Array(frame.buffer), {
    status: 200,
    headers: {
      "Content-Type": frame.mimeType,
      "Cache-Control": "no-cache, no-store",
    },
  });
}
