import type { Ticket } from '../api.ts'

interface Props {
  tickets: Ticket[]
  loading: boolean
  error: string | null
}

export function TicketList({ tickets, loading, error }: Props) {
  if (loading) return <p className="muted">Loading tickets…</p>
  if (error) return <p className="muted">{error}</p>
  if (tickets.length === 0) return <p className="muted">No tickets yet. Ask the agent to open one.</p>
  return (
    <ul className="tickets">
      {tickets.map((t) => (
        <li key={t.id}>
          <div className="ticket-head">
            <strong>#{t.id}</strong>
            <span className="chip">{t.category}</span>
            <span className={`status ${t.status}`}>{t.status}</span>
          </div>
          <p>{t.summary}</p>
          {t.order_id && <small className="muted">Order {t.order_id}</small>}
        </li>
      ))}
    </ul>
  )
}
