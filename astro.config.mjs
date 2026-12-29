import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwind from '@astrojs/tailwind'
import starlight from '@astrojs/starlight'

export default defineConfig({
  integrations: [
    tailwind(),
    react(),
    starlight({
      title: 'Nodi Docs',
      description:
        'Documentación pública de Nodi: editor visual, formatos, Playground, APIs y self-hosting.',
      logo: {
        src: './public/nodi-logo.svg',
        alt: 'Nodi'
      },
      favicon: '/favicon.svg',
      disable404Route: true,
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
            { label: 'Publicar APIs', slug: 'docs/publicar-apis' },
            { label: 'Automatizaciones (v1.1)', slug: 'docs/automatizaciones' }
          ]
        },
        {
          label: 'Conectar y desplegar',
          items: [
            { label: 'GitHub', slug: 'docs/github' },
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
