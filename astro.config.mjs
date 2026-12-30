import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwind from '@astrojs/tailwind'
import starlight from '@astrojs/starlight'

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

export default defineConfig({
  site,
  integrations: [
    tailwind(),
    react(),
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
        {
          tag: 'script',
          content:
            "document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('button[data-open-modal]').forEach((btn)=>{const kbd=btn.querySelector('kbd');if(kbd){btn.setAttribute('aria-label',(btn.getAttribute('aria-label')||'')+' '+kbd.textContent.replace(/\\s+/g,' ').trim());}});});"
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
