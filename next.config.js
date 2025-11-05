/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    turbo: false
  },
  output: 'standalone'
};

module.exports = nextConfig;
