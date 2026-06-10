import { z } from "zod"

export const WEAK_POINT_TAGS = [
  "article-usage",
  "preposition",
  "verb-tense",
  "subject-verb-agreement",
  "word-order",
  "word-choice",
  "spelling",
  "plural-singular",
  "countability",
  "pronoun",
  "conjunction",
  "punctuation",
] as const

// 代表解答のヒント用：語順を保った英単語/語句リスト
const hintTokenSchema = z.object({
  token: z.string().describe("英単語または語句（例: 'next month'）"),
  hintPriority: z
    .enum(["early", "late"])
    .describe("ヒントで先に開示するなら 'early'、後に開示するなら 'late'"),
})

// 代表解答のクリック用：日本語内容語 → 英語句の対応
const wordPairSchema = z.object({
  ja: z.string().describe("日本語の内容語（名詞・動詞・形容詞・副詞）"),
  en: z.string().describe("対応する英語句（複数語も可、例: 'next month'）"),
})

export const questionGenerationSchema = z.object({
  question_ja: z.string().describe("ユーザーが英訳すべき自然な日本語文（1文）"),
  model_answers: z
    .array(
      z.object({
        answer_en: z.string().describe("模範解答の英文"),
        is_primary: z
          .boolean()
          .describe("ヒント・クリック対象となる代表解答なら true"),
      })
    )
    .min(2)
    .max(3)
    .describe("最も一般的な解答を含む2〜3個。1つだけ is_primary=true"),
  // ↓ 代表解答(is_primary)に対応するヒント/クリック用データ
  primary_hint_tokens: z
    .array(hintTokenSchema)
    .describe(
      "代表解答の英文を語順通りに分解した英単語/語句リスト。句読点も1要素として必ず含める"
    ),
  primary_word_pairs: z
    .array(wordPairSchema)
    .describe(
      "代表解答における、日本語内容語と英語句の対応マップ。機能語(助詞・前置詞)は含めない"
    ),
})

// 採点スキーマは前回のまま
export const gradingSchema = z.object({
  rubric: z.object({
    grammar: z.object({
      score: z.number().int().min(0).max(35),
      comment_ja: z.string(),
    }),
    vocabulary: z.object({
      score: z.number().int().min(0).max(25),
      comment_ja: z.string(),
    }),
    naturalness: z.object({
      score: z.number().int().min(0).max(40),
      comment_ja: z.string(),
    }),
  }),
  rewritten_best_version: z.string(),
  explanation_ja: z.string(),
  weak_points_tags: z.array(z.enum(WEAK_POINT_TAGS)),
})

export type QuestionGeneration = z.infer<typeof questionGenerationSchema>
export type Grading = z.infer<typeof gradingSchema>
