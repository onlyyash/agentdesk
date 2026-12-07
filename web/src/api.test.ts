import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, listTickets, sendMessage } from './api.ts'

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => vi.unstubAllGlobals())

describe('api client', () => {
  it('posts the session id and message to /chat', async () => {
    const reply = { answer: 'Hi', sources: [], ticket_id: null, needs_human: false }
    const fetchMock = mockFetch(200, { session_id: 's1', reply, tools_used: [] })

    const res = await sendMessage('s1', 'hello')

    expect(res.reply.answer).toBe('Hi')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/chat')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ session_id: 's1', message: 'hello' })
  })

  it('turns an error response into an ApiError with the server detail', async () => {
    mockFetch(429, { detail: 'Too many messages. Try again in a minute.' })

    const err = await sendMessage('s1', 'hi').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(429)
    expect((err as ApiError).message).toBe('Too many messages. Try again in a minute.')
  })

  it('encodes the email filter when listing tickets', async () => {
    const fetchMock = mockFetch(200, [])
    await listTickets('anna+test@example.com')
    expect(fetchMock.mock.calls[0][0]).toBe('/tickets?email=anna%2Btest%40example.com')
  })
})
