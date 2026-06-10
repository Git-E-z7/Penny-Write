import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core"

// ───────────────────────────────────────────
// questions: 問題（日本語文）
// ───────────────────────────────────────────
export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  // 将来ログインを足すための user_id。初期はNULL許容（匿名）
  userId: uuid("user_id"),
  // 追加：問題タイプ。初期は "text"、第3要件で "image" を追加予定
  questionType: text("question_type").default("text").notNull(),
  topic: text("topic").notNull(), // ユーザー入力トピック（20文字以内）
  questionJa: text("question_ja").notNull(), // 生成された日本語問題文
  // kuromojiで分割した日本語の単語配列（内容語/機能語タグ付き）
  // 例: [{ surface: "公園", pos: "content" }, { surface: "で", pos: "function" }]
  tokensJa: jsonb("tokens_ja").notNull(),
  difficulty: integer("difficulty").default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// ───────────────────────────────────────────
// model_answers: 模範解答（1問につき2〜3行）
// ───────────────────────────────────────────
export const modelAnswers = pgTable("model_answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: uuid("question_id")
    .notNull()
    .references(() => questions.id, { onDelete: "cascade" }),
  answerEn: text("answer_en").notNull(), // 模範解答（英文）
  answerNormalized: text("answer_normalized").notNull(), // 正規化版（即正解判定用）
  // ヒントの対象は代表解答1つに固定 → 代表フラグ
  isPrimary: boolean("is_primary").default(false).notNull(),
  // 単語対応マップ（代表解答のみ使用）。日本語内容語 → 英単語、内容語/機能語タグ
  // 例: { wordMap: [...], hintOrder: [...] }
  wordMapping: jsonb("word_mapping"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// ───────────────────────────────────────────
// submissions: ユーザーの回答と判定結果
// ───────────────────────────────────────────
export const submissions = pgTable("submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"), // 初期はNULL許容
  questionId: uuid("question_id")
    .notNull()
    .references(() => questions.id, { onDelete: "cascade" }),
  answerUser: text("answer_user").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  // LLM判定の場合のみ埋まる。完全一致正解時はNULL（LLM不使用のため）
  overallScore: integer("overall_score"),
  feedback: jsonb("feedback"), // grammar/vocabulary/naturalness/rewritten/explanation_ja/weak_points_tags
  hintCount: integer("hint_count").default(0).notNull(), // ヒント使用回数（第2要件の集計用）
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// ───────────────────────────────────────────
// users: 第2要件で本格使用。初期は最小限。
// ───────────────────────────────────────────
export const users = pgTable("users", {
  // SupabaseのAuthユーザーIDと一致させる想定（第2要件で有効化）
  id: uuid("id").primaryKey(),
  email: text("email"),
  displayName: text("display_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})
