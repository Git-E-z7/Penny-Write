"use client"

import { useState } from "react"
import { generateQuestion } from "@/actions/generate-question"

export default function TestPage() {
  const [topic, setTopic] = useState("旅行")
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await generateQuestion(topic)
      setResult(res)
    } catch (e: any) {
      setError(e.message ?? String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ padding: 32, fontFamily: "sans-serif" }}>
      <h1>問題生成テスト</h1>
      <input
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        style={{ border: "1px solid #ccc", padding: 8, marginRight: 8 }}
      />
      <button
        onClick={handleGenerate}
        disabled={loading}
        style={{ padding: "8px 16px" }}
      >
        {loading ? "生成中..." : "問題を生成"}
      </button>

      {error && (
        <pre style={{ color: "red", marginTop: 16 }}>エラー: {error}</pre>
      )}
      {result && (
        <pre style={{ marginTop: 16, background: "#f5f5f5", padding: 16 }}>
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  )
}
