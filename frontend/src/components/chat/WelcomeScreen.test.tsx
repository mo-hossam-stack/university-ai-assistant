import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { WelcomeScreen } from "./WelcomeScreen"

describe("WelcomeScreen", () => {
  it("sends the matching query when a quick topic is clicked", () => {
    const onSelectTopic = vi.fn()
    render(<WelcomeScreen onSelectTopic={onSelectTopic} />)

    fireEvent.click(screen.getByRole("button", { name: /course registration/i }))

    expect(onSelectTopic).toHaveBeenCalledWith("How do I register for courses?")
  })
})
