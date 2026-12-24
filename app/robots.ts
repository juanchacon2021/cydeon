import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/api/',
        '/account/',
        '/checkout/',
        '/login/',
        '/register/',
        '/verify-email/',
        '/order/',
      ],
    },
    sitemap: 'https://cydeonofficial.com/sitemap.xml',
  }
}
