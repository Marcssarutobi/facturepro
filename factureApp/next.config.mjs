/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  poweredByHeader: false,
  async headers() {
    const privatePaths = ['/dashboard', '/pos', '/invoices', '/customers', '/stock', '/members', '/organization', '/profile', '/super-admin', '/login', '/forgot-password', '/reset-password']
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // La caméra reste permise pour scanner les codes-barres à la caisse
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ],
      },
      ...privatePaths.map((path) => ({
        source: `${path}/:rest*`,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
    ]
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
