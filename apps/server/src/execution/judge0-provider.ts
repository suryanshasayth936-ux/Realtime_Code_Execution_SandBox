import { LANGUAGES, type ExecutionStatus, type SingleRunOutput } from "@codesync/shared";
import type { CodeExecutionProvider, ProviderExecutionInput } from "./types";

interface Judge0Response {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null;
  memory: number | null;
  status: {
    id: number;
    description: string;
  };
}

function mapJudge0Status(statusId: number, stderr: string | null): ExecutionStatus {
  // Judge0 status IDs:
  // 3: Accepted
  // 5: Time Limit Exceeded
  // 6: Compilation Error
  // 7-12: Runtime Error (SIGSEGV, SIGXFSZ, SIGFPE, SIGABRT, NZEC, Other)
  // 13-14: Internal / Exec Format Error
  if (statusId === 3) return "EXECUTED";
  if (statusId === 5) return "TIME_LIMIT_EXCEEDED";
  if (statusId === 6) return "COMPILATION_ERROR";
  if (statusId >= 7 && statusId <= 12) {
    if (stderr && /memory|MemoryError|std::bad_alloc|OutOfMemoryError/i.test(stderr)) {
      return "MEMORY_LIMIT_EXCEEDED";
    }
    return "RUNTIME_ERROR";
  }
  return "INTERNAL_ERROR";
}

export class Judge0ExecutionProvider implements CodeExecutionProvider {
  readonly name = "judge0-ce";
  private readonly baseUrl: string;
  private readonly apiKey?: string;

  constructor(
    baseUrl = process.env.JUDGE0_API_URL || "https://ce.judge0.com",
    apiKey = process.env.JUDGE0_API_KEY
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.apiKey = apiKey && apiKey.toLowerCase() !== "none" ? apiKey : undefined;
  }

  async executeSingle(input: ProviderExecutionInput): Promise<SingleRunOutput> {
    const lang = LANGUAGES[input.language];
    const cpuSeconds = Math.max(1, Math.min(5, Math.ceil((input.timeLimitMs ?? 5000) / 1000)));
    const memoryKb = Math.min(262144, input.memoryLimitKb ?? 262144);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.apiKey) {
      headers["X-RapidAPI-Key"] = this.apiKey;
    }

    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch(
        `${this.baseUrl}/submissions?base64_encoded=false&wait=true`,
        {
          method: "POST",
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            language_id: lang.judge0Id,
            source_code: input.sourceCode,
            stdin: input.stdin,
            cpu_time_limit: cpuSeconds,
            wall_time_limit: cpuSeconds + 2,
            memory_limit: memoryKb,
            max_processes_and_or_threads: 30,
            enable_network: false,
          }),
        }
      );

      if (!response.ok) {
        const text = await response.text();
        return {
          status: "INTERNAL_ERROR",
          statusDescription: `Judge0 HTTP ${response.status}`,
          stdout: "",
          stderr: text.slice(0, 1000),
          compileOutput: "",
          timeMs: 0,
          memoryKb: 0,
        };
      }

      const data = (await response.json()) as Judge0Response;
      const status = mapJudge0Status(data.status?.id ?? 13, data.stderr);
      const timeMs = data.time ? Math.round(parseFloat(data.time) * 1000) : 0;

      return {
        status,
        statusDescription: data.status?.description ?? "Unknown",
        stdout: data.stdout ?? "",
        stderr: data.stderr ?? data.message ?? "",
        compileOutput: data.compile_output ?? "",
        timeMs: Number.isFinite(timeMs) ? timeMs : 0,
        memoryKb: data.memory ?? 0,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Execution request failed";
      return {
        status: "INTERNAL_ERROR",
        statusDescription: "Execution Service Error",
        stdout: "",
        stderr: message,
        compileOutput: "",
        timeMs: 0,
        memoryKb: 0,
      };
    } finally {
      clearTimeout(timeoutHandle);
    }
  }
}
