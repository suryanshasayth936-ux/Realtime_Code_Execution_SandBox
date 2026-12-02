import type { LanguageId, SingleRunOutput } from "@codesync/shared";

export interface ProviderExecutionInput {
  language: LanguageId;
  sourceCode: string;
  stdin: string;
  timeLimitMs?: number;
  memoryLimitKb?: number;
}

/**
 * Abstract sandboxed code execution provider.
 * Swap between Judge0 CE, self-hosted Piston, or local Docker containers.
 */
export interface CodeExecutionProvider {
  readonly name: string;
  executeSingle(input: ProviderExecutionInput): Promise<SingleRunOutput>;
}
