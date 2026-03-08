/**
 * Standalone bridge test server — serves test sunflower images on port 7001
 * so core_loop.py can poll them without Mentra glasses connected.
 *
 * Alternates between two images every 2 seconds to simulate scene changes.
 *
 * Usage:
 *   bun run test_bridge.ts
 *   # Then in another terminal:
 *   curl http://localhost:7001/status
 *   curl http://localhost:7001/photo --output frame.jpg
 *   # Or run core_loop.py:
 *   python core_loop.py --bridge http://localhost:7001
 */

import { Hono } from "hono";

const BRIDGE_PORT = parseInt(process.env.BRIDGE_PORT || "7001", 10);

const images = [
  Bun.file("test_sunflower.jpg"),
  Bun.file("test_sunflower_field.jpg"),
];

// Preload both images into memory
const buffers = await Promise.all(images.map((f) => f.arrayBuffer()));
console.log(
  `Loaded ${buffers.length} test images: ` +
    `${buffers.map((b) => `${(b.byteLength / 1024).toFixed(0)}KB`).join(", ")}`,
);

let frameCount = 0;

const app = new Hono();

app.get("/status", (c) => {
  return c.json({ status: "ok" });
});

app.get("/photo", (c) => {
  // Alternate between images every 2 seconds (at 2 FPS polling = every 4 frames)
  const index = Math.floor(Date.now() / 2000) % buffers.length;
  frameCount++;

  if (frameCount % 10 === 0) {
    console.log(
      `[bridge] Served ${frameCount} frames (current: image ${index + 1})`,
    );
  }

  return new Response(new Uint8Array(buffers[index]), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "no-cache, no-store",
    },
  });
});

Bun.serve({
  port: BRIDGE_PORT,
  fetch(request) {
    return app.fetch(request);
  },
});

console.log(`\nTest bridge server running at http://localhost:${BRIDGE_PORT}`);
console.log(`  GET /status → {"status":"ok"}`);
console.log(`  GET /photo  → alternating sunflower images\n`);
console.log(`To test with core_loop.py:`);
console.log(`  python core_loop.py --bridge http://localhost:${BRIDGE_PORT}\n`);
console.log(`Press Ctrl+C to stop.\n`);
