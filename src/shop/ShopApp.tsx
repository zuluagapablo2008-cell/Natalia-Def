import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { phoneDisplay, whatsappLink } from '../brand.ts'
import { myOrders, useCart } from '../data/cart.tsx'
import { useCatalog } from '../data/hooks.tsx'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { Icon, WhatsAppIcon } from '../ui/Icon.tsx'
import { Logo } from '../ui/Logo.tsx'
import { useGlider, useScrollReveal } from '../ui/motion.tsx'
import { HScroll } from '../ui/HScroll.tsx'
import { useFavorites } from '../data/favorites.tsx'
import { Favorites } from './pages/Favorites.tsx'
import { CartDrawer } from './CartDrawer.tsx'
import { Catalog } from './pages/Catalog.tsx'
import { Checkout } from './pages/Checkout.tsx'
import { Home } from './pages/Home.tsx'
import { MyOrders } from './pages/MyOrders.tsx'
import { OrderPage } from './pages/OrderPage.tsx'
import { Policies } from './pages/Policies.tsx'
import { Privacy, Terms } from './pages/Legal.tsx'
import { ProductPage } from './pages/ProductPage.tsx'
import { RecipePage, Recipes } from './pages/Recipes.tsx'
import { sellable } from '../domain/pricing.ts'

function Header() {
  const cart = useCart()
  const catalog = useCatalog()
  const snap = useSnapshot()
  const store = useStore()
  const mine = myOrders()
  // Trae los pedidos de este celular para saber si hay respuestas de la tienda.
  const mineKey = mine.join(',')
  useEffect(() => { mineKey.split(',').filter(Boolean).slice(0, 8).forEach(c => { void store.loadOrder(c) }) }, [store, mineKey])
  const attention = snap.orders.some(o => mine.includes(o.code) && (o.customerUnread ?? 0) > 0)
  const nav = useNavigate()
  const { pathname } = useLocation()
  const navRef = useGlider<HTMLElement>(pathname)
  const chipsRef = useGlider<HTMLElement>(pathname)
  const fav = useFavorites()
  const [searching, setSearching] = useState(false)
  const [q, setQ] = useState('')
  const [bump, setBump] = useState(false)

  useEffect(() => {
    if (!cart.count) return
    setBump(true)
    const t = setTimeout(() => setBump(false), 400)
    return () => clearTimeout(t)
  }, [cart.count])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!q.trim()) return
    nav(`/tienda?q=${encodeURIComponent(q.trim())}`)
    setSearching(false)
  }

  // Solo las categorías que ya tienen productos. Pollo o cerdo aparecen cuando la dueña les agregue uno.
  const sorted = catalog.categories
    .filter(c => catalog.products.some(p => p.categoryId === c.id && sellable(p, catalog)))
    .sort((a, b) => a.position - b.position)

  return (
    <header className="hdr">
      <div className="hdr-row wrap">
        <Link to="/" aria-label="Inicio"><Logo light /></Link>
        <HScroll as="nav" wrapClass="hs-hdr-nav" className="hdr-nav glider" scrollRef={navRef} active={pathname} aria-label="Categorías">
          <NavLink to="/tienda" end>Todo</NavLink>
          {sorted.map(c => <NavLink key={c.id} to={`/categoria/${c.slug}`}>{c.name}</NavLink>)}
        </HScroll>
        <NavLink to="/recetas" className="hdr-recipes hdr-recipes-top"><Icon name="chef" size={17} /> Recetas</NavLink>
        <div className="hdr-actions">
          <button className="icon-btn" aria-label="Buscar" onClick={() => setSearching(s => !s)}><Icon name="search" /></button>
          <Link to="/favoritos" className="icon-btn hdr-fav" aria-label={`Favoritos, ${fav.ids.length}`}>
            <Icon name="heart" />
            {fav.ids.length > 0 && <span className="hdr-fav-n">{fav.ids.length}</span>}
          </Link>
          <Link to="/mis-pedidos" className="hdr-orders" aria-label={attention ? 'Tus pedidos, hay novedades' : 'Tus pedidos'}>
            <Icon name="box" /> <span>Tus pedidos</span>
            {attention && <span className="hdr-orders-dot" />}
          </Link>
          <button className={`cart-btn ${bump ? 'bump' : ''}`} onClick={() => cart.setOpen(true)} aria-label={`Carrito, ${cart.count} productos`}>
            <Icon name="cart" />
            {cart.count > 0 && <span className="cart-count">{cart.count}</span>}
          </button>
        </div>
      </div>
      {searching && (
        <form className="hdr-search wrap" onSubmit={submit} role="search">
          <Icon name="search" size={18} />
          <input autoFocus className="input" placeholder="Busca salmón, camarón, kit de sushi" value={q} onChange={e => setQ(e.target.value)} />
          <button type="submit" className="btn btn-primary btn-sm">Buscar</button>
        </form>
      )}
      <div className="hdr-chips-row">
        <HScroll as="nav" wrapClass="hs-hdr-chips" className="hdr-chips glider" scrollRef={chipsRef} active={pathname} aria-label="Categorías">
          <NavLink to="/tienda" end>Todo</NavLink>
          {sorted.map(c => <NavLink key={c.id} to={`/categoria/${c.slug}`}>{c.name}</NavLink>)}
        </HScroll>
        <NavLink to="/recetas" className="hdr-recipes"><Icon name="chef" size={16} /> Recetas</NavLink>
      </div>
    </header>
  )
}

