import { act, render, screen } from '@testing-library/react'
import { App } from './App'

const originalObserver = window.IntersectionObserver
const originalFetch = globalThis.fetch
let intersect: () => void

beforeEach(() => {
    window.IntersectionObserver = jest.fn((callback: IntersectionObserverCallback) => {
        const observer = {
            observe: jest.fn(),
            disconnect: jest.fn(),
        } as unknown as IntersectionObserver

        intersect = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], observer)
        return observer
    })
})

afterEach(() => {
    window.IntersectionObserver = originalObserver
    globalThis.fetch = originalFetch
    jest.restoreAllMocks()
})

test.each([
    { description: 'an HTTP error', ok: false, body: [] },
    { description: 'an unexpected image payload', ok: true, body: [{ id: 'missing-url' }] },
])('shows a loading error for $description', async ({ ok, body }) => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok, json: async () => body })

    render(<App />)
    await act(async () => intersect())

    expect(screen.getByText('Error: Something went wrong')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
})

test('renders repeated images from different pages with distinct keys', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})
    const image = { id: 'same-cat', url: 'https://example.com/cat.jpg' }
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [image] })

    render(<App />)
    await act(async () => intersect())
    await act(async () => intersect())

    expect(screen.getAllByRole('img', { name: 'Cat' })).toHaveLength(2)
    expect(consoleError).not.toHaveBeenCalled()
})
