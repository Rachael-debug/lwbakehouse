import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Cart } from '@/components/Cart';
import { Cursor } from '@/components/Cursor';
import { OrderProvider } from '@/lib/order';
import { site } from '@/lib/site';
import { TravelProvider } from '@/lib/travel';
import './styles/base.css';
import './styles/hero.css';
import './styles/favourites.css';
import './styles/line.css';
import './styles/bake-box.css';
import './styles/gift.css';
import './styles/steps.css';
import './styles/kitchen-questions.css';
import './styles/footer-page-cart.css';
import './styles/short-screens.css';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : 'http://localhost:3000'),
  title: { default: site.name, template: `%s, ${site.name}` },
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    images: [{ url: '/share.jpg', width: 1200, height: 630 }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
  robots: site.confirmed ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#fbd458' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href="/fonts/gloock.woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <OrderProvider>
          <TravelProvider>
            <Cursor />
            {children}
            <Cart />
          </TravelProvider>
        </OrderProvider>
      </body>
    </html>
  );
}
