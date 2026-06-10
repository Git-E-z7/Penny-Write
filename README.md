
# Penny

**Penny** = **P**enning **E**nglish **N**ow with **N**ative **Y**ield

瞬間英作文ライティングアプリ。日本語文を提示し、ユーザーが英訳を入力、
LLMによる添削・正誤判定とヒント機能を提供する。

## Adding components

To add components to your app, run the following command at the root of your `web` app:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```
