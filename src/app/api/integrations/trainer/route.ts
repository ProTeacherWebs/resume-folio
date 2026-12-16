import { NextResponse } from "next/server";
import { z } from "zod";
import { sendGapToTrainer } from "@/lib/integrations/trainer-client";

const trainerRequestSchema = z.object({
  jobTitle: z
    .string()
    .trim()
    .min(2, "Укажите должность (минимум 2 символа)")
    .max(200),
  matchPercentage: z.number().min(0).max(100),
  missingSkills: z
    .array(z.string().trim().min(1))
    .min(1, "Укажите хотя бы один недостающий навык")
    .max(30),
  jobDescription: z
    .string()
    .trim()
    .min(10, "Добавьте описание вакансии (минимум 10 символов)")
    .max(12000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = trainerRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Некорректные данные для передачи в тренажёр",
        },
        { status: 400 }
      );
    }

    const result = await sendGapToTrainer(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Ошибка интеграции с AI-тренажёром",
      },
      { status: 500 }
    );
  }
}