/** Acepta "@usuario" o el enlace completo. */
function socialUrl(value: string, base: string) {
  const v = value.trim()
  if (!v) return ''
  if (/^https?:\/\//.test(v)) return v
  return base + v.replace(/^@/, '')
}

function Footer() {
  const { settings } = useCatalog()
  const socials = ([
    ['Instagram', socialUrl(settings.instagram, 'https://www.instagram.com/')],
    ['Facebook', socialUrl(settings.facebook, 'https://www.facebook.com/')],
    ['TikTok', socialUrl(settings.tiktok, 'https://www.tiktok.com/@')],
  ] as const).filter(([, url]) => url)
  return (
    <footer className="ftr">
      <div className="wrap ftr-grid">
        <div>
          <Logo light />
          <p className="ftr-tag">{settings.tagline}{settings.tagline ? '. ' : ''}Productos del mar seleccionados, empacados al vacío y entregados en frío{settings.city ? ` en ${settings.city}` : ''}.</p>
          {socials.length > 0 && (
            <div className="ftr-social">
              {socials.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer">{label}</a>)}
            </div>
          )}
        </div>
        <div>
          <h4>Tienda</h4>
          <Link to="/tienda">Todos los productos</Link>
          <Link to="/recetas">Recetas</Link>
          <Link to="/mis-pedidos">Mis pedidos</Link>
          <Link to="/favoritos">Favoritos</Link>
          {settings.policies && <Link to="/politicas">Envíos y devoluciones</Link>}
        </div>
        <div>
          <h4>Contacto</h4>
          <a href={whatsappLink('Hola, tengo una pregunta', settings.whatsapp)} target="_blank" rel="noreferrer">WhatsApp {phoneDisplay(settings.whatsapp)}</a>
          {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
          {settings.address && <span>{settings.address}</span>}
          <span>{settings.hours}</span>
        </div>
      </div>
      <div className="wrap ftr-legal">
        <span>© {new Date().getFullYear()} {settings.storeName}</span>
        <nav className="ftr-docs" aria-label="Documentos legales">
          <Link to="/terminos">Términos y condiciones</Link>
          <Link to="/privacidad">Política de privacidad</Link>
        </nav>
        <span>Pagos seguros con Wompi</span>
      </div>
    </footer>
  )
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

/** Mientras llega el catálogo se ve la forma de la página con un brillo que pasa, no una pantalla vacía. */
function LoadingPage() {
  return (
    <div className="wrap page-pad sk-page" aria-label="Cargando la tienda" role="status">
      <div className="sk-hero">
        <div className="sk-col"><span className="sk sk-line sk-w40" /><span className="sk sk-title" /><span className="sk sk-title sk-w70" /><span className="sk sk-line sk-w80" /><span className="sk sk-btn" /></div>
        <span className="sk sk-circle" />
      </div>
      <div className="pgrid">
        {[0, 1, 2, 3].map(i => <div key={i} className="sk-card"><span className="sk sk-img" /><span className="sk sk-line sk-w80" /><span className="sk sk-line sk-w40" /></div>)}
      </div>
    </div>
  )
}

export function ShopApp() {
  useScrollReveal()
  const snap = useSnapshot()
  const { settings } = snap.catalog
  const { pathname } = useLocation()
  const inCheckout = pathname === '/pagar'
  useEffect(() => { document.title = settings.storeName }, [settings.storeName])
  return (
    <div className="shop">
      <ScrollTop />
      {!settings.open ? (
        <div className="notice notice-closed">{settings.closedMessage || 'En este momento no estamos recibiendo pedidos. Puedes ver el catálogo y escribirnos por WhatsApp.'}</div>
      ) : settings.notice ? (
        <div className="notice"><Icon name="snow" size={15} /> {settings.notice}</div>
      ) : null}
      <Header />
      {snap.error && <div className="notice notice-closed">{snap.error}</div>}
      <main className="shop-main">
        {!snap.ready ? <LoadingPage /> : (
        <div className="page-in" key={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tienda" element={<Catalog />} />
          <Route path="/categoria/:slug" element={<Catalog />} />
          <Route path="/producto/:slug" element={<ProductPage />} />
          <Route path="/pagar" element={<Checkout />} />
          <Route path="/pedido/:code" element={<OrderPage />} />
          <Route path="/mis-pedidos" element={<MyOrders />} />
          <Route path="/politicas" element={<Policies />} />
          <Route path="/terminos" element={<Terms />} />
          <Route path="/privacidad" element={<Privacy />} />
          <Route path="/recetas" element={<Recipes />} />
          <Route path="/recetas/:slug" element={<RecipePage />} />
          <Route path="/favoritos" element={<Favorites />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
        )}
      </main>
      <Footer />
      <CartDrawer />
      {!inCheckout && !pathname.startsWith('/producto/') && (
        <a className="wa-float" href={whatsappLink('Hola, quiero hacer una pregunta sobre un producto', settings.whatsapp)} target="_blank" rel="noreferrer" aria-label="Escríbenos por WhatsApp">
          <WhatsAppIcon size={26} />
        </a>
      )}
    </div>
  )
}

function NotFound() {
  return (
    <div className="wrap page-pad center-col">
      <h1 className="display h-page">No encontramos esta página</h1>
      <p className="muted">Puede que el enlace esté mal escrito o que el producto ya no esté.</p>
      <Link className="btn btn-primary" to="/tienda">Ver productos</Link>
    </div>
  )
}
