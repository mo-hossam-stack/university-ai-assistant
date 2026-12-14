import axios, { type AxiosError, type AxiosRequestConfig } from "axios"
import { sanitizeInput } from "../utils"

const API_BASE_URL = import.meta.env.VITE_API_URL

interface ChatRequest {
  message: string
  conversation_id?: string | null
}

export interface ChatResponse {
  response: string
  conversation_id: string
  tokens_used: number
}

interface ApiErrorResponse {
  error: string
  code?: string
}

interface ErrorLike {
  code?: string
  response?: {
    status: number
    data?: ApiErrorResponse
  }
}

export class ApiError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = "ApiError"
    this.code = code
  }
}

export function toApiError(error: ErrorLike): ApiError {
  if (error.response) {
    const message = error.response.data?.error || "Server error occurred"
    const status = error.response.status

    if (status === 429) {
      return new ApiError("Too many requests. Please wait a moment.")
    }

    if (status >= 500) {
      return new ApiError("Server is taking a break. Please try again.")
    }

    return new ApiError(message, error.response.data?.code)
  }

  if (error.code === "ECONNABORTED") {
    return new ApiError("Request timed out. Please check your connection.")
  }

  if (!navigator.onLine) {
    return new ApiError("You're offline. Please check your connection.")
  }

  return new ApiError("Unable to connect. Please try again.")
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    throw toApiError(error)
  }
)

export async function promptOpenai(data: ChatRequest): Promise<ChatResponse> {
  const sanitizedMessage = sanitizeInput(data.message)

  if (!sanitizedMessage || sanitizedMessage.length < 1) {
    throw new Error("Please enter a message")
  }

  if (sanitizedMessage.length > 1000) {
    throw new Error("Message is too long. Maximum 1000 characters allowed.")
  }

  const config: AxiosRequestConfig = {
    timeout: 30000,
  }

  const response = await apiClient.post<ChatResponse>(
    "/api/chat_with_unihelp/",
    { message: sanitizedMessage, conversation_id: data.conversation_id },
    config
  )

  return response.data
}

export async function checkServerHealth(): Promise<boolean> {
  try {
    await apiClient.get("/health/", { timeout: 5000 })
    return true
  } catch {
    return false
  }
}

export default apiClient
