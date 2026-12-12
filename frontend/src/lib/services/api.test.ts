import { describe, expect, it } from "vitest"
import { ApiError, toApiError } from "./api"

describe("toApiError", () => {
  it("keeps the backend error code and message", () => {
    const error = toApiError({
      response: {
        status: 404,
        data: {
          error: "Conversation not found",
          code: "CONVERSATION_NOT_FOUND",
        },
      },
    })

    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe("Conversation not found")
    expect(error.code).toBe("CONVERSATION_NOT_FOUND")
  })

  it("hides server details on 5xx", () => {
    const error = toApiError({
      response: {
        status: 503,
        data: { error: "Groq exploded", code: "LLM_API_ERROR" },
      },
    })

    expect(error.message).toBe("Server is taking a break. Please try again.")
    expect(error.code).toBeUndefined()
  })

  it("maps rate limits", () => {
    const error = toApiError({
      response: { status: 429, data: { error: "throttled" } },
    })

    expect(error.message).toBe("Too many requests. Please wait a moment.")
  })

  it("maps request timeouts", () => {
    const error = toApiError({ code: "ECONNABORTED" })

    expect(error.message).toBe("Request timed out. Please check your connection.")
  })

  it("falls back to a connection error", () => {
    const error = toApiError({})

    expect(error.message).toBe("Unable to connect. Please try again.")
  })
})
