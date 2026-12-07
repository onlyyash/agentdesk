/** Typed client for the AgentDesk API. */

export interface SupportReply {
  answer: string
  sources: string[]
  ticket_id: number | null
  needs_human: boolean
}

export interface ChatResponse {
  session_id: string
  reply: SupportReply
  tools_used: string[]
}

export interface Ticket {
  id: number
  email: string
  category: string
  summary: string
  order_id: string | null
  status: string
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    let message = `Request failed (${res.status}).`
    try {
      const body = (await res.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') message = body.detail
    } catch {
      // Body was not JSON; keep the generic message.
    }
    throw new ApiError(res.status, message)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

export function sendMessage(sessionId: string, message: string): Promise<ChatResponse> {
  return request<ChatResponse>('/chat', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId, message }),
  })
}

export function resetChat(sessionId: string): Promise<void> {
  return request<void>(`/chat/${encodeURIComponent(sessionId)}`, { method: 'DELETE' })
}

export function listTickets(email?: string): Promise<Ticket[]> {
  const query = email ? `?email=${encodeURIComponent(email)}` : ''
  return request<Ticket[]>(`/tickets${query}`)
}
