/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: '/:lang(zh|en)', destination: '/pixel-home/:lang' }],
    };
  },
  async redirects() {
    const direction = ':direction(web3|ai-dev|media|ecommerce|tourguide)';
    return [
      { source: '/', destination: '/zh', permanent: false },
      { source: '/resume', destination: '/zh/career', permanent: true },
      { source: `/resume/${direction}`, destination: '/zh/career/:direction', permanent: true },
      { source: '/notes', destination: '/zh/career', permanent: true },
      { source: '/:lang(zh|en)/resume', destination: '/:lang/career', permanent: true },
      {
        source: `/:lang(zh|en)/resume/${direction}`,
        destination: '/:lang/career/:direction',
        permanent: true,
      },
      { source: '/:lang(zh|en)/notes', destination: '/:lang/career', permanent: true },
      { source: '/:lang(zh|en)/learn', destination: '/:lang/mind', permanent: true },
      {
        source: '/:lang(zh|en)/learn/:topic(podcasts|articles|thinking)',
        destination: '/:lang/mind',
        permanent: true,
      },
      { source: '/:lang(zh|en)/plan', destination: '/:lang/world', permanent: true },
      { source: '/:lang(zh|en)/notes/我在做：/TourGuide/TourGuide', destination: '/:lang/career/tourguide', permanent: true },
      { source: '/:lang(zh|en)/notes/我在做：/TourGuide/:slug*', destination: '/:lang/notes/我在做：/入境游/:slug*', permanent: true },
    ];
  },
};

export default nextConfig;
