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

test('announces loading and request failures', async () => {
    let failRequest: (error: Error) => void
    const fetchData = () => new Promise<string[]>((_, reject) => {
        failRequest = reject
    })

    render(<InfinityLoader fetchData={fetchData} renderItem={item => <p key={item}>{item}</p>} />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    act(() => notifyIntersection())
    expect(screen.getByRole('status')).toHaveTextContent('Loading more items')

    await act(async () => failRequest(new Error('Request failed')))
    expect(screen.getByRole('alert')).toHaveTextContent('Error: Something went wrong')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
})
