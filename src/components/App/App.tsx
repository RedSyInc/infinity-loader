import './App.css';
import {InfinityLoader} from "../InfinityLoader/InfinityLoader";
import {CatImage, TCatImageItem} from "../CatImage/CatImage";

async function fetchCatImages(page: number, perPage: number): Promise<TCatImageItem[]> {
    const response = await fetch(`https://api.thecatapi.com/v1/images/search?page=${page}&limit=${perPage}&size=small`)
    if (!response.ok) {
        throw new Error(`Cat API returned HTTP ${response.status}`)
    }

    const images = await response.json()
    if (!Array.isArray(images) || images.some(image => typeof image?.id !== 'string' || typeof image.url !== 'string')) {
        throw new Error('Cat API returned invalid image data')
    }

    return images
}

function renderCatImage(image: TCatImageItem, index: number) {
    return <CatImage key={`${image.id}-${index}`} item={image} />
}

export function App() {
    return (
        <div className="App">
            <header className="App-header">
                <h1 className="title">
                    Infinity loader demo
                </h1>
            </header>
            <section className="list-wrap">
                <InfinityLoader fetchData={fetchCatImages} renderItem={renderCatImage} />
            </section>
        </div>
    );
}
