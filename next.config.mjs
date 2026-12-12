/** @type {import('next').NextConfig} */
const nextConfig = {
  // Old URLs from the token-protected version all land on the single page.
  async redirects() {
    return [
      { source: "/aziendali", destination: "/", permanent: false },
      { source: "/personali", destination: "/", permanent: false },
      { source: "/tutti", destination: "/", permanent: false },
      { source: "/private/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
