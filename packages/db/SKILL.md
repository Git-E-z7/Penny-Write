# SKILL: Supabase × drizzle-kit スキーマ管理マニュアル

このファイルは **Supabase + drizzle-kit** 環境でのスキーマ変更手順をまとめたマニュアルです。
AIエージェントはこのファイルを参照して作業を行ってください。

---

## ⚠️ 重要な既知の制限

### `drizzle-kit push` は使用不可

`drizzle-kit push` はSupabaseに対してハング（無限スピン）します。

**原因：** `drizzle-kit push` は接続後に `information_schema` を全テーブルに対してクエリしますが、
Supabase の `pg_catalog` や拡張スキーマに多数のオブジェクトがあるため、スキーマ取得でタイムアウトします。

**→ 代わりに `generate` → SQL Editor で手動実行 の運用を使うこと。**

---

## 📁 現在の設定ファイルの状態

### `drizzle.config.ts`（必須設定）

```ts
export default defineConfig({
  schema: "./src/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
    ssl: "require",          // ← Supabase 接続に必須。削除しないこと
  },
  schemaFilter: ["public"], // ← Supabase の内部スキーマを除外。削除しないこと
})
```

- `ssl: "require"` — Supabase はSSL必須。ないと接続エラー。
- `schemaFilter: ["public"]` — Supabase の `realtime` 等の内部スキーマが drizzle-kit のバグを踏むため、`public` のみを対象にしている。

### `node_modules/.pnpm/drizzle-kit@0.30.6/.../bin.cjs` に適用済みパッチ

**drizzle-kit v0.30.6 のバグ修正パッチが2箇所手動で適用されています：**

1. **URLモードの `ssl` フィールド欠落バグ（行10904-10918）**
   - `url` + `ssl` の組み合わせがスキーマバリデーションで弾かれていた
   - `url` モードのバリデーションスキーマに `ssl` フィールドを追加済み

2. **`postgres.js` ドライバーのSSL文字列変換バグ（行78389）**
   - `ssl: "require"` の文字列がそのまま `postgres.js` に渡されていたが、
     `postgres.js` は `ssl: { rejectUnauthorized: false }` オブジェクトを期待するため変換を追加済み

> ✅ **このパッチは `pnpm patch` で永続化済みです。**
> プロジェクトルートの `patches/drizzle-kit@0.30.6.patch` に保存され、
> `pnpm-workspace.yaml` の `patchedDependencies` に登録されているため、
> `pnpm install` を実行しても**自動的に再適用されます**。
>
> ⚠️ ただし `drizzle-kit` を **別バージョンに更新した場合** はパッチが無効になります。
> その場合は「トラブルシューティング」セクションを参照してください。

---

## ✅ 標準的な運用フロー

### カラムを1列追加したいとき

#### Step 1: `src/schema.ts` を編集

```ts
// 例：questions テーブルに difficulty_label カラムを追加
export const questions = pgTable("questions", {
  // ... 既存フィールド ...
  difficultyLabel: text("difficulty_label").default("normal").notNull(), // ← 追加
})
```

#### Step 2: マイグレーション SQL を生成

```bash
# packages/db ディレクトリで実行
cd packages/db
npx drizzle-kit generate
```

`drizzle/` フォルダに新しい SQL ファイル（例: `0001_xxxx.sql`）が生成されます。

#### Step 3: 生成された SQL を確認

```bash
# 例: drizzle/0001_add_difficulty_label.sql の内容
ALTER TABLE "questions" ADD COLUMN "difficulty_label" text NOT NULL DEFAULT 'normal';
```

#### Step 4: Supabase SQL Editor で実行

1. [Supabase ダッシュボード](https://supabase.com/dashboard) を開く
2. 対象プロジェクト → **SQL Editor** → **New query**
3. 生成された SQL の内容を貼り付けて **Run (Ctrl+Enter)**

---

## 🆘 トラブルシューティング

### `drizzle-kit generate` でエラーが出る場合

#### エラー: `ssl` フィールドが認識されない

症状：
```
ZodError: Unrecognized key(s) in object: 'ssl'
```

原因：`bin.cjs` のパッチが消えています（`pnpm install` 後など）。

対処：以下のパッチを `bin.cjs` に手動で再適用します。

**パッチ1（URLモードのssl対応）**
`bin.cjs` の `postgresCredentials` 定義でURLモードのオブジェクト（`url: stringType()`を含む方）を探し、`ssl` フィールドを追加：

```js
// 変更前
objectType({
  driver: undefinedType(),
  url: stringType().min(1),
}).transform(...)

// 変更後
objectType({
  driver: undefinedType(),
  url: stringType().min(1),
  ssl: unionType([
    literalType("require"),
    literalType("allow"),
    literalType("prefer"),
    literalType("verify-full"),
    booleanType(),
    objectType({}).passthrough()
  ]).optional()
}).transform(...)
```

**パッチ2（postgres.jsドライバーのSSL変換）**
`bin.cjs` でpostgresドライバーのclientを作っている行を探して変更：

```js
// 変更前
const client = "url" in credentials2
  ? postgres.default(credentials2.url, { max: 1, ssl: credentials2.ssl || void 0 })
  : postgres.default({ ...credentials2, max: 1 });

// 変更後
const sslOpt = credentials2.ssl === "prefer" || credentials2.ssl === "require" || credentials2.ssl === "allow"
  ? { rejectUnauthorized: false }
  : credentials2.ssl === "verify-full" ? {} : credentials2.ssl || void 0;
const client = "url" in credentials2
  ? postgres.default(credentials2.url, { max: 1, ssl: sslOpt })
  : postgres.default({ ...credentials2, max: 1 });
```

### テーブルがすでに存在するエラー（SQL Editorで）

症状：
```
ERROR: 42P07: relation "xxx" already exists
```

原因：テーブルはすでに作成済みです。実行不要です。
差分カラムの追加のみ必要な場合は `ALTER TABLE` 文だけを実行してください。

### `drizzle-kit push` がハングする場合

これは既知の問題です。**`push` は使用しないでください。**
`generate` → SQL Editor 手動実行 のフローを使用してください。

---

## 📝 環境変数

`packages/db/.env` に Supabase の接続文字列が設定されています：

```
DATABASE_URL="postgresql://..."
```

> ⚠️ このファイルに実際の認証情報が含まれているため、`.gitignore` に追加されていることを確認してください。
