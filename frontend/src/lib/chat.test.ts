import { beforeEach, describe, expect, it, vi } from "vitest"
import { askWithRetry } from "./chat"
import { ApiError, promptOpenai } from "./services/api"

vi.mock("./services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./services/api")>()
  return { ...actual, promptOpenai: vi.fn() }
})

const ask = vi.mocked(promptOpenai)
const reply = { response: "hello", conversation_id: "new-id", tokens_used: 3 }

beforeEach(() => {
  ask.mockReset()
})

describe("askWithRetry", () => {
  it("retries once without a stale conversation id", async () => {
    ask
      .mockRejectedValueOnce(new ApiError("not found", "CONVERSATION_NOT_FOUND"))
      .mockResolvedValueOnce(reply)
    const onStale = vi.fn()

    const result = await askWithRetry("hi", "stale-id", onStale)

    expect(ask).toHaveBeenNthCalledWith(1, {
      message: "hi",
      conversation_id: "stale-id",
    })
    expect(ask).toHaveBeenNthCalledWith(2, {
      message: "hi",
      conversation_id: null,
    })
    expect(onStale).toHaveBeenCalledOnce()
    expect(result).toEqual(reply)
  })

  it("propagates any other error code", async () => {
    const error = new ApiError("boom", "LLM_API_ERROR")
    ask.mockRejectedValueOnce(error)

    await expect(askWithRetry("hi", "conv-id")).rejects.toBe(error)
    expect(ask).toHaveBeenCalledTimes(1)
  })

  it("does not retry without a stored conversation id", async () => {
    const error = new ApiError("not found", "CONVERSATION_NOT_FOUND")
    ask.mockRejectedValueOnce(error)

    await expect(askWithRetry("hi", null)).rejects.toBe(error)
    expect(ask).toHaveBeenCalledTimes(1)
  })

  it("retries only once", async () => {
    ask.mockRejectedValue(new ApiError("not found", "CONVERSATION_NOT_FOUND"))

    await expect(askWithRetry("hi", "stale-id")).rejects.toMatchObject({
      code: "CONVERSATION_NOT_FOUND",
    })
    expect(ask).toHaveBeenCalledTimes(2)
  })
})
