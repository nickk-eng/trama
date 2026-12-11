import { useEffect, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { Garment } from '../components/Garment.jsx';
import { ProductImage, ProductRail } from '../components/product.jsx';
import { Button, Container, PageLoader, cx } from '../components/ui.jsx';
import { useSettings } from '../context/settings.jsx';
import { brl } from '../lib/format.js';
import { useDocumentTitle, useFetch } from '../lib/hooks.js';
import { Link } from '../lib/router.jsx';

const MOTIF_FILL = {
  hoodie: '#D9D9D6',
  cargo: '#6B6A4E',
  jacket: '#4A6A94',
  pants: '#3B3B3B',
  tshirt: '#F2F2F0',
  shorts: '#8C8C8C',
  sneaker: '#F5F5F3',
  cap: '#1E1E1F',
  bag: '#ECE6DA',
};

const pad = (n) => String(n).padStart(2, '0');

function Hero({ banners }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((v) => (v + 1) % count), 7000);
    return () => clearInterval(t);
  }, [count, paused]);

  if (!count) return null;
  const idx = Math.min(i, count - 1);
  const b = banners[idx];
  const go = (d) => setI((v) => (v + d + count) % count);

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      className="relative overflow-hidden bg-ink text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
    >
      <div className="mx-auto grid min-h-[560px] max-w-[1600px] lg:min-h-[min(78vh,760px)] lg:grid-cols-[1.25fr_1fr]">
        <div key={b.id} className="animate-hero relative z-10 flex flex-col justify-center gap-7 px-5 pb-10 pt-12 sm:px-8 lg:px-10 lg:pb-28">
          <h1 className="display max-w-[11ch] text-[clamp(3.6rem,9.5vw,9.5rem)]">{b.title}</h1>
          {b.subtitle && <p className="max-w-md text-lg text-white/80">{b.subtitle}</p>}
          <div className="flex flex-wrap gap-3">
            <Button to={b.ctaUrl} variant="accent" size="lg">
              {b.ctaLabel}
            </Button>
            <Button to="/produtos" size="lg" className="border-2 border-white bg-transparent text-white hover:bg-white hover:text-ink">
              Ver tudo
            </Button>
          </div>
        </div>
        <div className="relative flex min-h-[360px] items-center justify-center pb-16 lg:pb-0">
          {b.imageUrl ? (
            <img src={b.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <>
              <div className="absolute inset-x-5 bottom-16 top-4 bg-accent sm:inset-x-8 lg:inset-x-10 lg:bottom-0 lg:top-16" aria-hidden="true" />
              <Garment
                key={b.id}
                shape={b.motif}
                fill={MOTIF_FILL[b.motif] || '#D9D9D6'}
                edge="#000"
                stitch="#000"
                className="animate-fade relative h-[280px] w-auto sm:h-[340px] drop-shadow-[18px_22px_0_rgba(0,0,0,.9)] lg:h-[520px]"
              />
            </>
          )}
        </div>
      </div>
      {count > 1 && (
        <div className="absolute bottom-6 left-5 z-20 flex items-center gap-4 sm:left-8 lg:left-10">
          <span className="label tabular-nums text-white/70">
            {pad(idx + 1)} / {pad(count)}
          </span>
          <div className="flex gap-1.5">
            {banners.map((x, n) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setI(n)}
                aria-label={`Mostrar destaque ${n + 1} de ${count}: ${x.title}`}
                aria-current={n === idx}
                className={cx('h-1 transition-all', n === idx ? 'w-12 bg-accent' : 'w-6 bg-white/35 hover:bg-white/70')}
              />
            ))}
          </div>
          <div className="ml-2 flex">
            <button type="button" onClick={() => go(-1)} className="flex size-9 items-center justify-center border border-white/30 hover:border-accent hover:text-accent" aria-label="Destaque anterior">
              <FiChevronLeft />
            </button>
            <button type="button" onClick={() => go(1)} className="-ml-px flex size-9 items-center justify-center border border-white/30 hover:border-accent hover:text-accent" aria-label="Próximo destaque">
              <FiChevronRight />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Benefits() {
  const { shipping } = useSettings();
  const items = [
    [shipping.freeShippingMinCents ? `Frete grátis acima de ${brl(shipping.freeShippingMinCents)}` : 'Entrega para todo o Brasil', 'Na entrega econômica'],
    ['Troca em até 30 dias', 'A primeira é por nossa conta'],
    ['PIX, cartão ou boleto', 'Parcelamento no cartão'],
    ['Compra protegida', 'Pagamento pelo Mercado Pago'],
  ];
  return (
    <div className="border-b border-ink">
      <ul className="mx-auto grid max-w-[1600px] grid-cols-2 lg:grid-cols-4">
        {items.map(([title, text], n) => (
          <li key={title} className={cx('border-ink px-5 py-5 sm:px-8 lg:px-10', n % 2 === 0 && 'border-r', n < 2 && 'border-b lg:border-b-0', n === 1 && 'lg:border-r', n === 2 && 'lg:border-r')}>
            <p className="label text-[12px]">{title}</p>
            <p className="mt-1 text-[13px] text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Departments({ categories }) {
  const depts = categories.filter((c) => c.kind === 'departamento');
  if (!depts.length) return null;
  return (
    <section className="py-12 sm:py-16" aria-labelledby="dept-title">
      <h2 id="dept-title" className="display mb-8 text-[clamp(2.25rem,5vw,4rem)]">
        Escolha o seu lado
      </h2>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {depts.map((c) => (
          <Link key={c.slug} to={`/categoria/${c.slug}`} className="group relative block overflow-hidden bg-cloth">
            <ProductImage src={c.image} alt="" className="aspect-[16/11] sm:aspect-[4/5]" imgClassName="transition-transform duration-500 group-hover:scale-[1.04]" />
            <span className="display absolute bottom-0 left-0 bg-ink px-4 py-2 text-[clamp(2rem,4vw,3.5rem)] text-white transition-colors group-hover:bg-accent group-hover:text-ink">
              {c.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function OffersBand({ products }) {
  if (!products?.length) return null;
  const best = Math.max(...products.map((p) => p.discountPercent));
  return (
    <section className="bg-accent text-accent-ink">
      <Link to="/categoria/promocoes" className="mx-auto flex max-w-[1600px] flex-col gap-6 px-5 py-12 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:py-16">
        <div>
          <p className="display text-[clamp(4rem,12vw,11rem)]">Até {best}% off</p>
          <p className="mt-3 max-w-lg text-lg font-medium">Peças selecionadas com preço baixo enquanto durarem os tamanhos.</p>
        </div>
        <span className="label inline-flex h-13 shrink-0 items-center justify-center bg-ink px-8 text-[14px] text-white">Ver promoções</span>
      </Link>
    </section>
  );
}

function CategoryIndex({ categories }) {
  const types = categories.filter((c) => c.kind === 'tipo');
  if (!types.length) return null;
  return (
    <section className="border-t border-ink py-12 sm:py-16" aria-labelledby="types-title">
      <h2 id="types-title" className="label mb-6 text-muted">
        Navegue por peça
      </h2>
      <ul className="flex flex-wrap gap-x-8 gap-y-2">
        {types.map((c) => (
          <li key={c.slug}>
            <Link to={`/categoria/${c.slug}`} className="display block text-[clamp(2.75rem,7vw,6.5rem)] leading-[1.08] transition-colors hover:text-accent">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  const { store } = useSettings();
  useDocumentTitle(store.tagline, store.name);
  const { data, loading, error } = useFetch('/home');
  if (loading) return <PageLoader />;
  if (error) return <Container className="py-20 text-center text-muted">{error.message}</Container>;
  return (
    <>
      <Hero banners={data.banners} />
      <Benefits />
      <Container>
        <ProductRail title="Drop novo" products={data.newest} to="/categoria/lancamentos" />
        <Departments categories={data.categories} />
        <ProductRail title="Mais pedidos" products={data.bestSellers} to="/categoria/mais-vendidos" />
      </Container>
      <OffersBand products={data.onSale} />
      <Container>
        <ProductRail title="Em promoção" products={data.onSale} to="/categoria/promocoes" />
        <ProductRail title="Destaques" products={data.featured} to="/produtos" />
        <CategoryIndex categories={data.categories} />
      </Container>
    </>
  );
}
