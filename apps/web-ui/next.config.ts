import type { NextConfig } from 'next'

// The backend owns /v1 and /health; override the target when the API is not on :8080.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8080'

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: '/v1/:path*', destination: `${apiTarget}/v1/:path*` },
      { source: '/health', destination: `${apiTarget}/health` },
    ]
  },
}

export default nextConfig
