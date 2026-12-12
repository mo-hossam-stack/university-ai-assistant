export interface ChatMessage {
  id: string
  content: string
  role: "user" | "bot"
  timestamp: Date
}

export interface StoredChat {
  conversationId: string | null
  messages: ChatMessage[]
}

export const MAX_MESSAGES = 50
export const STORAGE_KEY = "unihelp:chat"

type StoredMessage = Omit<ChatMessage, "timestamp"> & { timestamp: string }

function isStoredMessage(value: unknown): value is StoredMessage {
  if (typeof value !== "object" || value === null) return false
  const message = value as Record<string, unknown>
  return (
    typeof message.id === "string" &&
    typeof message.content === "string" &&
    (message.role === "user" || message.role === "bot") &&
    typeof message.timestamp === "string" &&
    !Number.isNaN(Date.parse(message.timestamp))
  )
}

export function loadStoredChat(): StoredChat {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { conversationId: null, messages: [] }
    const stored = JSON.parse(raw) as Record<string, unknown>
    const messages = Array.isArray(stored.messages)
      ? stored.messages
          .filter(isStoredMessage)
          .slice(-MAX_MESSAGES)
          .map((message) => ({
            ...message,
            timestamp: new Date(message.timestamp),
          }))
      : []
    return {
      conversationId:
        typeof stored.conversationId === "string" ? stored.conversationId : null,
      messages,
    }
  } catch {
    return { conversationId: null, messages: [] }
  }
}

export function persistChat(
  conversationId: string | null,
  messages: ChatMessage[]
): void {
  try {
    if (conversationId === null && messages.length === 0) {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ conversationId, messages })
      )
    }
  } catch {
    // localStorage unavailable (private mode/quota) — chat still works in memory
  }
}
