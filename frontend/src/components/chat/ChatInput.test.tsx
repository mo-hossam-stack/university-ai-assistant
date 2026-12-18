import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { ChatInput } from "./ChatInput"

describe("ChatInput", () => {
  it("submits the current value", () => {
    const onSubmit = vi.fn()
    render(<ChatInput value="hello" onChange={vi.fn()} onSubmit={onSubmit} />)

    fireEvent.click(screen.getByRole("button", { name: "Send message" }))

    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it("is disabled while loading", () => {
    render(
      <ChatInput value="hello" onChange={vi.fn()} onSubmit={vi.fn()} isLoading />
    )

    expect(screen.getByLabelText("Message input")).toBeDisabled()
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled()
  })

  it("ignores input longer than maxLength", () => {
    const onChange = vi.fn()
    render(
      <ChatInput value="" onChange={onChange} onSubmit={vi.fn()} maxLength={5} />
    )

    fireEvent.change(screen.getByLabelText("Message input"), {
      target: { value: "too long" },
    })

    expect(onChange).not.toHaveBeenCalled()
  })
})
