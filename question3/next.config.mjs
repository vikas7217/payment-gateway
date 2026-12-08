const apiUrl = process.env.API_URL ?? "http://localhost:4000";

const nextConfig = {
  async rewrites() {
    return [{ source: "/api/payments/:path*", destination: `${apiUrl}/api/payments/:path*` }];
  },
};

export default nextConfig;
