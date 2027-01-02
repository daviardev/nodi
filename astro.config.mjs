import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwind from '@astrojs/tailwind'
import starlight from '@astrojs/starlight'
import sitemap from '@astrojs/sitemap'

function readPublicAppUrl() {
  if (process.env.PUBLIC_APP_URL) return process.env.PUBLIC_APP_URL
  for (const file of ['.env.local', '.env']) {
    if (!existsSync(file)) continue
    const line = readFileSync(file, 'utf8')
      .split('\n')
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith('PUBLIC_APP_URL='))
    if (line) return line.slice('PUBLIC_APP_URL='.length).replace(/^['"]|['"]$/g, '')
  }
  return undefined
}

const site = readPublicAppUrl() || 'http://localhost:4321'
const siteUrl = site.replace(/\/$/, '')
const ogImageUrl = `${siteUrl}/og-image.png`
const fontPreloads = [
  ['Gilroy-Regular', '400'],
  ['Gilroy-Medium', '500'],
  ['Gilroy-Bold', '700'],
  ['InstrumentSerif-Regular', '400'],
  ['InstrumentSerif-Italic', '400']
].map(([name]) => ({
  tag: 'link',
  attrs: {
    rel: 'preload',
    href: `/fonts/${name}.woff2`,
    as: 'font',
    type: 'font/woff2',
    crossorigin: 'anonymous'
  }
}))
const docsStructuredData = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: siteUrl,
      name: 'Nodi',
      inLanguage: 'es'
    },
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: 'Nodi',
      url: siteUrl,
      logo: `${siteUrl}/icons/icon-512.png`
    }
  ]
})

// Monaco se carga solo al abrir la vista Código. Sus CSS viven en `public/monaco/`
// (extraídos de monaco-editor) y se inyectan con `ensureStylesheet`, evitando que
// Astro los incluya en el HTML inicial de `/app`.
function skipMonacoCss() {
  const virtualId = '\0nodi-skip-monaco-css'
  return {
    name: 'nodi-skip-monaco-css',
    enforce: 'pre',
    resolveId(source, importer) {
      if (importer && importer.includes('monaco-editor') && source.endsWith('.css')) {
        return virtualId
      }
      return null
    },
    load(id) {
      if (id === virtualId) return 'export default ""'
      return null
    }
  }
}

export default defineConfig({
  site,
  vite: {
    plugins: [skipMonacoCss()],
    build: {
      // Vite 8 usa lightningcss por defecto; esbuild mantiene compatibilidad con
      // el CSS generado por Tailwind 3 + @astrojs/tailwind.
      cssMinify: 'esbuild'
    }
  },
  integrations: [
    tailwind(),
    react(),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/+$/, '') || '/'
        if (path === '/app' || path.startsWith('/app/')) return false
        if (path === '/producto' || path === '/apis') return false
        return true
      },
      serialize: (item) => ({ ...item, lastmod: new Date().toISOString() })
    }),
    starlight({
      title: 'Nodi Docs',
      description:
        'Documentación pública de Nodi: editor visual, formatos, Playground, APIs y self-hosting.',
      logo: {
        light: './public/nodi-logo.svg',
        dark: './public/nodi-logo-dark.svg',
        alt: 'Nodi'
      },
      favicon: '/favicon.svg',
      disable404Route: true,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      components: {
        Header: './src/components/docs/DocsHeader.astro',
        Sidebar: './src/components/docs/DocsSidebar.astro',
        PageTitle: './src/components/docs/DocsPageTitle.astro'
      },
      head: [
        ...fontPreloads,
        { tag: 'meta', attrs: { property: 'og:image', content: ogImageUrl } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:type', content: 'image/png' } },
        {
          tag: 'meta',
          attrs: {
            property: 'og:image:alt',
            content: 'Nodi · Edita estructuras sin escribir código'
          }
        },
        { tag: 'meta', attrs: { name: 'twitter:image', content: ogImageUrl } },
        {
          tag: 'meta',
          attrs: {
            name: 'twitter:image:alt',
            content: 'Nodi · Edita estructuras sin escribir código'
          }
        },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#5B4FE8' } },
        { tag: 'script', attrs: { type: 'application/ld+json' }, content: docsStructuredData },
        {
          tag: 'script',
          content:
            "(()=>{const sync=()=>{document.querySelectorAll('button[data-open-modal]').forEach((btn)=>{const kbd=btn.querySelector('kbd');if(!kbd)return;const parts=Array.from(kbd.querySelectorAll('kbd')).map((el)=>(el.textContent||'').trim()).filter(Boolean);const shortcut=(parts.length?parts.join(' '):(kbd.textContent||'')).replace(/\\s+/g,' ').trim();const label=(btn.getAttribute('aria-label')||'').replace(/\\s*(Ctrl|⌘|⌥|Alt|Shift).*$/,'').trim()||'Buscar';btn.setAttribute('aria-label',shortcut?`${label} ${shortcut}`:label);});};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);else sync();window.addEventListener('load',sync);})();"
        }
      ],
      customCss: ['./src/styles/starlight.css'],
      locales: {
        root: { label: 'Español', lang: 'es' }
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/daviardev/nodi'
        }
      ],
      sidebar: [
        {
          label: 'Empezar',
          items: [
            { label: 'Introducción y modos', slug: 'docs' },
            { label: 'Inicio rápido', slug: 'docs/inicio-rapido' },
            { label: 'Plantillas', slug: 'docs/plantillas' },
            { label: 'Formatos', slug: 'docs/formatos' },
            { label: 'Editor de nodos', slug: 'docs/editor' },
            { label: 'Ajustes del workspace', slug: 'docs/ajustes' }
          ]
        },
        {
          label: 'Playground y APIs',
          items: [
            { label: 'Playground', slug: 'docs/playground' },
            { label: 'Constructor de APIs', slug: 'docs/apis' },
            {
              label: 'Publicar APIs',
              slug: 'docs/publicar-apis',
              badge: { text: 'F8', variant: 'caution' }
            },
            {
              label: 'Automatizaciones (v1.1)',
              slug: 'docs/automatizaciones',
              badge: { text: 'v1.1', variant: 'note' }
            }
          ]
        },
        {
          label: 'Conectar y desplegar',
          items: [
            {
              label: 'GitHub',
              slug: 'docs/github',
              badge: { text: 'F5', variant: 'caution' }
            },
            { label: 'Self-hosting', slug: 'docs/self-hosting' },
            { label: 'Seguridad', slug: 'docs/seguridad' }
          ]
        },
        {
          label: 'Proyecto',
          items: [
            { label: 'Contribuir', slug: 'docs/contribuir' },
            { label: 'FAQ', slug: 'docs/faq' }
          ]
        }
      ]
    })
  ]
})
