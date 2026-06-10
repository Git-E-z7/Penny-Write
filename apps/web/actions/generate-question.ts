"use server"

import { generateText, Output } from "ai"
import { google } from "@ai-sdk/google"
import kuromoji from "kuromoji"
import { questionGenerationSchema } from "@penny/core/schemas"
import { db, schema } from "@penny/db"

let tokenizerPromise: Promise<any> | null = null
function getTokenizer() {
  if (!tokenizerPromise) {
    tokenizerPromise = new Promise((resolve, reject) => {
      kuromoji
        .builder({ dicPath: "node_modules/kuromoji/dict" })
        .build((err, tokenizer) => (err ? reject(err) : resolve(tokenizer)))
    })
  }
  return tokenizerPromise
}

function classifyPos(pos: string): "content" | "function" {
  if (["名詞", "動詞", "形容詞", "副詞"].includes(pos)) return "content"
  return "function"
}

export async function generateQuestion(topic: string) {
  const { output } = await generateText({
    model: google("gemini-2.5-flash-lite"),
    output: Output.object({ schema: questionGenerationSchema }),
    prompt: `あなたは英作文の問題作成者です。トピック「${topic}」に沿った、日本語1文の英訳問題を作ってください。

要件：
1. 日常的で自然な日本語文を1つ作る。
2. その最も一般的な英訳を含む2〜3個の模範解答を出す。最も標準的なものを1つだけ is_primary=true にする。
3. 代表解答(is_primary)の英文を、語順通りに英単語/語句へ分解し primary_hint_tokens に入れる。各要素に hintPriority を付ける：
   - hintPriority="early"（先に開示する語）に分類するもの：
     冠詞(a, an, the)、前置詞(to, in, at, on, for, with...)、be動詞(am, is, are, was, were)、
     助動詞(will, can, would, should, do, does, did, have...)、接続詞(and, but, or, because...)、句読点(. , ? !)
   - hintPriority="late"（後に開示する語）に分類するもの：
     名詞、一般動詞、形容詞、副詞、代名詞(I, you, he, she, it, we, they, this, that...)
   - 重要：代名詞は必ず "late" にすること。句読点は必ず1要素として含め "early" にすること。要素を省略しないこと。
   - "next month" のように意味的にまとまる語句は1要素にしてよい。
4. 代表解答における日本語内容語と英語句の対応を primary_word_pairs に入れる。助詞・前置詞などの機能語は含めない。`,
  })

  const tokenizer = await getTokenizer()
  const tokens = tokenizer.tokenize(output.question_ja).map((t: any) => ({
    surface: t.surface_form,
    pos: classifyPos(t.pos),
  }))

  const normalize = (s: string) =>
    s.trim().toLowerCase().replace(/\s+/g, " ").normalize("NFKC")

  const [question] = await db
    .insert(schema.questions)
    .values({
      topic,
      questionJa: output.question_ja,
      tokensJa: tokens,
    })
    .returning()

  // 模範解答を保存。代表解答(is_primary)にだけ wordMapping を持たせる
  await db.insert(schema.modelAnswers).values(
    output.model_answers.map((a) => ({
      questionId: question.id,
      answerEn: a.answer_en,
      answerNormalized: normalize(a.answer_en),
      isPrimary: a.is_primary,
      wordMapping: a.is_primary
        ? {
            hintTokens: output.primary_hint_tokens, // ヒント用（語順付き）
            wordPairs: output.primary_word_pairs, // クリック用（日英対応）
          }
        : null,
    }))
  )

  return {
    questionId: question.id,
    questionJa: output.question_ja,
    tokens,
    primaryHintTokens: output.primary_hint_tokens,
    primaryWordPairs: output.primary_word_pairs,
  }
}
