import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

let chatResponse: Response

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (url.startsWith('/tickets')) {
        return Promise.resolve(
          json(200, [
            { id: 7, email: 'anna@example.com', category: 'damaged', summary: 'Broken charger', order_id: 'ORD-1002', status: 'open' },
          ]),
        )
      }
      return Promise.resolve(chatResponse)
    }),
  )
})

afterEach(() => vi.unstubAllGlobals())

describe('App', () => {
  it('shows existing tickets in the side panel', async () => {
    chatResponse = json(200, {})
    render(<App />)
    expect(await screen.findByText('Broken charger')).toBeInTheDocument()
  })

  it('sends a message and shows the answer with tools, sources and ticket', async () => {
    chatResponse = json(200, {
      session_id: 'x',
      reply: { answer: 'I opened a ticket for you.', sources: ['returns.md#damaged'], ticket_id: 8, needs_human: false },
      tools_used: ['get_order_status', 'create_ticket'],
    })
    render(<App />)

    await userEvent.type(screen.getByLabelText('Message'), 'My charger is broken')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('I opened a ticket for you.')).toBeInTheDocument()
    expect(screen.getByText('My charger is broken')).toBeInTheDocument()
    expect(screen.getByText('Looked up order')).toBeInTheDocument()
    expect(screen.getByText('Opened ticket')).toBeInTheDocument()
    expect(screen.getByText('Ticket #8')).toBeInTheDocument()
    expect(screen.getByText('returns.md#damaged')).toBeInTheDocument()
  })

  it('shows the server error message when the agent is unavailable', async () => {
    chatResponse = json(502, { detail: 'The assistant is unavailable right now.' })
    render(<App />)

    await userEvent.click(screen.getByRole('button', { name: 'What is your return policy?' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The assistant is unavailable right now.')
  })
})
