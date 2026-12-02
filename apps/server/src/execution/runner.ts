import { prisma } from "@codesync/db";
import type {
  ExecutionRequest,
  ExecutionResponse,
  ExecutionStatus,
  TestCaseResult,
} from "@codesync/shared";
import { DockerExecutionProvider } from "./docker-provider";
import { Judge0ExecutionProvider } from "./judge0-provider";
import { PistonExecutionProvider } from "./piston-provider";
import type { CodeExecutionProvider } from "./types";

export function createExecutionProvider(): CodeExecutionProvider {
  const kind = (process.env.EXECUTION_PROVIDER || "judge0").toLowerCase();
  if (kind === "docker") return new DockerExecutionProvider();
  if (kind === "piston") return new PistonExecutionProvider();
  return new Judge0ExecutionProvider();
}

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export async function runExecution(
  req: ExecutionRequest,
  provider: CodeExecutionProvider,
  rateLimitRemaining?: number
): Promise<ExecutionResponse> {
  if (req.mode === "custom" || !req.problemId) {
    const out = await provider.executeSingle({
      language: req.language,
      sourceCode: req.sourceCode,
      stdin: req.stdin ?? "",
      timeLimitMs: 5000,
      memoryLimitKb: 262144,
    });

    return {
      mode: "custom",
      overallStatus: out.status,
      passedCount: out.status === "EXECUTED" ? 1 : 0,
      totalCount: 1,
      maxTimeMs: out.timeMs,
      maxMemoryKb: out.memoryKb,
      customOutput: out,
      results: [],
      rateLimitRemaining,
      provider: provider.name,
    };
  }

  const problem = await prisma.problem.findUnique({
    where: { id: req.problemId },
    include: {
      testCases: {
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!problem) {
    throw new Error("Problem not found");
  }

  const cases =
    req.mode === "submit"
      ? problem.testCases
      : problem.testCases.filter((tc) => !tc.isHidden);

  if (cases.length === 0) {
    const out = await provider.executeSingle({
      language: req.language,
      sourceCode: req.sourceCode,
      stdin: req.stdin ?? "",
      timeLimitMs: problem.timeLimitMs,
      memoryLimitKb: problem.memoryLimitKb,
    });
    return {
      mode: req.mode,
      overallStatus: out.status,
      passedCount: out.status === "EXECUTED" ? 1 : 0,
      totalCount: 1,
      maxTimeMs: out.timeMs,
      maxMemoryKb: out.memoryKb,
      customOutput: out,
      results: [],
      rateLimitRemaining,
      provider: provider.name,
    };
  }

  const results: TestCaseResult[] = [];
  let passedCount = 0;
  let maxTimeMs = 0;
  let maxMemoryKb = 0;
  let firstFailureStatus: ExecutionStatus | null = null;
  let compileErrorResult: { compileOutput: string; stderr: string } | null = null;

  for (const tc of cases) {
    if (compileErrorResult) {
      results.push({
        testCaseId: tc.id,
        orderIndex: tc.orderIndex,
        isHidden: tc.isHidden,
        passed: false,
        status: "COMPILATION_ERROR",
        input: tc.isHidden ? "[Hidden]" : tc.input,
        expectedOutput: tc.isHidden ? "[Hidden]" : tc.expectedOutput,
        actualOutput: "",
        stderr: compileErrorResult.stderr,
        compileOutput: compileErrorResult.compileOutput,
        timeMs: 0,
        memoryKb: 0,
      });
      continue;
    }

    const out = await provider.executeSingle({
      language: req.language,
      sourceCode: req.sourceCode,
      stdin: tc.input,
      timeLimitMs: problem.timeLimitMs,
      memoryLimitKb: problem.memoryLimitKb,
    });

    maxTimeMs = Math.max(maxTimeMs, out.timeMs);
    maxMemoryKb = Math.max(maxMemoryKb, out.memoryKb);

    const expectedNorm = normalizeOutput(tc.expectedOutput);
    const actualNorm = normalizeOutput(out.stdout);
    const passed = out.status === "EXECUTED" && expectedNorm === actualNorm;

    let caseStatus: ExecutionStatus;
    if (passed) {
      caseStatus = "ACCEPTED";
      passedCount++;
    } else if (out.status === "EXECUTED") {
      caseStatus = "WRONG_ANSWER";
    } else {
      caseStatus = out.status;
    }

    if (!passed && !firstFailureStatus) {
      firstFailureStatus = caseStatus;
    }

    if (out.status === "COMPILATION_ERROR") {
      compileErrorResult = {
        compileOutput: out.compileOutput,
        stderr: out.stderr,
      };
    }

    results.push({
      testCaseId: tc.id,
      orderIndex: tc.orderIndex,
      isHidden: tc.isHidden,
      passed,
      status: caseStatus,
      input: tc.isHidden ? "[Hidden]" : tc.input,
      expectedOutput: tc.isHidden ? "[Hidden]" : tc.expectedOutput,
      actualOutput: tc.isHidden ? "[Hidden]" : out.stdout,
      stderr: out.stderr,
      compileOutput: out.compileOutput,
      timeMs: out.timeMs,
      memoryKb: out.memoryKb,
    });
  }

  const overallStatus: ExecutionStatus =
    passedCount === cases.length
      ? "ACCEPTED"
      : firstFailureStatus ?? "WRONG_ANSWER";

  // Persist submission record if room exists
  if (req.mode === "submit" && req.roomId) {
    const roomExists = await prisma.room.findUnique({
      where: { id: req.roomId },
      select: { id: true },
    });
    if (roomExists) {
      await prisma.submission.create({
        data: {
          roomId: req.roomId,
          problemId: problem.id,
          userName: req.userName || "Anonymous",
          language: req.language,
          code: req.sourceCode,
          status: overallStatus,
          passedCount,
          totalCount: cases.length,
          runtimeMs: maxTimeMs,
          memoryKb: maxMemoryKb,
          resultsJson: JSON.stringify(results),
        },
      });
    }
  }

  return {
    mode: req.mode,
    overallStatus,
    passedCount,
    totalCount: cases.length,
    maxTimeMs,
    maxMemoryKb,
    results,
    rateLimitRemaining,
    provider: provider.name,
  };
}
