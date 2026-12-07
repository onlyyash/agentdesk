import type { SupportReply } from '../api.ts'

export type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; reply: SupportReply; toolsUsed: string[] }
  | { id: string; role: 'error'; text: string }

const TOOL_LABELS: Record<string, string> = {
  search_help_center: 'Searched help centre',
  get_order_status: 'Looked up order',
  create_ticket: 'Opened ticket',
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'user') {
    return <div className="bubble user">{message.text}</div>
  }
  if (message.role === 'error') {
    return (
      <div className="bubble error" role="alert">
        {message.text}
      </div>
    )
  }

  const { reply, toolsUsed } = message
  const tools = [...new Set(toolsUsed)]
  return (
    <div className="bubble assistant">
      <p className="answer">{reply.answer}</p>
      {(tools.length > 0 || reply.ticket_id !== null || reply.needs_human) && (
        <div className="meta">
          {tools.map((tool) => (
            <span key={tool} className="chip tool">
              {TOOL_LABELS[tool] ?? tool}
            </span>
          ))}
          {reply.ticket_id !== null && <span className="chip ticket">Ticket #{reply.ticket_id}</span>}
          {reply.needs_human && <span className="chip human">Handed to a human</span>}
        </div>
      )}
      {reply.sources.length > 0 && (
        <div className="sources">
          Sources:{' '}
          {reply.sources.map((source) => (
            <code key={source}>{source}</code>
          ))}
        </div>
      )}
    </div>
  )
}
