interface GraphPoint {
  x: number
  y: number
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const SMOOTH = 'cubic-bezier(0.22, 1, 0.36, 1)'

function initPillNavbar(): void {
  const shell = document.querySelector<HTMLElement>('[data-pill-nav]')
  if (!shell) return

  const island = shell.querySelector<HTMLElement>('[data-pn-island]')
  const expand = shell.querySelector<HTMLElement>('[data-pn-expand]')
  const inner = shell.querySelector<HTMLElement>('[data-pn-inner]')
  const nav = shell.querySelector<HTMLElement>('[data-pn-nav]')
  const wires = shell.querySelector<SVGSVGElement>('[data-pn-wires]')
  const activeIsland = shell.querySelector<HTMLElement>('[data-pn-active-island]')
  const brand = shell.querySelector<HTMLAnchorElement>('[data-pn-brand]')
  const detail = shell.querySelector<HTMLElement>('[data-pn-detail]')
  const detailIndex = shell.querySelector<HTMLElement>('[data-pn-detail-index]')
  const detailTitle = shell.querySelector<HTMLElement>('[data-pn-detail-title]')
  const detailDesc = shell.querySelector<HTMLElement>('[data-pn-detail-desc]')
  const menuButton = shell.querySelector<HTMLButtonElement>('[data-pn-menu-button]')
  const mark = shell.querySelector<SVGElement>('.pn-mark')

  if (
    !island ||
    !expand ||
    !inner ||
    !nav ||
    !wires ||
    !activeIsland ||
    !brand ||
    !detail ||
    !detailIndex ||
    !detailTitle ||
    !detailDesc ||
    !menuButton
  ) {
    return
  }

  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-pn-link]'))
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const desktopQuery = window.matchMedia('(min-width: 901px)')

  let hovered = false
  let focusedWithin = false
  let menuOpen = false
  let hoveredId: string | null = null
  let focusedId: string | null = null
  let activeId: string | null = null
  let sectionId: string | null = null
  let points: GraphPoint[] = []
  let leaveTimer: number | null = null
  let mobilePanel: HTMLElement | null = null
  let closePanelTimer: number | null = null

  const expanded = () => hovered || focusedWithin || menuOpen

  const linkLabel = (link: HTMLAnchorElement): string =>
    link.querySelector('.pn-link-label')?.textContent?.trim() ?? ''

  const linkById = (id: string | null): HTMLAnchorElement | undefined =>
    id ? links.find((link) => link.dataset.id === id) : undefined

  const syncExpanded = (): void => {
    const isExpanded = expanded()
    island.classList.toggle('is-expanded', isExpanded)
    if (isExpanded) {
      requestAnimationFrame(() => {
        measure()
        updateHighlight()
      })
    } else {
      updateHighlight()
    }
  }

  const measure = (): void => {
    const innerRect = inner.getBoundingClientRect()
    const width = Math.ceil(innerRect.width)
    if (width > 0) expand.style.setProperty('--pn-expand-w', `${width}px`)
    const navRect = nav.getBoundingClientRect()
    const nextPoints: GraphPoint[] = []
    for (const link of links) {
      const dot = link.querySelector<HTMLElement>('.pn-dot')
      if (!dot) continue
      const rect = dot.getBoundingClientRect()
      nextPoints.push({
        x: rect.left - navRect.left + rect.width / 2,
        y: rect.top - navRect.top + rect.height / 2
      })
    }
    points = nextPoints
    wires.setAttribute('width', String(Math.max(0, Math.round(navRect.width))))
    wires.setAttribute('height', String(Math.max(0, Math.round(navRect.height))))
  }

