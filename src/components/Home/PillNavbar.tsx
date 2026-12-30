import type { CSSProperties } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

export interface PillNavLink {
  id: string
  label: string
  href: string
  description: string
  external?: boolean
}

export interface PillNavbarProps {
  brandName: string
  homeLabel: string
  navLabel: string
  mobileNavLabel: string
  links: PillNavLink[]
  loginLabel: string
  createNodeLabel: string
  loginHref: string
  appHref: string
  openMenuLabel: string
  closeMenuLabel: string
  exploreLabel: string
  expandHint: string
}

interface Point {
  x: number
  y: number
}

interface WireSegment {
  from: { id: string; x: number; y: number }
  to: { id: string; x: number; y: number }
  d: string
}

const EASE = [0.22, 1, 0.36, 1] as const

function samePoints(a: Record<string, Point>, b: Record<string, Point>): boolean {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    const pa = a[key]
    const pb = b[key]
    if (!pa || !pb) return false
    if (Math.abs(pa.x - pb.x) > 0.5 || Math.abs(pa.y - pb.y) > 0.5) return false
  }
  return true
}

function NodeCluster({ active, reduce }: { active: boolean; reduce: boolean }) {
  return (
    <svg className="pn-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <motion.path
        d="M18 8 L7.5 25 M18 8 L28.5 25 M7.5 25 L28.5 25"
        stroke="rgba(244,244,250,0.42)"
        strokeWidth="1.6"
        strokeLinecap="round"
        animate={reduce ? undefined : { opacity: active ? 0.95 : 0.62 }}
        transition={{ duration: 0.45, ease: EASE }}
      />
      <motion.circle
        cx="18"
        cy="8"
        r="3.1"
        fill="#F4F4FA"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        animate={reduce ? undefined : { scale: [1, 1.2, 1] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.circle
        cx="7.5"
        cy="25"
        r="3.6"
        fill="#9C94FF"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        animate={reduce ? undefined : { scale: [1, 1.24, 1], opacity: [1, 0.82, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.35 }}
      />
      <motion.circle
        cx="28.5"
        cy="25"
        r="3.6"
        fill="#9C94FF"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        animate={reduce ? undefined : { scale: [1, 1.24, 1], opacity: [1, 0.82, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.85 }}
      />
      <circle cx="18" cy="8" r="1.2" fill="#5B4FE8" />
      <circle cx="7.5" cy="25" r="1.25" fill="#FFFFFF" />
      <circle cx="28.5" cy="25" r="1.25" fill="#FFFFFF" />
    </svg>
  )
}

function ExpandNodes({ reduce }: { reduce: boolean }) {
  return (
    <svg className="pn-handle-nodes" viewBox="0 0 30 14" fill="none" aria-hidden="true">
      <motion.path
        d="M5 7 L15 4 L25 7"
        stroke="rgba(200, 194, 255, 0.5)"
        strokeWidth="1.2"
        strokeLinecap="round"
        animate={reduce ? undefined : { opacity: [0.55, 0.95, 0.55] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <circle cx="5" cy="7" r="2.1" fill="#9C94FF" />
      <circle cx="15" cy="4" r="2.4" fill="#F4F4FA" />
      <circle cx="25" cy="7" r="2.1" fill="#9C94FF" />
    </svg>
  )
}

export default function PillNavbar({
  brandName,
  homeLabel,
  navLabel,
  mobileNavLabel,
  links,
  loginLabel,
  createNodeLabel,
  loginHref,
  appHref,
  openMenuLabel,
  closeMenuLabel,
  exploreLabel,
  expandHint
}: PillNavbarProps) {
  const reduce = Boolean(useReducedMotion())
  const shellRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const dotRefs = useRef<Record<string, HTMLSpanElement | null>>({})
  const leaveTimer = useRef<number | null>(null)

  const [hovered, setHovered] = useState(false)
  const [focusedWithin, setFocusedWithin] = useState(false)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [sectionId, setSectionId] = useState<string | null>(null)
  const [compact, setCompact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [points, setPoints] = useState<Record<string, Point>>({})
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [expandWidth, setExpandWidth] = useState(0)

  const expanded = hovered || focusedWithin || menuOpen
  const highlightId = hoveredId ?? focusedId ?? activeId
  const detailLink = useMemo(() => {
    const id = hoveredId ?? focusedId
    return id ? links.find((link) => link.id === id) : undefined
  }, [links, hoveredId, focusedId])
  const showDetail = expanded && !menuOpen && Boolean(detailLink)

  // Ruta activa por pathname/hash
  useEffect(() => {
    const updateRoute = () => {
      const pathname = window.location.pathname
      const hash = window.location.hash.replace('#', '')
      const hashLink = links.find((link) => link.id === hash)
      if (hashLink) {
        setActiveId(hashLink.id)
        return
      }
      const routeLink = links.find((link) => {
        if (link.external) return false
        const base = link.href.replace(/\/#.*$/, '').replace(/#.*$/, '')
        if (base.length <= 1) return false
        return pathname === base || pathname.startsWith(`${base}/`)
      })
      setActiveId(routeLink?.id ?? null)
    }
    updateRoute()
    window.addEventListener('popstate', updateRoute)
    window.addEventListener('hashchange', updateRoute)
    return () => {
      window.removeEventListener('popstate', updateRoute)
      window.removeEventListener('hashchange', updateRoute)
    }
  }, [links])

  // Sección visible en la landing para resaltar el nodo correspondiente
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return
    if (window.location.pathname !== '/') return
    const ids = links.filter((link) => link.href.startsWith('/#')).map((link) => link.id)
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section))
    if (sections.length === 0) return

    const visible = new Map<string, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio)
          else visible.delete(entry.target.id)
        }
        const best = [...visible.entries()].sort((a, b) => b[1] - a[1])[0]
        setSectionId(best ? best[0] : null)
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: [0.05, 0.2, 0.45, 0.7] }
    )
    for (const section of sections) observer.observe(section)
    return () => observer.disconnect()
  }, [links])

  useEffect(() => {
    if (!activeId && sectionId) setActiveId(sectionId)
  }, [activeId, sectionId])

  // Scroll: isla más compacta
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Menú móvil: foco inicial, trampa de Tab, Escape y clic fuera
  useEffect(() => {
    if (!menuOpen) return
    const panel = panelRef.current
    const button = menuButtonRef.current
    const focusTimer = window.requestAnimationFrame(() => {
      panel?.querySelector<HTMLElement>('.pn-mobile-link')?.focus()
    })
    const focusables = () => {
      if (!panel || !button) return []
      return [
        button,
        ...Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
      ]
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        button?.focus()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusables()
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
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return
      if (!shellRef.current?.contains(event.target)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.cancelAnimationFrame(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen])

  useEffect(() => {
    return () => {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current)
    }
  }, [])

  // Medir nodos para dibujar la red de conexiones
  const measure = useCallback(() => {
    const nav = navRef.current
    if (!nav) return
    const inner = innerRef.current
    if (inner) {
      const nextWidth = Math.ceil(inner.getBoundingClientRect().width)
      setExpandWidth((prev) => (Math.abs(prev - nextWidth) > 0.5 ? nextWidth : prev))
    }
    const rect = nav.getBoundingClientRect()
    const nextPoints: Record<string, Point> = {}
    for (const link of links) {
      const dot = dotRefs.current[link.id]
      if (!dot || dot.offsetParent === null) continue
      const dotRect = dot.getBoundingClientRect()
      nextPoints[link.id] = {
        x: dotRect.left - rect.left + dotRect.width / 2,
        y: dotRect.top - rect.top + dotRect.height / 2
      }
    }
    setSize({ width: rect.width, height: rect.height })
    setPoints((prev) => (samePoints(prev, nextPoints) ? prev : nextPoints))
  }, [links])

  useEffect(() => {
    let cancelled = false
    const run = () => {
      if (!cancelled) measure()
    }
    run()
    const raf = window.requestAnimationFrame(run)
    const pill = pillRef.current
    const nav = navRef.current
    const inner = innerRef.current
    let observer: ResizeObserver | undefined
    if ((pill || nav || inner) && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(run)
      if (pill) observer.observe(pill)
      if (nav) observer.observe(nav)
      if (inner) observer.observe(inner)
    }
    window.addEventListener('resize', run)
    document.fonts?.ready.then(run).catch(() => undefined)
    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('resize', run)
    }
  }, [measure, compact, menuOpen, expanded])

  const openHover = () => {
    if (leaveTimer.current) {
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = null
    }
    setHovered(true)
  }

  const closeHover = () => {
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null
      setHovered(false)
      setHoveredId(null)
    }, 240)
  }

  const orderedPoints = useMemo(
    () =>
      links
        .map((link) => {
          const point = points[link.id]
          return point ? { id: link.id, x: point.x, y: point.y } : null
        })
        .filter((point): point is { id: string; x: number; y: number } => Boolean(point)),
    [links, points]
  )

  const wireSegments = useMemo<WireSegment[]>(() => {
    const segments: WireSegment[] = []
    const maxY = orderedPoints.reduce((max, point) => Math.max(max, point.y), 0)
    const controlY = maxY + 9
    for (let index = 0; index < orderedPoints.length - 1; index += 1) {
      const from = orderedPoints[index]
      const to = orderedPoints[index + 1]
      if (!from || !to) continue
      const midX = (from.x + to.x) / 2
      segments.push({
        from,
        to,
        d: `M ${from.x} ${from.y} Q ${midX} ${controlY} ${to.x} ${to.y}`
      })
    }
    return segments
  }, [orderedPoints])

  const activePoint = highlightId ? points[highlightId] : undefined
  const detailIndex = detailLink ? links.findIndex((link) => link.id === detailLink.id) : -1

  const spring = reduce
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 170, damping: 27, mass: 0.9 }

  return (
    <div className="pn-shell" ref={shellRef}>
      <motion.div
        ref={pillRef}
        className={`pn-island${compact ? ' is-compact' : ''}${menuOpen ? ' is-menu-open' : ''}${
          expanded ? ' is-expanded' : ''
        }`}
        initial={reduce ? false : { y: -20, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={
          reduce ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 28, mass: 0.95 }
        }
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') openHover()
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') closeHover()
        }}
        onFocusCapture={() => setFocusedWithin(true)}
        onBlurCapture={(event) => {
          const next = event.relatedTarget
          if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
            setFocusedWithin(false)
          }
        }}
      >
        <div className="pn-row">
          <a
            className="pn-brand"
            href="/"
            aria-label={homeLabel}
            onMouseEnter={() => setHoveredId(null)}
          >
            <NodeCluster active={Boolean(highlightId)} reduce={reduce} />
            <span className="pn-brand-name">{brandName}</span>
          </a>

          <div
            className="pn-expand"
            style={{ '--pn-expand-w': `${expandWidth || 640}px` } as CSSProperties}
          >
            <div className="pn-expand-inner" ref={innerRef}>
              <nav
                ref={navRef}
                className="pn-nav"
                aria-label={navLabel}
                onMouseLeave={() => setHoveredId(null)}
              >
                {expanded && wireSegments.length > 0 && size.width > 0 ? (
                  <svg
                    className="pn-wires"
                    width={size.width}
                    height={size.height}
                    aria-hidden="true"
                  >
                    {wireSegments.map((segment) => (
                      <path
                        key={`${segment.from.id}-${segment.to.id}`}
                        className="pn-wire"
                        d={segment.d}
                      />
                    ))}
                    {wireSegments.map((segment) => {
                      if (segment.from.id !== highlightId && segment.to.id !== highlightId) {
                        return null
                      }
                      return (
                        <motion.path
                          key={`active-${segment.from.id}-${segment.to.id}`}
                          className="pn-wire pn-wire--active"
                          d={segment.d}
                          initial={
                            reduce ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }
                          }
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ duration: reduce ? 0 : 0.62, ease: EASE }}
                        />
                      )
                    })}
                    {activePoint ? (
                      <motion.circle
                        key={`halo-${highlightId}`}
                        className="pn-halo"
                        cx={activePoint.x}
                        cy={activePoint.y}
                        r={6}
                        style={{
                          transformBox: 'fill-box',
                          transformOrigin: 'center'
                        }}
                        initial={{ scale: 1, opacity: 0.55 }}
                        animate={
                          reduce
                            ? { scale: 1.25, opacity: 0.35 }
                            : { scale: [1, 1.75, 1], opacity: [0.55, 0.1, 0.55] }
                        }
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
                        }
                      />
                    ) : null}
                  </svg>
                ) : null}

                {links.map((link) => {
                  const highlighted = highlightId === link.id
                  return (
                    <a
                      key={link.id}
                      className={`pn-link${highlighted ? ' is-highlighted' : ''}`}
                      href={link.href}
                      data-active={highlighted ? 'true' : undefined}
                      aria-current={activeId === link.id ? 'page' : undefined}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                      onMouseEnter={() => setHoveredId(link.id)}
                      onFocus={() => setFocusedId(link.id)}
                      onBlur={() =>
                        setFocusedId((current) => (current === link.id ? null : current))
                      }
                    >
                      {highlighted ? (
                        <motion.span
                          layoutId="pn-active-island"
                          className="pn-active-island"
                          transition={spring}
                        />
                      ) : null}
                      <span
                        className="pn-dot"
                        ref={(element) => {
                          dotRefs.current[link.id] = element
                        }}
                        aria-hidden="true"
                      />
                      <span className="pn-link-label">{link.label}</span>
                      {link.external ? (
                        <span className="pn-link-ext" aria-hidden="true">
                          ↗
                        </span>
                      ) : null}
                    </a>
                  )
                })}
              </nav>

              <span className="pn-divider" aria-hidden="true" />

              <div className="pn-actions">
                <motion.a
                  className="pn-login"
                  href={loginHref}
                  data-auth-cta
                  whileHover={reduce ? undefined : { y: -1 }}
                  whileTap={reduce ? undefined : { scale: 0.96 }}
                >
                  {loginLabel}
                </motion.a>
                <motion.a
                  className="pn-cta"
                  href={appHref}
                  whileHover={reduce ? undefined : { y: -1, scale: 1.03 }}
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                >
                  <span className="pn-cta-dot" aria-hidden="true" />
                  {createNodeLabel}
                </motion.a>
              </div>
            </div>
          </div>

          <span className="pn-handle" title={expandHint} aria-hidden="true">
            <ExpandNodes reduce={reduce} />
            <span className="pn-handle-label">{exploreLabel}</span>
          </span>

          <button
            ref={menuButtonRef}
            type="button"
            className="pn-menu-button"
            aria-expanded={menuOpen}
            aria-controls="site-mobile-menu"
            aria-label={menuOpen ? closeMenuLabel : openMenuLabel}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <motion.span
              className="pn-bar"
              animate={reduce ? undefined : { y: menuOpen ? 5 : 0, rotate: menuOpen ? 45 : 0 }}
              transition={spring}
            />
            <motion.span
              className="pn-bar"
              animate={
                reduce ? undefined : { opacity: menuOpen ? 0 : 1, scaleX: menuOpen ? 0.4 : 1 }
              }
              transition={spring}
            />
            <motion.span
              className="pn-bar"
              animate={reduce ? undefined : { y: menuOpen ? -5 : 0, rotate: menuOpen ? -45 : 0 }}
              transition={spring}
            />
          </button>
        </div>

        <AnimatePresence initial={false} mode="wait">
          {showDetail && detailLink ? (
            <motion.div
              key={detailLink.id}
              className="pn-detail"
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: reduce ? 0 : 0.45, ease: EASE }}
            >
              <div className="pn-detail-inner">
                <span className="pn-detail-index" aria-hidden="true">
                  {String(detailIndex + 1).padStart(2, '0')}
                </span>
                <span className="pn-detail-dot" aria-hidden="true" />
                <span className="pn-detail-copy">
                  <strong className="pn-detail-title">{detailLink.label}</strong>
                  <span className="pn-detail-desc">{detailLink.description}</span>
                </span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            ref={panelRef}
            id="site-mobile-menu"
            className="pn-mobile-panel"
            initial={reduce ? false : { opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
            transition={
              reduce ? { duration: 0 } : { type: 'spring', stiffness: 190, damping: 30, mass: 0.95 }
            }
          >
            <nav className="pn-mobile-nav" aria-label={mobileNavLabel}>
              {links.map((link, index) => (
                <motion.a
                  key={link.id}
                  className="pn-mobile-link"
                  href={link.href}
                  aria-current={activeId === link.id ? 'page' : undefined}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  onClick={() => setMenuOpen(false)}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: reduce ? 0 : 0.06 * index,
                    duration: reduce ? 0 : 0.36,
                    ease: EASE
                  }}
                >
                  <span className="pn-mobile-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="pn-mobile-dot" aria-hidden="true" />
                  <span className="pn-mobile-copy">
                    <span className="pn-mobile-label">{link.label}</span>
                    <span className="pn-mobile-desc">{link.description}</span>
                  </span>
                  {link.external ? (
                    <span className="pn-mobile-ext" aria-hidden="true">
                      ↗
                    </span>
                  ) : null}
                </motion.a>
              ))}
            </nav>
            <div className="pn-mobile-actions">
              <a
                className="pn-login"
                href={loginHref}
                data-auth-cta
                onClick={() => setMenuOpen(false)}
              >
                {loginLabel}
              </a>
              <a className="pn-cta" href={appHref} onClick={() => setMenuOpen(false)}>
                <span className="pn-cta-dot" aria-hidden="true" />
                {createNodeLabel}
              </a>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
