import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui", "@penny/core", "@penny/db"],
  // kuromojiはサーバー側ネイティブ依存のためバンドルせず外部化する
  serverExternalPackages: ["kuromoji"],
}

export default nextConfig
