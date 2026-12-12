import { beforeEach, describe, expect, it } from "vitest"
import {
  MAX_MESSAGES,
  STORAGE_KEY,
  loadStoredChat,
  persistChat,
  type ChatMessage,
} from "./chatStorage"

function message(index: number): ChatMessage {
  return {
    id: `msg-${index}`,
    content: `content ${index}`,
    role: index % 2 === 0 ? "user" : "bot",
    timestamp: new Date(2026, 0, 1, 0, 0, index),
  }
}

beforeEach(() => {
  localStorage.clear()
})

describe("loadStoredChat", () => {
  it("starts clean when nothing is stored", () => {
    expect(loadStoredChat()).toEqual({ conversationId: null, messages: [] })
  })

  it("round-trips messages and the conversation id", () => {
    const messages = [message(1), message(2)]
    persistChat("conv-1", messages)

    const restored = loadStoredChat()

    expect(restored.conversationId).toBe("conv-1")
    expect(restored.messages).toEqual(messages)
    expect(restored.messages[0].timestamp).toBeInstanceOf(Date)
  })

  it("starts clean on corrupt JSON", () => {
    localStorage.setItem(STORAGE_KEY, "{not json")
    expect(loadStoredChat()).toEqual({ conversationId: null, messages: [] })
  })

  it("drops messages with a wrong role or unparseable timestamp", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        conversationId: "conv-1",
        messages: [
          {
            id: "ok",
            content: "hi",
            role: "user",
            timestamp: "2026-01-01T00:00:00.000Z",
          },
          {
            id: "bad-role",
            content: "hi",
            role: "assistant",
            timestamp: "2026-01-01T00:00:00.000Z",
          },
          {
            id: "bad-time",
            content: "hi",
            role: "bot",
            timestamp: "not a date",
          },
          { id: "bad-content", content: 42, role: "user", timestamp: "nope" },
        ],
      })
    )

    const restored = loadStoredChat()

    expect(restored.messages.map((m) => m.id)).toEqual(["ok"])
  })

  it("keeps only the last 50 messages", () => {
    const messages = Array.from({ length: MAX_MESSAGES + 10 }, (_, i) =>
      message(i)
    )
    persistChat(null, messages)

    const restored = loadStoredChat()

    expect(restored.messages).toHaveLength(MAX_MESSAGES)
    expect(restored.messages[0].id).toBe("msg-10")
    expect(restored.messages[restored.messages.length - 1].id).toBe("msg-59")
  })

  it("keeps the conversation id even when no messages are stored", () => {
    persistChat("conv-1", [])
    expect(loadStoredChat()).toEqual({ conversationId: "conv-1", messages: [] })
  })

  it("ignores a non-string conversation id", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ conversationId: 42, messages: [] })
    )
    expect(loadStoredChat().conversationId).toBeNull()
  })
})

describe("persistChat", () => {
  it("removes the stored chat when there is nothing to keep", () => {
    persistChat("conv-1", [message(1)])

    persistChat(null, [])

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
