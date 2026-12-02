import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { LANGUAGES, type LanguageId, type SingleRunOutput } from "@codesync/shared";
import type { CodeExecutionProvider, ProviderExecutionInput } from "./types";

function buildContainerCommand(language: LanguageId): { fileName: string; cmd: string } {
  switch (language) {
    case "python":
      return { fileName: "main.py", cmd: "python3 /workspace/main.py" };
    case "javascript":
      return { fileName: "main.js", cmd: "node /workspace/main.js" };
    case "typescript":
      return {
        fileName: "main.ts",
        cmd: "node --experimental-strip-types /workspace/main.ts",
      };
    case "cpp":
      return {
        fileName: "main.cpp",
        cmd: "g++ -std=c++20 -O2 /workspace/main.cpp -o /tmp/a.out && /tmp/a.out",
      };
    case "java":
      return {
        fileName: "Main.java",
        cmd: "javac -d /tmp /workspace/Main.java && java -cp /tmp Main",
      };
    case "go":
      return {
        fileName: "main.go",
        cmd: "GOCACHE=/tmp/gocache go run /workspace/main.go",
      };
  }
}

/**
 * Ephemeral, network-disabled, resource-capped Docker sandbox execution provider.
 * Requires Docker daemon running locally (`EXECUTION_PROVIDER=docker`).
 */
export class DockerExecutionProvider implements CodeExecutionProvider {
  readonly name = "docker-sandbox";

  async executeSingle(input: ProviderExecutionInput): Promise<SingleRunOutput> {
    const lang = LANGUAGES[input.language];
    const { fileName, cmd } = buildContainerCommand(input.language);
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "codesync-run-"));
    const containerName = `codesync-${crypto.randomUUID().slice(0, 12)}`;
    const timeoutMs = Math.min(5000, input.timeLimitMs ?? 5000);

    try {
      await fs.writeFile(path.join(tmpDir, fileName), input.sourceCode, "utf8");
      const start = Date.now();

      const args = [
        "run",
        "--rm",
        "-i",
        "--name",
        containerName,
        "--network=none",
        "--memory=256m",
        "--memory-swap=256m",
        "--cpus=0.5",
        "--pids-limit=32",
        "--read-only",
        "--tmpfs",
        "/tmp:rw,exec,nosuid,size=64m",
        "-v",
        `${tmpDir}:/workspace:ro`,
        lang.dockerImage,
        "sh",
        "-c",
        cmd,
      ];

      const result = await new Promise<{
        code: number | null;
        stdout: string;
        stderr: string;
        timedOut: boolean;
      }>((resolve) => {
        const child = spawn("docker", args, { stdio: ["pipe", "pipe", "pipe"] });
        let stdout = "";
        let stderr = "";
        let timedOut = false;

        const timer = setTimeout(() => {
          timedOut = true;
          spawn("docker", ["rm", "-f", containerName]);
          child.kill("SIGKILL");
        }, timeoutMs);

        child.stdout.on("data", (d) => {
          if (stdout.length < 65536) stdout += d.toString();
        });
        child.stderr.on("data", (d) => {
          if (stderr.length < 65536) stderr += d.toString();
        });

        child.stdin.write(input.stdin);
        child.stdin.end();

        child.on("close", (code) => {
          clearTimeout(timer);
          resolve({ code, stdout, stderr, timedOut });
        });
        child.on("error", (err) => {
          clearTimeout(timer);
          resolve({ code: 1, stdout, stderr: err.message, timedOut: false });
        });
      });

      const elapsed = Date.now() - start;

      if (result.timedOut) {
        return {
          status: "TIME_LIMIT_EXCEEDED",
          statusDescription: "Time Limit Exceeded (5s)",
          stdout: result.stdout,
          stderr: result.stderr || "Container killed after exceeding 5s wall-clock timeout.",
          compileOutput: "",
          timeMs: timeoutMs,
          memoryKb: 0,
        };
      }

      if (result.code === 137) {
        return {
          status: "MEMORY_LIMIT_EXCEEDED",
          statusDescription: "Memory Limit Exceeded (256MB)",
          stdout: result.stdout,
          stderr: result.stderr || "Process killed (OOM / SIGKILL).",
          compileOutput: "",
          timeMs: elapsed,
          memoryKb: 262144,
        };
      }

      if (result.code !== 0) {
        return {
          status: "RUNTIME_ERROR",
          statusDescription: `Exited with code ${result.code}`,
          stdout: result.stdout,
          stderr: result.stderr,
          compileOutput: "",
          timeMs: elapsed,
          memoryKb: 0,
        };
      }

      return {
        status: "EXECUTED",
        statusDescription: "Executed",
        stdout: result.stdout,
        stderr: result.stderr,
        compileOutput: "",
        timeMs: elapsed,
        memoryKb: 0,
      };
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
