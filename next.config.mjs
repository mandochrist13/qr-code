/** @type {import('next').NextConfig} */

const securityHeaders = [
  // Empêche l'intégration du site dans une iframe tierce (clickjacking).
  { key: 'X-Frame-Options', value: 'DENY' },
  // Bloque la réinterprétation du type MIME par le navigateur.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Ne divulgue pas l'URL complète (donc l'identifiant de fiche) aux sites tiers.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Aucune de ces fonctionnalités n'est utilisée par la plateforme.
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  // Impose HTTPS pendant deux ans, sous-domaines compris.
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
]

const nextConfig = {
  // Masque l'en-tête `X-Powered-By: Next.js`.
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // Filet de sécurité côté en-tête : même si une page échappait aux
        // métadonnées `robots`, les moteurs ne l'indexeraient pas.
        source: '/e/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/contact/:id.vcf',
        destination: '/api/vcard/:id',
      },
    ]
  },
}

export default nextConfig
