import { BakeAndBox } from '@/components/BakeAndBox';
import { Favourites } from '@/components/Favourites';
import { Footer } from '@/components/Footer';
import { Gift } from '@/components/Gift';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { KitchenNote } from '@/components/KitchenNote';
import { Questions } from '@/components/Questions';
import { Steps } from '@/components/Steps';

export default function Home() {
  return (
    <>
      {/* same choice of size as Hero makes */}
      <link
        rel="preload"
        as="image"
        href="/images/table.webp"
        media="(max-width: 699px), (min-width: 1501px)"
        fetchPriority="high"
      />
      <Header />
      <main id="home">
        <Hero />
        <Favourites />
        <BakeAndBox />
        <Gift />
        <Steps />
        <KitchenNote />
        <Questions />
        <div id="hem" />
      </main>
      <Footer />
    </>
  );
}
