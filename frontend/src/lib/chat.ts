import { ApiError, promptOpenai, type ChatResponse } from "./services/api"

export async function askWithRetry(
  message: string,
  conversationId: string | null,
  onStaleConversation?: () => void
): Promise<ChatResponse> {
  try {
    return await promptOpenai({ message, conversation_id: conversationId })
  } catch (err) {
    if (
      conversationId &&
      err instanceof ApiError &&
      err.code === "CONVERSATION_NOT_FOUND"
    ) {
      onStaleConversation?.()
      return promptOpenai({ message, conversation_id: null })
    }
    throw err
  }
}
