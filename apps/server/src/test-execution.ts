import assert from "node:assert/strict";
import * as Y from "yjs";
import * as syncProtocol from "y-protocols/sync";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import WebSocket from "ws";
import { SlidingWindowRateLimiter } from "./execution/rate-limiter";
import { Judge0ExecutionProvider } from "./execution/judge0-provider";

const SERVER_HTTP = process.env.TEST_HTTP_URL || "http://localhost:4000";
const SERVER_WS = process.env.TEST_WS_URL || "ws://localhost:4000";

function connectYjsClient(roomId: string, doc: Y.Doc): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${SERVER_WS}/yjs/${roomId}`);
    ws.binaryType = "arraybuffer";

    doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin === ws) return;
      const enc = encoding.createEncoder();
      encoding.writeVarUint(enc, 0);
      syncProtocol.writeUpdate(enc, update);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(encoding.toUint8Array(enc));
      }
    });

    ws.on("message", (raw: ArrayBuffer) => {
      const dec = decoding.createDecoder(new Uint8Array(raw));
      const msgType = decoding.readVarUint(dec);
      if (msgType === 0) {
        const enc = encoding.createEncoder();
        encoding.writeVarUint(enc, 0);
        syncProtocol.readSyncMessage(dec, enc, doc, ws);
        if (encoding.length(enc) > 1 && ws.readyState === WebSocket.OPEN) {
          ws.send(encoding.toUint8Array(enc));
        }
      }
    });

    ws.on("open", () => {
      const enc = encoding.createEncoder();
      encoding.writeVarUint(enc, 0);
      syncProtocol.writeSyncStep1(enc, doc);
      ws.send(encoding.toUint8Array(enc));
      resolve(ws);
    });
    ws.on("error", reject);
  });
}

async function main() {
  console.log("1. Testing SlidingWindowRateLimiter (10 req / 60s)...");
  const limiter = new SlidingWindowRateLimiter(10, 60_000, "");
  for (let i = 0; i < 10; i++) {
    const r = await limiter.consume("test-room");
    assert.equal(r.allowed, true);
  }
  const blocked = await limiter.consume("test-room");
  assert.equal(blocked.allowed, false);
  console.log("   PASS: SlidingWindowRateLimiter enforces 10 req/min");

  console.log("2. Testing Judge0ExecutionProvider (Accepted, Syntax Error, Runtime Error, TLE)...");
  const provider = new Judge0ExecutionProvider();

  const okRes = await provider.executeSingle({
    language: "python",
    sourceCode: 'print("hello sandbox")',
    stdin: "",
  });
  assert.equal(okRes.status, "EXECUTED");
  assert.equal(okRes.stdout.trim(), "hello sandbox");
  console.log("   PASS: Python normal execution:", okRes.stdout.trim());

  const syntaxErr = await provider.executeSingle({
    language: "python",
    sourceCode: "def broken(:\n  pass",
    stdin: "",
  });
  assert.equal(syntaxErr.status, "RUNTIME_ERROR");
  assert.ok(syntaxErr.stderr.includes("SyntaxError"), `Expected SyntaxError, got: ${syntaxErr.stderr}`);
  console.log("   PASS: Python syntax error caught cleanly");

  const cppCompileErr = await provider.executeSingle({
    language: "cpp",
    sourceCode: "int main() { undeclared_var = 5; return 0; }",
    stdin: "",
  });
  assert.equal(cppCompileErr.status, "COMPILATION_ERROR");
  assert.ok(cppCompileErr.compileOutput.length > 0);
  console.log("   PASS: C++ compilation error caught cleanly");

  const tleRes = await provider.executeSingle({
    language: "python",
    sourceCode: "while True:\n    pass",
    stdin: "",
    timeLimitMs: 2000,
  });
  assert.equal(tleRes.status, "TIME_LIMIT_EXCEEDED");
  console.log("   PASS: Infinite loop terminated with TIME_LIMIT_EXCEEDED");

  // Live Server Integration checks if server is running
  const health = await fetch(`${SERVER_HTTP}/health`).catch(() => null);
  if (health?.ok) {
    console.log("3. Testing live server Room + Two Sum Submit + Yjs CRDT sync...");
    const roomRes = await fetch(`${SERVER_HTTP}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Verification Room", language: "python" }),
    });
    const roomData = (await roomRes.json()) as { roomId: string; activeProblemId: string };
    assert.ok(roomData.roomId);

    // Concurrent Yjs sync across 2 clients
    const docA = new Y.Doc();
    const docB = new Y.Doc();
    const wsA = await connectYjsClient(roomData.roomId, docA);
    const wsB = await connectYjsClient(roomData.roomId, docB);

    await new Promise((r) => setTimeout(r, 300));
    docA.getText("monaco").insert(0, "def solve():\n");
    docB.getText("monaco").insert(docB.getText("monaco").length, "    return 42\n");
    await new Promise((r) => setTimeout(r, 500));

    assert.equal(docA.getText("monaco").toString(), docB.getText("monaco").toString());
    assert.ok(docA.getText("monaco").toString().includes("def solve():"));
    assert.ok(docA.getText("monaco").toString().includes("return 42"));
    console.log("   PASS: Concurrent Yjs CRDT edits converged cleanly across 2 clients");

    wsA.close();
    wsB.close();

    // Submit Two Sum solution against sample + hidden test cases
    const twoSumCode = `import json, sys
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []
lines = sys.stdin.read().strip().splitlines()
print(json.dumps(two_sum(json.loads(lines[0]), int(lines[1])), separators=(",", ":")))
`;
    const execRes = await fetch(`${SERVER_HTTP}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId: roomData.roomId,
        language: "python",
        sourceCode: twoSumCode,
        problemId: roomData.activeProblemId,
        mode: "submit",
        userName: "Verifier",
      }),
    });
    const execJson = (await execRes.json()) as {
      overallStatus: string;
      passedCount: number;
      totalCount: number;
    };
    assert.equal(execJson.overallStatus, "ACCEPTED");
    assert.equal(execJson.passedCount, execJson.totalCount);
    console.log(`   PASS: Two Sum Submit passed ${execJson.passedCount}/${execJson.totalCount} test cases`);
  } else {
    console.log("3. Skipping live server tests (server not running on", SERVER_HTTP, ")");
  }

  console.log("ALL VERIFICATION CHECKS PASSED!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
