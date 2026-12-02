export type LanguageId =
  | "python"
  | "cpp"
  | "java"
  | "javascript"
  | "typescript"
  | "go";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export type RoomRole = "HOST" | "PARTICIPANT";

export type KeybindingMode = "standard" | "vim" | "emacs";

export interface LanguageConfig {
  id: LanguageId;
  label: string;
  monacoLanguage: string;
  extension: string;
  judge0Id: number;
  pistonLanguage: string;
  pistonVersion: string;
  dockerImage: string;
  defaultTemplate: string;
}

export interface TestCaseDTO {
  id: string;
  problemId: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  explanation?: string | null;
  orderIndex: number;
}

export interface ProblemDTO {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  description: string;
  constraints: string;
  editorial?: string | null;
  hints: string[];
  starterCode: Record<LanguageId, string>;
  timeLimitMs: number;
  memoryLimitKb: number;
  isCustom?: boolean;
  testCases: TestCaseDTO[];
}

export type ExecutionStatus =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TIME_LIMIT_EXCEEDED"
  | "MEMORY_LIMIT_EXCEEDED"
  | "COMPILATION_ERROR"
  | "RUNTIME_ERROR"
  | "INTERNAL_ERROR"
  | "EXECUTED";

export interface ExecutionRequest {
  roomId: string;
  language: LanguageId;
  sourceCode: string;
  stdin?: string;
  problemId?: string;
  mode: "run" | "submit" | "custom";
  userName?: string;
}

export interface SingleRunOutput {
  status: ExecutionStatus;
  statusDescription: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  timeMs: number;
  memoryKb: number;
}

export interface TestCaseResult {
  testCaseId: string;
  orderIndex: number;
  isHidden: boolean;
  passed: boolean;
  status: ExecutionStatus;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  stderr: string;
  compileOutput: string;
  timeMs: number;
  memoryKb: number;
}

export interface ExecutionResponse {
  mode: "run" | "submit" | "custom";
  overallStatus: ExecutionStatus;
  passedCount: number;
  totalCount: number;
  maxTimeMs: number;
  maxMemoryKb: number;
  customOutput?: SingleRunOutput;
  results: TestCaseResult[];
  rateLimitRemaining?: number;
  provider: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: RoomRole;
  senderColor: string;
  content: string;
  timestamp: number;
}

export interface AwarenessUser {
  clientId: number;
  userId: string;
  name: string;
  color: string;
  role: RoomRole;
  activeTab: "code" | "whiteboard" | "visualizer";
  isLocked?: boolean;
}

export interface SnapshotEventDTO {
  id: string;
  roomId: string;
  timestamp: number;
  language: LanguageId;
  code: string;
  label?: string;
}
