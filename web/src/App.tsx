import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError, listTickets, resetChat, sendMessage, type Ticket } from './api.ts'
import { MessageBubble, type ChatMessage } from './components/MessageBubble.tsx'
import { TicketList } from './components/TicketList.tsx'

const DEMO_CUSTOMERS = [
  { email: 'anna@example.com', orders: ['ORD-1001', 'ORD-1002'] },
  { email: 'erik@example.com', orders: ['ORD-1003'] },
]

const SUGGESTIONS = [
  'What is your return policy?',
  "I'm anna@example.com, where is my order ORD-1001?",
  'My charger from ORD-1002 arrived broken, I am anna@example.com. Please open a ticket.',
  'Can I get a refund on opened software?',
]

function newSessionId(): string {
  return crypto.randomUUID()
}

let nextId = 0
const messageId = () => `m${++nextId}`

export default function App() {
  const [sessionId, setSessionId] = useState(newSessionId)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [slow, setSlow] = useState(false)
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [ticketsError, setTicketsError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  const refreshTickets = useCallback(async () => {
    try {
      setTickets(await listTickets())
      setTicketsError(null)
    } catch {
      setTicketsError('Could not load tickets.')
    } finally {
      setTicketsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshTickets()
  }, [refreshTickets])

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [messages, sending])

  async function send(text: string) {
    const message = text.trim()
    if (!message || sending) return
    setInput('')
    setMessages((prev) => [...prev, { id: messageId(), role: 'user', text: message }])
    setSending(true)
    // Free hosting sleeps when idle; tell the user if the first reply is slow.
    const slowTimer = setTimeout(() => setSlow(true), 8000)
    try {
      const res = await sendMessage(sessionId, message)
      setMessages((prev) => [
        ...prev,
        { id: messageId(), role: 'assistant', reply: res.reply, toolsUsed: res.tools_used },
      ])
      if (res.reply.ticket_id !== null) void refreshTickets()
    } catch (err) {
      const text = err instanceof ApiError ? err.message : 'Could not reach the server. Try again.'
      setMessages((prev) => [...prev, { id: messageId(), role: 'error', text }])
    } finally {
      clearTimeout(slowTimer)
      setSlow(false)
      setSending(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void send(input)
  }

  async function newConversation() {
    const old = sessionId
    setSessionId(newSessionId())
    setMessages([])
    try {
      await resetChat(old)
    } catch {
      // The old conversation expires on its own; nothing to show.
    }
  }

  return (
    <div className="layout">
      <header className="topbar">
        <div>
          <h1>AgentDesk</h1>
          <p className="muted">
            AI support agent: answers help-centre questions, looks up orders and opens tickets.
          </p>
        </div>
        <nav className="links">
          <a href="/docs">API docs</a>
          <a href="https://github.com/onlyyash/agentdesk">GitHub</a>
        </nav>
      </header>

      <main className="chat">
        <div className="messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="empty">
              <p>Try one of these:</p>
              <div className="suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => void send(s)} disabled={sending}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {sending && (
            <div className="bubble assistant typing">
              {slow ? 'Waking up the server (free hosting), this can take ~30s…' : 'Thinking…'}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form className="composer" onSubmit={onSubmit}>
          <input
            aria-label="Message"
            placeholder="Ask about returns, shipping or an order…"
            value={input}
            maxLength={2000}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()}>
            Send
          </button>
          <button type="button" className="secondary" onClick={() => void newConversation()} disabled={sending}>
            New chat
          </button>
        </form>
      </main>

      <aside className="side">
        <section>
          <h2>Demo customers</h2>
          <ul className="customers">
            {DEMO_CUSTOMERS.map((c) => (
              <li key={c.email}>
                <code>{c.email}</code>
                <span className="muted"> · {c.orders.join(', ')}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <div className="section-head">
            <h2>Tickets</h2>
            <button type="button" className="link" onClick={() => void refreshTickets()}>
              Refresh
            </button>
          </div>
          <TicketList tickets={tickets} loading={ticketsLoading} error={ticketsError} />
        </section>
      </aside>
    </div>
  )
}
