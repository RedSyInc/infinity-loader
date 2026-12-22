import { act, render, screen } from '@testing-library/react'
import { InfinityLoader } from './InfinityLoader'

const originalObserver = window.IntersectionObserver
let notifyIntersection: () => void

beforeEach(() => {
    window.IntersectionObserver = jest.fn((callback: IntersectionObserverCallback) => {
        const observer = {
            observe: jest.fn(),
            disconnect: jest.fn(),
        } as unknown as IntersectionObserver

        notifyIntersection = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], observer)
        return observer
    })
})

afterEach(() => {
    window.IntersectionObserver = originalObserver
})

test('loads a page once even when an observer reports more than one intersection', async () => {
    const fetchData = jest.fn()
        .mockResolvedValueOnce(['First page'])
        .mockResolvedValueOnce(['Second page'])

    render(<InfinityLoader<string> fetchData={fetchData} renderItem={item => <p key={item}>{item}</p>} />)
    const notifyFirstObserver = notifyIntersection

    await act(async () => {
        notifyFirstObserver()
        notifyFirstObserver()
    })

    expect(fetchData.mock.calls).toEqual([[1, 10]])
    expect(screen.getByText('First page')).toBeInTheDocument()

    await act(async () => {
        notifyFirstObserver()
        notifyIntersection()
    })

    expect(fetchData.mock.calls).toEqual([[1, 10], [2, 10]])
    expect(screen.getByText('Second page')).toBeInTheDocument()
})

test('stops observing after an empty page and keeps previously loaded items', async () => {
    const fetchData = jest.fn()
        .mockResolvedValueOnce(['First page'])
        .mockResolvedValue([])

    render(<InfinityLoader<string> fetchData={fetchData} renderItem={item => <p key={item}>{item}</p>} />)

    await act(async () => notifyIntersection())
    await act(async () => notifyIntersection())

    expect(fetchData.mock.calls).toEqual([[1, 10], [2, 10]])
    expect(screen.getByText('First page')).toBeInTheDocument()
    expect(window.IntersectionObserver).toHaveBeenCalledTimes(2)
})
