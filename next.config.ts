import type { NextConfig } from 'next';

const config: NextConfig = {
  async headers() {
    // The photos and fonts never change under the same name, so browsers can keep them.
    return ['/images/:path*', '/fonts/:path*'].map((source) => ({
      source,
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' },
      ],
    }));
  },
};
export default config;