  const renderWires = (highlightId: string | null): void => {
    wires.replaceChildren()
    if (!expanded() || points.length < 2) return
    const maxY = points.reduce((max, point) => Math.max(max, point.y), 0)
    const controlY = maxY + 9
    const segments: Array<{ from: number; to: number; d: string }> = []
    for (let index = 0; index < points.length - 1; index += 1) {
      const from = points[index]
      const to = points[index + 1]
      if (!from || !to) continue
      const midX = (from.x + to.x) / 2
      segments.push({
        from: index,
        to: index + 1,
        d: `M ${from.x} ${from.y} Q ${midX} ${controlY} ${to.x} ${to.y}`
      })
    }
    for (const segment of segments) {
      const path = document.createElementNS(SVG_NS, 'path')
      path.setAttribute('class', 'pn-wire')
      path.setAttribute('d', segment.d)
      wires.appendChild(path)
    }
    const highlightIndex = highlightId
      ? links.findIndex((link) => link.dataset.id === highlightId)
      : -1
    for (const segment of segments) {
      if (highlightIndex === -1) continue
      if (segment.from !== highlightIndex && segment.to !== highlightIndex) continue
      const path = document.createElementNS(SVG_NS, 'path')
      path.setAttribute('class', 'pn-wire pn-wire--active')
      path.setAttribute('d', segment.d)
      wires.appendChild(path)
      if (!reduceMotion.matches) {
        try {
          const length = path.getTotalLength()
          path.style.strokeDasharray = `${length}`
          path.style.strokeDashoffset = `${length}`
          path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
            duration: 620,
            easing: SMOOTH,
            fill: 'forwards'
          })
        } catch {
          /* longitud no disponible antes de pintar */
        }
      }
    }
    if (highlightIndex >= 0) {
      const point = points[highlightIndex]
      if (point) {
        const halo = document.createElementNS(SVG_NS, 'circle')
        halo.setAttribute('class', 'pn-halo')
        halo.setAttribute('cx', String(point.x))
        halo.setAttribute('cy', String(point.y))
        halo.setAttribute('r', '6')
        wires.appendChild(halo)
      }
    }
  }

  const updateDetail = (link: HTMLAnchorElement | null): void => {
    const canShow = expanded() && !menuOpen && link !== null
    island.classList.toggle('has-detail', canShow)
    if (!link || !canShow) return
    const index = links.indexOf(link)
    detailIndex.textContent = String(index + 1).padStart(2, '0')
    detailTitle.textContent = linkLabel(link)
    detailDesc.textContent = link.dataset.description ?? ''
  }

  const updateActiveIsland = (link: HTMLAnchorElement | undefined): void => {
    if (!link) {
      activeIsland.classList.remove('is-visible')
      activeIsland.style.width = '0px'
      return
    }
    const navRect = nav.getBoundingClientRect()
    const linkRect = link.getBoundingClientRect()
    activeIsland.style.width = `${linkRect.width}px`
    activeIsland.style.transform = `translate(${linkRect.left - navRect.left}px, -50%)`
    activeIsland.classList.add('is-visible')
  }

  const applyActive = (): void => {
    for (const link of links) {
      if (link.dataset.id === activeId) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    syncMobileActive()
    updateHighlight()
  }

  const syncMobileActive = (): void => {
    if (!mobilePanel) return
    for (const link of Array.from(
      mobilePanel.querySelectorAll<HTMLAnchorElement>('.pn-mobile-link')
    )) {
      if (link.dataset.id === activeId) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
  }

  const updateHighlight = (): void => {
    const highlightId = hoveredId ?? focusedId ?? activeId
    for (const link of links) {
      const isHighlighted = link.dataset.id === highlightId
      link.classList.toggle('is-highlighted', isHighlighted)
      if (isHighlighted) link.dataset.active = 'true'
      else delete link.dataset.active
    }
    const highlighted = linkById(highlightId)
    updateActiveIsland(highlighted)
    updateDetail(linkById(hoveredId ?? focusedId) ?? null)
    renderWires(highlightId)
    mark?.classList.toggle('is-active', Boolean(highlightId))
  }

  const clearLeaveTimer = (): void => {
    if (leaveTimer !== null) {
      window.clearTimeout(leaveTimer)
      leaveTimer = null
    }
  }

  const openHover = (): void => {
    clearLeaveTimer()
    hovered = true
    syncExpanded()
  }

  const scheduleClose = (): void => {
    clearLeaveTimer()
    leaveTimer = window.setTimeout(() => {
      leaveTimer = null
      hovered = false
      hoveredId = null
      syncExpanded()
    }, 240)
  }

  island.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') openHover()
  })
  island.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') scheduleClose()
  })

  island.addEventListener('focusin', (event) => {
    focusedWithin = true
    const target = event.target
    const link =
      target instanceof Element ? target.closest<HTMLAnchorElement>('[data-pn-link]') : null
    focusedId = link?.dataset.id ?? null
    syncExpanded()
  })

  island.addEventListener('focusout', (event) => {
    const next = event.relatedTarget
    if (next instanceof Node && island.contains(next)) return
    focusedWithin = false
    focusedId = null
    syncExpanded()
  })

  brand.addEventListener('mouseenter', () => {
    hoveredId = null
    updateHighlight()
  })

  for (const link of links) {
    link.addEventListener('mouseenter', () => {
      hoveredId = link.dataset.id ?? null
      updateHighlight()
    })
    link.addEventListener('focus', () => {
      focusedId = link.dataset.id ?? null
      updateHighlight()
    })
    link.addEventListener('blur', () => {
      if (focusedId === link.dataset.id) {
        focusedId = null
        updateHighlight()
      }
    })
  }

  nav.addEventListener('pointerleave', () => {
    hoveredId = null
    updateHighlight()
  })

  const computeRoute = (): void => {
    const pathname = window.location.pathname
    const hash = window.location.hash.replace('#', '')
    if (pathname === '/') {
      const hashLink = links.find((link) => link.dataset.id === hash)
      activeId = sectionId ?? hashLink?.dataset.id ?? null
      applyActive()
      return
    }
    const routeLink = links.find((link) => {
      if (link.target === '_blank') return false
      const href = link.getAttribute('href') ?? ''
      if (/^https?:/i.test(href)) return false
      const base = href.replace(/\/#.*$/, '').replace(/#.*$/, '')
      if (base.length <= 1) return false
      return pathname === base || pathname.startsWith(`${base}/`)
    })
    activeId = routeLink?.dataset.id ?? null
    applyActive()
  }

  window.addEventListener('popstate', computeRoute)
  window.addEventListener('hashchange', computeRoute)

  if (window.location.pathname === '/' && typeof IntersectionObserver !== 'undefined') {
    const sectionLinks = links.filter((link) => (link.getAttribute('href') ?? '').startsWith('/#'))
    const sections = sectionLinks
      .map((link) => document.getElementById(link.dataset.id ?? ''))
      .filter((section): section is HTMLElement => Boolean(section))
    if (sections.length > 0) {
      const visible = new Map<string, number>()
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio)
            else visible.delete(entry.target.id)
          }
          const best = [...visible.entries()].sort((a, b) => b[1] - a[1])[0]
          sectionId = best ? best[0] : null
          computeRoute()
        },
        { rootMargin: '-32% 0px -48% 0px', threshold: [0.05, 0.2, 0.45, 0.7] }
      )
      for (const section of sections) observer.observe(section)
    }
  }

  // Scroll: la isla se compacta
  const onScroll = (): void => {
    island.classList.toggle('is-compact', window.scrollY > 24)
  }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })

  // Medición: ancho exacto de expansión y nodos para los cables
  let resizeFrame = 0
  const scheduleMeasure = (): void => {
    if (resizeFrame) return
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      measure()
      updateHighlight()
    })
  }
  scheduleMeasure()
  window.addEventListener('resize', scheduleMeasure)
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(inner)
    observer.observe(island)
  }
  document.fonts?.ready.then(scheduleMeasure).catch(() => undefined)

  // Menú móvil
  const ariaLabelFor = (open: boolean): string =>
    open
      ? (island.dataset.closeLabel ?? menuButton.getAttribute('aria-label') ?? '')
      : (island.dataset.openLabel ?? menuButton.getAttribute('aria-label') ?? '')

  const panelFocusables = (panel: HTMLElement): HTMLElement[] => [
    menuButton,
    ...Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
  ]

  const onDocumentKeydown = (event: KeyboardEvent): void => {
    if (!menuOpen || !mobilePanel) return
    if (event.key === 'Escape') {
      closeMenu(true)
      return
    }
    if (event.key !== 'Tab') return
    const items = panelFocusables(mobilePanel)
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) return
    const active = document.activeElement
    if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const onDocumentPointerDown = (event: PointerEvent): void => {
    if (!menuOpen) return
    if (!(event.target instanceof Node)) return
    if (!shell.contains(event.target)) closeMenu(false)
  }

  const onWindowResize = (): void => {
    if (menuOpen && desktopQuery.matches) closeMenu(false)
  }

  const createPanel = (): HTMLElement => {
    const panel = document.createElement('div')
    panel.id = 'site-mobile-menu'
    panel.className = 'pn-mobile-panel'

    const navEl = document.createElement('nav')
    navEl.className = 'pn-mobile-nav'
    navEl.setAttribute('aria-label', island.dataset.mobileNavLabel ?? '')

    links.forEach((link, index) => {
      const item = document.createElement('a')
      item.className = 'pn-mobile-link'
      item.href = link.getAttribute('href') ?? '#'
      item.dataset.id = link.dataset.id ?? ''
      item.style.setProperty('--i', String(index))
      if (link.target) {
        item.target = link.target
        item.rel = link.rel || 'noopener noreferrer'
      }
      if (link.dataset.id === activeId) item.setAttribute('aria-current', 'page')
      const number = document.createElement('span')
      number.className = 'pn-mobile-index'
      number.setAttribute('aria-hidden', 'true')
      number.textContent = String(index + 1).padStart(2, '0')
      const dot = document.createElement('span')
      dot.className = 'pn-mobile-dot'
      dot.setAttribute('aria-hidden', 'true')
      const copy = document.createElement('span')
      copy.className = 'pn-mobile-copy'
      const label = document.createElement('span')
      label.className = 'pn-mobile-label'
      label.textContent = linkLabel(link)
      const desc = document.createElement('span')
      desc.className = 'pn-mobile-desc'
      desc.textContent = link.dataset.description ?? ''
      copy.append(label, desc)
      item.append(number, dot, copy)
      if (link.target === '_blank') {
        const ext = document.createElement('span')
        ext.className = 'pn-mobile-ext'
        ext.setAttribute('aria-hidden', 'true')
        ext.textContent = '↗'
        item.append(ext)
      }
      item.addEventListener('click', () => closeMenu(false))
      navEl.append(item)
    })
    panel.append(navEl)

    const actions = document.createElement('div')
    actions.className = 'pn-mobile-actions'
    const sourceLogin = shell.querySelector<HTMLAnchorElement>('.pn-actions .pn-login')
    const sourceCta = shell.querySelector<HTMLAnchorElement>('.pn-actions .pn-cta')
    if (sourceLogin) {
      const login = sourceLogin.cloneNode(true) as HTMLAnchorElement
      login.addEventListener('click', () => closeMenu(false))
      actions.append(login)
    }
    if (sourceCta) {
      const cta = sourceCta.cloneNode(true) as HTMLAnchorElement
      cta.addEventListener('click', () => closeMenu(false))
      actions.append(cta)
    }
    panel.append(actions)
    return panel
  }

  const closeMenu = (restoreFocus: boolean): void => {
    if (!menuOpen) return
    menuOpen = false
    menuButton.setAttribute('aria-expanded', 'false')
    menuButton.setAttribute('aria-label', ariaLabelFor(false))
    menuButton.classList.remove('is-open')
    island.classList.remove('is-menu-open')
    document.removeEventListener('keydown', onDocumentKeydown)
    document.removeEventListener('pointerdown', onDocumentPointerDown)
    window.removeEventListener('resize', onWindowResize)
    const panel = mobilePanel
    mobilePanel = null
    if (panel) {
      panel.classList.remove('is-open')
      const delay = reduceMotion.matches ? 0 : 240
      if (closePanelTimer !== null) window.clearTimeout(closePanelTimer)
      closePanelTimer = window.setTimeout(() => {
        closePanelTimer = null
        panel.remove()
      }, delay)
    }
    if (restoreFocus) menuButton.focus()
    syncExpanded()
  }

  const openMenu = (): void => {
    if (menuOpen) return
    if (closePanelTimer !== null) {
      window.clearTimeout(closePanelTimer)
      closePanelTimer = null
    }
    mobilePanel?.remove()
    menuOpen = true
    menuButton.setAttribute('aria-expanded', 'true')
    menuButton.setAttribute('aria-label', ariaLabelFor(true))
    menuButton.classList.add('is-open')
    island.classList.add('is-menu-open')
    const panel = createPanel()
    mobilePanel = panel
    shell.append(panel)
    syncExpanded()
    requestAnimationFrame(() => {
      panel.classList.add('is-open')
      panel.querySelector<HTMLElement>('.pn-mobile-link')?.focus()
    })
    document.addEventListener('keydown', onDocumentKeydown)
    document.addEventListener('pointerdown', onDocumentPointerDown)
    window.addEventListener('resize', onWindowResize)
  }

  menuButton.addEventListener('click', () => {
    if (menuOpen) closeMenu(false)
    else openMenu()
  })

  // Estado inicial
  computeRoute()
  measure()
  updateHighlight()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPillNavbar, { once: true })
} else {
  initPillNavbar()
}
