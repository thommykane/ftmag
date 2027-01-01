/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { isServer }) => {
    // pdfjs-dist pulls optional Node-only `canvas`; keep it unresolved in both bundles
    config.resolve.fallback = {
      ...config.resolve.fallback,
      canvas: false,
      ...(isServer ? {} : { fs: false, path: false }),
    };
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
    // Keep the old proxy path working for any cached pages that still request /cms-media.
    return [
      {
        source: "/cms-media/:path*",
        destination: "https://cms.foodandtravelmagazine.com/:path*",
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
