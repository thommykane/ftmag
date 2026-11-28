/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { isServer }) => {
    // pdfjs-dist pulls optional Node-only `canvas`; browser bundle must not resolve it
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        fs: false,
        path: false,
      };
    }
    return config;
  },
  async redirects() {
    return [
      {
        source: "/seasonal-travel-vacation-spots",
        destination: "/featured-articles",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // Proxy CMS media while cms.foodandtravelmagazine.com HTTPS cert is broken/propagating.
    // Once HTTPS works end-to-end, image URLs can point at the CMS directly again.
    return [
      {
        source: "/cms-media/:path*",
        destination: "http://cms.foodandtravelmagazine.com/:path*",
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "picsum.photos", pathname: "/**" },
      { protocol: "https", hostname: "placehold.co", pathname: "/**" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" },
      { protocol: "https", hostname: "cms.foodandtravelmagazine.com", pathname: "/**" },
      { protocol: "http", hostname: "cms.foodandtravelmagazine.com", pathname: "/**" },
    ],
  },
};

export default nextConfig;
