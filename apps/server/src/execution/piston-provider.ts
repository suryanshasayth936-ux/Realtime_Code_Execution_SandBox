import { LANGUAGES, type SingleRunOutput } from "@codesync/shared";
import type { CodeExecutionProvider, ProviderExecutionInput } from "./types";

interface PistonResponse {
  compile?: { stdout: string; stderr: string; code: number; signal: string | null };
  run: { stdout: string; stderr: string; code: number; signal: string | null };
}

export class PistonExecutionProvider implements CodeExecutionProvider {
  readonly name = "piston";
  private readonly baseUrl: string;

  constructor(baseUrl = process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston") {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async executeSingle(input: ProviderExecutionInput): Promise<SingleRunOutput> {
    const lang = LANGUAGES[input.language];
    const start = Date.now();

    const response = await fetch(`${this.baseUrl}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: lang.pistonLanguage,
        version: lang.pistonVersion,
        files: [{ name: `main.${lang.extension}`, content: input.sourceCode }],
        stdin: input.stdin,
        run_timeout: Math.min(5000, input.timeLimitMs ?? 5000),
        compile_memory_limit: 268435456,
        run_memory_limit: 268435456,
      }),
    });

    const elapsed = Date.now() - start;

    if (!response.ok) {
      const text = await response.text();
      return {
        status: "INTERNAL_ERROR",
        statusDescription: `Piston HTTP ${response.status}`,
        stdout: "",
        stderr: text.slice(0, 1000),
        compileOutput: "",
        timeMs: elapsed,
        memoryKb: 0,
      };
    }

    const data = (await response.json()) as PistonResponse;
    if (data.compile && data.compile.code !== 0) {
      return {
        status: "COMPILATION_ERROR",
        statusDescription: "Compilation Error",
        stdout: data.compile.stdout || "",
        stderr: "",
        compileOutput: data.compile.stderr || "Compilation failed",
        timeMs: elapsed,
        memoryKb: 0,
      };
    }

    if (data.run.signal === "SIGKILL" || data.run.signal === "SIGTERM") {
      return {
        status: "TIME_LIMIT_EXCEEDED",
        statusDescription: "Time Limit Exceeded",
        stdout: data.run.stdout || "",
        stderr: data.run.stderr || "Execution timed out",
        compileOutput: "",
        timeMs: input.timeLimitMs ?? 5000,
        memoryKb: 0,
      };
    }

    if (data.run.code !== 0) {
      return {
        status: "RUNTIME_ERROR",
        statusDescription: `Runtime Error (exit ${data.run.code})`,
        stdout: data.run.stdout || "",
        stderr: data.run.stderr || "",
        compileOutput: "",
        timeMs: elapsed,
        memoryKb: 0,
      };
    }

    return {
      status: "EXECUTED",
      statusDescription: "Executed",
      stdout: data.run.stdout || "",
      stderr: data.run.stderr || "",
      compileOutput: "",
      timeMs: elapsed,
      memoryKb: 0,
    };
  }
}
