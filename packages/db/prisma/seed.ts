import { PrismaClient } from "@prisma/client";
import { SEED_PROBLEMS } from "./problems-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding DSA Problem Bank...");

  for (const problem of SEED_PROBLEMS) {
    const existing = await prisma.problem.findUnique({
      where: { slug: problem.slug },
    });

    if (existing) {
      await prisma.testCase.deleteMany({ where: { problemId: existing.id } });
      await prisma.problem.update({
        where: { id: existing.id },
        data: {
          title: problem.title,
          difficulty: problem.difficulty,
          tagsJson: JSON.stringify(problem.tags),
          description: problem.description,
          constraints: problem.constraints,
          editorial: problem.editorial,
          hintsJson: JSON.stringify(problem.hints),
          starterCodeJson: JSON.stringify(problem.starterCode),
          testCases: {
            create: problem.testCases.map((tc, idx) => ({
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              isHidden: tc.isHidden,
              explanation: tc.explanation ?? null,
              orderIndex: idx,
            })),
          },
        },
      });
    } else {
      await prisma.problem.create({
        data: {
          slug: problem.slug,
          title: problem.title,
          difficulty: problem.difficulty,
          tagsJson: JSON.stringify(problem.tags),
          description: problem.description,
          constraints: problem.constraints,
          editorial: problem.editorial,
          hintsJson: JSON.stringify(problem.hints),
          starterCodeJson: JSON.stringify(problem.starterCode),
          testCases: {
            create: problem.testCases.map((tc, idx) => ({
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              isHidden: tc.isHidden,
              explanation: tc.explanation ?? null,
              orderIndex: idx,
            })),
          },
        },
      });
    }
  }

  console.log(`Seeded ${SEED_PROBLEMS.length} DSA problems.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
