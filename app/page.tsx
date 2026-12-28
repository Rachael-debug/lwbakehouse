import { BakeAndBox } from '@/components/BakeAndBox';
import { Favourites } from '@/components/Favourites';
import { Footer } from '@/components/Footer';
import { Gift } from '@/components/Gift';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { KitchenNote } from '@/components/KitchenNote';
import { LitLine } from '@/components/LitLine';
import { Questions } from '@/components/Questions';
import { Steps } from '@/components/Steps';

export default function Home() {
  return (
    <>
      <Header />
      <main id="home">
        <Hero />
        <Favourites />
        <LitLine />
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
