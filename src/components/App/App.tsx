import React, {useCallback} from 'react';
import './App.css';
import {InfinityLoader} from "../InfinityLoader/InfinityLoader";
import {CatImage, TCatImageItem} from "../CatImage/CatImage";

export const App: React.FC = () => {
    const fetchData = useCallback(async (page: number, perPage: number): Promise<TCatImageItem[]> => {
        const response = await fetch(`https://api.thecatapi.com/v1/images/search?page=${page}&limit=${perPage}&size=small`)
        if (!response.ok) {
            throw new Error(`Cat API returned HTTP ${response.status}`)
        }

        const images = await response.json()
        if (!Array.isArray(images) || images.some(image => typeof image?.id !== 'string' || typeof image.url !== 'string')) {
            throw new Error('Cat API returned invalid image data')
        }

        return images
    }, [])

    const renderItem = useCallback((data: TCatImageItem, index: number) => (
        <CatImage key={`${data.id}-${index}`} item={data} />
    ), [])

    return (
        <div className="App">
            <header className="App-header">
                <h1 className="title">
                    Infinity loader demo
                </h1>
            </header>
            <section className="list-wrap">
                <InfinityLoader<TCatImageItem>
                    fetchData={fetchData}
                    renderItem={renderItem}
                />
            </section>
        </div>
    );
}
