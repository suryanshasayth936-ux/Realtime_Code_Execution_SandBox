import { PrismaClient } from "@prisma/client";
import type { Difficulty, LanguageId, ProblemDTO } from "@codesync/shared";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export * from "@prisma/client";

export function serializeProblem(
  p: {
    id: string;
    slug: string;
    title: string;
    difficulty: string;
    tagsJson: string;
    description: string;
    constraints: string;
    editorial: string | null;
    hintsJson: string;
    starterCodeJson: string;
    timeLimitMs: number;
    memoryLimitKb: number;
    isCustom: boolean;
    testCases?: {
      id: string;
      problemId: string;
      input: string;
      expectedOutput: string;
      isHidden: boolean;
      explanation: string | null;
      orderIndex: number;
    }[];
  },
  includeHidden = false
): ProblemDTO {
  const testCases = (p.testCases ?? [])
    .filter((tc) => includeHidden || !tc.isHidden)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty as Difficulty,
    tags: JSON.parse(p.tagsJson) as string[],
    description: p.description,
    constraints: p.constraints,
    editorial: p.editorial,
    hints: JSON.parse(p.hintsJson) as string[],
    starterCode: JSON.parse(p.starterCodeJson) as Record<LanguageId, string>,
    timeLimitMs: p.timeLimitMs,
    memoryLimitKb: p.memoryLimitKb,
    isCustom: p.isCustom,
    testCases,
  };
}
