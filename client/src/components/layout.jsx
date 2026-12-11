import { useEffect, useRef, useState } from 'react';
import { FiFacebook, FiHeart, FiInstagram, FiMenu, FiSearch, FiShoppingBag, FiTrash2, FiUser, FiX, FiYoutube } from 'react-icons/fi';
import { SiTiktok } from 'react-icons/si';
import { useAuth } from '../context/auth.jsx';
import { useCart } from '../context/cart.jsx';
import { useFavorites } from '../context/favorites.jsx';
import { useSettings } from '../context/settings.jsx';
import { api } from '../lib/api.js';
import { brl } from '../lib/format.js';
import { useDebounced, useFetch, useLockBody, useOnClickOutside } from '../lib/hooks.js';
import { Link, NavLink, useNavigate, useRouter } from '../lib/router.jsx';
import { ProductImage } from './product.jsx';
import { Button, Container, QuantityStepper, cx } from './ui.jsx';

export function Logo({ className, light }) {
  const { store } = useSettings();
  if (store.logoUrl) {
    return <img src={store.logoUrl} alt={store.name} className={cx('h-8 w-auto max-w-[180px] object-contain', className)} />;
  }
  return <span className={cx('display text-[30px] leading-none tracking-[0.02em]', light ? 'text-white' : 'text-ink', className)}>{store.name}</span>;
}

function useMenu() {
  const { data } = useFetch('/categories');
  const cats = data?.categories || [];
  return [
    ...cats.filter((c) => c.kind === 'departamento'),
    ...cats.filter((c) => c.kind === 'tipo'),
    { slug: 'promocoes', name: 'Promoções', sale: true },
  ].map((c) => ({ to: `/categoria/${c.slug}`, label: c.name, sale: c.sale }));
}

function SearchBox({ autoFocus, onDone, className }) {
  const navigate = useNavigate();
  const { search, pathname } = useRouter();
  const [q, setQ] = useState(() => (pathname === '/busca' ? new URLSearchParams(search).get('q') || '' : ''));
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const debounced = useDebounced(q, 250);
  const box = useRef(null);
  useOnClickOutside(box, () => setOpen(false), open);

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const ctrl = new AbortController();
    api
      .get(`/products?q=${encodeURIComponent(debounced.trim())}&limite=5`, { signal: ctrl.signal })
      .then((r) => setSuggestions(r.items))
      .catch(() => {});
    return () => ctrl.abort();
  }, [debounced]);

  const go = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setOpen(false);
    navigate(`/busca?q=${encodeURIComponent(q.trim())}`);
    onDone?.();
  };

  return (
    <div ref={box} className={cx('relative', className)}>
      <form role="search" onSubmit={go} className="relative">
        <label htmlFor="busca" className="sr-only">
          Buscar produtos
        </label>
        <input
          id="busca"
          type="search"
          value={q}
          autoFocus={autoFocus}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          placeholder="Buscar camiseta, jeans, tênis…"
          className="h-12 w-full border border-ink bg-paper pl-11 pr-4 text-[15px] placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <button type="submit" className="absolute left-1 top-1.5 flex size-9 items-center justify-center text-ink" aria-label="Buscar">
          <FiSearch className="size-[18px]" />
        </button>
      </form>
      {open && suggestions.length > 0 && (
        <div className="animate-fade absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-line bg-paper shadow-xl">
          {suggestions.map((p) => (
            <Link
              key={p.id}
              to={`/produto/${p.slug}`}
              onClick={() => {
                setOpen(false);
                onDone?.();
              }}
              className="flex items-center gap-3 px-3 py-2 hover:bg-cloth"
            >
              <ProductImage src={p.image} alt="" className="size-12 shrink-0 rounded" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{p.name}</span>
                <span className="text-[13px] text-muted">{brl(p.finalPriceCents)}</span>
              </span>
            </Link>
          ))}
          <button type="button" onClick={go} className="block w-full border-t border-line px-3 py-2.5 text-left text-sm font-semibold text-brand hover:bg-cloth">
            Ver todos os resultados para “{q.trim()}”
          </button>
        </div>
      )}
    </div>
  );
}

