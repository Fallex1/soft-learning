import { z } from "zod";

export const flashcardSchema = z.object({
  front: z.string().trim().min(1),
  back: z.string().trim().min(1),
});

export const quizQuestionSchema = z
  .object({
    question: z.string().trim().min(1),
    options: z.array(z.string().trim().min(1)).min(2).max(6),
    correctIndex: z.number().int().min(0),
    explanation: z.string().trim().min(1),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "correctIndex di luar jangkauan options",
  });

export const aiResponseSchema = z.object({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  notes: z.string().trim().min(1),
  flashcards: z.array(flashcardSchema).min(1),
  quiz: z.array(quizQuestionSchema).min(1),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;
