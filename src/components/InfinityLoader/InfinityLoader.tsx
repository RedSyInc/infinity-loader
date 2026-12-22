import React, {memo, useEffect, useRef, useState} from "react"
import './InfinityLoader.css';

interface IInfinityLoaderProps<T> {
    fetchData: (page: number, perPage: number) => Promise<T[]>
    renderItem: (item: T, index: number) => React.ReactNode
    initialPage?: number
    perPage?: number
    scrollThreshold?: number
}

const InfinityLoaderInner = <T, >({
                                        fetchData,
                                        renderItem,
                                        initialPage = 1,
                                        perPage = 10,
                                        scrollThreshold = 0,
                                    }: IInfinityLoaderProps<T>) => {
    const loaderRef = useRef<HTMLDivElement | null>(null)
    const [items, setItems] = useState<T[]>([])
    const [page, setPage] = useState(initialPage)
    const [isLoading, setIsLoading] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const loader = loaderRef.current
        if (!loader || isLoading || !hasMore || error) {
            return
        }

        async function loadMore() {
            setIsLoading(true)

            try {
                const newItems = await fetchData(page, perPage)
                if (newItems.length === 0) {
                    setHasMore(false)
                    return
                }

                setItems(prev => [...prev, ...newItems])
                setPage(prev => prev + 1)
            } catch {
                setError('Something went wrong')
            } finally {
                setIsLoading(false)
            }
        }

        let observing = true
        const observer = new IntersectionObserver(entries => {
            if (observing && entries[entries.length - 1]?.isIntersecting) {
                stopObserving()
                void loadMore()
            }
        }, {rootMargin: `${scrollThreshold}px`})

        function stopObserving() {
            observing = false
            observer.disconnect()
        }

        observer.observe(loader)
        return stopObserving
    }, [error, fetchData, hasMore, isLoading, page, perPage, scrollThreshold])

    return <>
        {items.map((item, index) => renderItem(item, index))}
        <div className="loading-status" role="status">{isLoading && 'Loading more items'}</div>
        {error && <div className="error-message" role="alert">Error: {error}</div>}
        {hasMore && !error && <div ref={loaderRef} aria-hidden="true">
            <div className="lds-circle">
                <div></div>
            </div>
        </div>}
    </>
}

export const InfinityLoader = memo(InfinityLoaderInner) as typeof InfinityLoaderInner
