/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/predict",
        destination: "http://127.0.0.1:8001/api/predict",
      },
    ];
  },
};

module.exports = nextConfig;
