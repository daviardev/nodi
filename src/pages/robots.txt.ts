import type { APIRoute } from 'astro'

export const prerender = true

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('http://localhost:4321')
  const sitemap = new URL('sitemap-index.xml', base).toString()
  const body = `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /auth/\n\nSitemap: ${sitemap}\n`
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