function Ticker() {
  const { shipping } = useSettings();
  const items = [
    shipping.freeShippingMinCents > 0 ? `Frete grátis acima de ${brl(shipping.freeShippingMinCents)}` : 'Enviamos para todo o Brasil',
    'Drop novo toda semana',
    'Primeira troca por nossa conta',
    'PIX, cartão ou boleto',
  ];
  return (
    <div className="overflow-hidden bg-ink py-2 text-white" role="region" aria-label="Avisos da loja">
      <p className="sr-only">{items.join('. ')}</p>
      <div className="animate-marquee flex w-max hover:[animation-play-state:paused]" aria-hidden="true">
        {[0, 1].map((k) => (
          <ul key={k} className="flex shrink-0">
            {[...items, ...items].map((t, i) => (
              <li key={i} className="label flex items-center gap-6 whitespace-nowrap pl-6 text-[11px]">
                {t}
                <span className="size-1.5 bg-accent" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export function Header() {
  const { store } = useSettings();
  const { user, isAdmin } = useAuth();
  const cart = useCart();
  const fav = useFavorites();
  const menu = useMenu();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useRouter();

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const iconBtn = 'relative flex size-11 items-center justify-center text-ink hover:text-accent';
  const badge = 'absolute right-0.5 top-1 flex min-w-[18px] items-center justify-center px-1 text-[11px] font-bold leading-[18px]';

  return (
    <>
      <Ticker />
      <header className="sticky top-0 z-40 border-b border-ink bg-paper">
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-10">
          <button type="button" className={cx(iconBtn, 'xl:hidden')} onClick={() => setMobileOpen(true)} aria-label="Abrir menu">
            <FiMenu className="size-[22px]" />
          </button>
          <Link to="/" className="shrink-0" aria-label={`${store.name}, página inicial`}>
            <Logo />
          </Link>
          <nav aria-label="Categorias" className="hidden flex-1 justify-center xl:flex">
            <ul className="flex items-center gap-6">
              {menu.map((m) => (
                <li key={m.to}>
                  <NavLink
                    to={m.to}
                    className={({ active }) =>
                      cx('label relative block py-2 transition-colors hover:text-accent', m.sale && 'text-accent', active && 'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[3px] after:bg-accent')
                    }
                  >
                    {m.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center xl:ml-0">
            <button type="button" className={iconBtn} onClick={() => setSearchOpen((v) => !v)} aria-label="Buscar" aria-expanded={searchOpen}>
              {searchOpen ? <FiX className="size-[21px]" /> : <FiSearch className="size-[21px]" />}
            </button>
            {isAdmin && (
              <Link to="/admin" className="label mx-2 hidden border border-ink px-3 py-1.5 hover:bg-ink hover:text-white md:inline-block">
                Painel
              </Link>
            )}
            <Link to={user ? '/conta' : '/entrar'} className={iconBtn} aria-label={user ? 'Minha conta' : 'Entrar ou criar conta'}>
              <FiUser className="size-[21px]" />
            </Link>
            <Link to="/favoritos" className={iconBtn} aria-label={`Favoritos${fav.count ? `, ${fav.count} itens` : ''}`}>
              <FiHeart className="size-[21px]" />
              {fav.count > 0 && <span className={cx(badge, 'bg-ink text-white')}>{fav.count}</span>}
            </Link>
            <button type="button" onClick={cart.openDrawer} className={iconBtn} aria-label={`Carrinho, ${cart.count} itens`}>
              <FiShoppingBag className="size-[21px]" />
              {cart.count > 0 && <span className={cx(badge, 'bg-accent text-accent-ink')}>{cart.count}</span>}
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="animate-fade border-t border-line">
            <SearchBox autoFocus onDone={() => setSearchOpen(false)} className="mx-auto max-w-2xl px-4 py-4" />
          </div>
        )}
      </header>
      {mobileOpen && <MobileMenu menu={menu} onClose={() => setMobileOpen(false)} />}
      <CartDrawer />
    </>
  );
}

function MobileMenu({ menu, onClose }) {
  const { user, isAdmin } = useAuth();
  useLockBody(true);
  useEffect(() => {
    document.addEventListener('app:escape', onClose);
    return () => document.removeEventListener('app:escape', onClose);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <button type="button" className="animate-fade absolute inset-0 bg-ink/50" onClick={onClose} aria-label="Fechar menu" />
      <div className="animate-drawer-left absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-paper" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Logo />
          <button type="button" onClick={onClose} className="flex size-10 items-center justify-center rounded-full hover:bg-cloth" aria-label="Fechar menu">
            <FiX className="size-5" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Categorias">
          {menu.map((m) => (
            <Link key={m.to} to={m.to} className={cx('display block px-3 py-2.5 text-[28px] hover:text-accent', m.sale && 'text-accent')}>
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-line p-3">
          <Link to={user ? '/conta' : '/entrar'} className="block rounded-md px-3 py-2.5 font-medium hover:bg-cloth">
            {user ? 'Minha conta' : 'Entrar ou criar conta'}
          </Link>
          <Link to="/favoritos" className="block rounded-md px-3 py-2.5 font-medium hover:bg-cloth">
            Favoritos
          </Link>
          {isAdmin && (
            <Link to="/admin" className="block rounded-md px-3 py-2.5 font-medium hover:bg-cloth">
              Painel administrativo
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const cart = useCart();
  const navigate = useNavigate();
  useLockBody(cart.drawerOpen);
  useEffect(() => {
    if (!cart.drawerOpen) return undefined;
    document.addEventListener('app:escape', cart.closeDrawer);
    return () => document.removeEventListener('app:escape', cart.closeDrawer);
  }, [cart.drawerOpen, cart.closeDrawer]);
  if (!cart.drawerOpen) return null;

  const lines = new Map((cart.quote?.lines || []).map((l) => [l.variantId, l]));
  const subtotal = cart.quote?.subtotalCents ?? cart.items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0);
  const free = cart.quote?.freeShippingMinCents || 0;

  const go = (to) => {
    cart.closeDrawer();
    navigate(to);
  };

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" className="animate-fade absolute inset-0 bg-ink/50" onClick={cart.closeDrawer} aria-label="Fechar carrinho" />
      <aside className="animate-drawer absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper shadow-2xl" role="dialog" aria-modal="true" aria-label="Carrinho">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="text-lg font-bold">Seu carrinho {cart.count > 0 && <span className="font-normal text-muted">({cart.count})</span>}</h2>
          <button type="button" onClick={cart.closeDrawer} className="flex size-10 items-center justify-center rounded-full hover:bg-cloth" aria-label="Fechar carrinho">
            <FiX className="size-5" />
          </button>
        </div>
        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <FiShoppingBag className="mb-4 size-10 text-muted/50" />
            <p className="font-semibold">Seu carrinho está vazio</p>
            <p className="mt-1 text-sm text-muted">Escolha uma peça e ela aparece aqui.</p>
            <Button className="mt-6" onClick={() => go('/categoria/lancamentos')}>
              Ver lançamentos
            </Button>
          </div>
        ) : (
          <>
            {free > 0 && (
              <div className="border-b border-line px-5 py-3 text-sm">
                {subtotal >= free ? (
                  <p className="font-medium text-ok">Você ganhou frete grátis na entrega econômica.</p>
                ) : (
                  <p>
                    Faltam <b>{brl(free - subtotal)}</b> para o frete grátis.
                  </p>
                )}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cloth">
                  <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.min(100, (subtotal / free) * 100)}%` }} />
                </div>
              </div>
            )}
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {cart.items.map((item) => {
                const line = lines.get(item.variantId);
                return (
                  <li key={item.variantId} className="flex gap-4 py-4">
                    <Link to={`/produto/${item.slug}`} onClick={cart.closeDrawer} className="shrink-0">
                      <ProductImage src={item.image} alt={item.name} className="h-24 w-20 rounded" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {item.color} · Tam. {item.size}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <QuantityStepper size="sm" value={item.quantity} max={Math.min(10, line?.stock ?? 10)} onChange={(q) => cart.setQuantity(item.variantId, q)} />
                        <span className="text-sm font-semibold tabular-nums">{brl((line?.unitPriceCents ?? item.unitPriceCents) * item.quantity)}</span>
                      </div>
                    </div>
                    <button type="button" onClick={() => cart.remove(item.variantId)} className="self-start p-1 text-muted hover:text-sale" aria-label={`Remover ${item.name}`}>
                      <FiTrash2 className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="space-y-3 border-t border-line px-5 py-5">
              <div className="flex justify-between text-[15px]">
                <span>Subtotal</span>
                <span className="font-bold tabular-nums">{brl(subtotal)}</span>
              </div>
              <p className="text-[13px] text-muted">Frete e cupom são calculados no carrinho.</p>
              <Button className="w-full" size="lg" onClick={() => go('/checkout')}>
                Finalizar compra
              </Button>
              <Button className="w-full" variant="secondary" onClick={() => go('/carrinho')}>
                Ver carrinho
              </Button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'loading', message: '' });
    try {
      await api.post('/newsletter', { email });
      setState({ status: 'ok', message: 'Pronto! Você vai receber nossas novidades.' });
      setEmail('');
    } catch (err) {
      setState({ status: 'error', message: err.fields?.email || err.message });
    }
  };
  return (
    <section className="border-t border-ink bg-accent text-accent-ink" aria-labelledby="news-title">
      <Container className="grid gap-6 py-12 md:grid-cols-2 md:items-center">
        <div>
          <h2 id="news-title" className="display text-5xl sm:text-6xl">
            Entra pra lista
          </h2>
          <p className="mt-3 max-w-md font-medium">Aviso de drop antes de todo mundo, reposição de tamanho esgotado e cupom só para inscritos.</p>
        </div>
        <form onSubmit={submit} className="w-full">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="news-email" className="sr-only">
              Seu e-mail
            </label>
            <input
              id="news-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="h-12 flex-1 border-2 border-ink bg-paper px-4 text-ink focus:outline-none"
            />
            <Button type="submit" size="lg" className="h-12" loading={state.status === 'loading'}>
              Inscrever
            </Button>
          </div>
          {state.message && (
            <p className="mt-2 text-sm font-semibold" role="status">
              {state.message}
            </p>
          )}
        </form>
      </Container>
    </section>
  );
}

export function Footer() {
  const { store } = useSettings();
  const menu = useMenu();
  const social = [
    ['instagram', FiInstagram, 'Instagram'],
    ['facebook', FiFacebook, 'Facebook'],
    ['tiktok', SiTiktok, 'TikTok'],
    ['youtube', FiYoutube, 'YouTube'],
  ].filter(([k]) => store.social?.[k]);
  const c = store.contact || {};
  return (
    <footer>
      <Newsletter />
      <div className="overflow-hidden bg-ink text-white">
        <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo light />
            {store.tagline && <p className="mt-4 max-w-xs text-[15px] opacity-80">{store.tagline}</p>}
            {social.length > 0 && (
              <div className="mt-6 flex gap-2">
                {social.map(([k, Icon, label]) => (
                  <a key={k} href={store.social[k]} target="_blank" rel="noreferrer noopener" className="flex size-10 items-center justify-center border border-white/30 hover:border-accent hover:text-accent" aria-label={label}>
                    <Icon className="size-[18px]" />
                  </a>
                ))}
              </div>
            )}
          </div>
          <FooterCol title="Comprar" links={menu.slice(0, 7).map((m) => [m.to, m.label])} />
          <FooterCol
            title="Ajuda"
            links={[
              ['/conta/pedidos', 'Meus pedidos'],
              ['/institucional/trocas', 'Trocas e devoluções'],
              ['/institucional/entregas', 'Prazos de entrega'],
              ['/institucional/pagamentos', 'Formas de pagamento'],
              ['/institucional/perguntas', 'Perguntas frequentes'],
              ['/institucional/sobre', 'Sobre a loja'],
            ]}
          />
          <div>
            <h3 className="label mb-4 text-accent">Atendimento</h3>
            <ul className="space-y-2 text-[15px] opacity-85">
              {c.phone && <li>{c.phone}</li>}
              {c.whatsapp && (
                <li>
                  <a className="underline underline-offset-4" href={`https://wa.me/55${c.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer noopener">
                    WhatsApp {c.whatsapp}
                  </a>
                </li>
              )}
              {c.email && (
                <li>
                  <a className="underline underline-offset-4" href={`mailto:${c.email}`}>
                    {c.email}
                  </a>
                </li>
              )}
              {c.hours && <li>{c.hours}</li>}
              {c.address && <li>{c.address}</li>}
            </ul>
          </div>
        </Container>
        <p className="display pointer-events-none select-none whitespace-nowrap px-3 text-center text-[clamp(5rem,23vw,24rem)] leading-[0.78] text-white" aria-hidden="true">
          {store.name}
        </p>
        <div className="border-t border-white/15">
          <Container className="flex flex-col gap-2 py-5 text-[13px] opacity-75 sm:flex-row sm:justify-between">
            <p>
              © {new Date().getFullYear()} {store.legalName || store.name}
              {store.cnpj && ` · CNPJ ${store.cnpj}`}
            </p>
            <p className="flex gap-4">
              <Link to="/institucional/privacidade" className="hover:underline">
                Privacidade
              </Link>
              <Link to="/institucional/termos" className="hover:underline">
                Termos de uso
              </Link>
              <span>Pagamentos: PIX, cartão e boleto</span>
            </p>
          </Container>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <h3 className="label mb-4 text-accent">{title}</h3>
      <ul className="space-y-2 text-[15px] opacity-85">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="hover:underline hover:underline-offset-4">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
