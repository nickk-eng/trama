import { many, query } from '../db/pool.js';

export const DEFAULT_SETTINGS = {
  store: {
    name: 'Trama',
    tagline: 'Streetwear para o dia a dia',
    logoUrl: '',
    colors: { primary: '#000000', accent: '#FF4F00', sale: '#FF4F00' },
    contact: {
      email: 'contato@trama.com.br',
      phone: '(11) 4000-1234',
      whatsapp: '',
      address: 'Rua Augusta, 1500 — Consolação, São Paulo/SP',
      hours: 'Segunda a sexta, das 9h às 18h',
    },
    social: { instagram: '', facebook: '', tiktok: '', youtube: '' },
    legalName: '',
    cnpj: '',
  },
  banners: [
    {
      id: 'b1',
      title: 'Drop 01: moletom pesado',
      subtitle: 'Moletom 400 g, capuz forrado e modelagem oversized. Edição com quantidade limitada.',
      ctaLabel: 'Ver o drop',
      ctaUrl: '/categoria/lancamentos',
      imageUrl: '',
      motif: 'hoodie',
    },
    {
      id: 'b2',
      title: 'Temporada cargo',
      subtitle: 'Ripstop, seis bolsos e perna larga. Calças e bermudas para o corre.',
      ctaLabel: 'Ver calças',
      ctaUrl: '/categoria/calcas',
      imageUrl: '',
      motif: 'cargo',
    },
    {
      id: 'b3',
      title: 'Básico pesado',
      subtitle: 'Camisetas oversized de malha 240 g que não ficam transparentes.',
      ctaLabel: 'Ver camisetas',
      ctaUrl: '/categoria/camisetas',
      imageUrl: '',
      motif: 'tshirt',
    },
  ],
  shipping: {
    freeShippingMinCents: 29900,
    economyBaseCents: 1990,
    expressBaseCents: 3490,
    perKgCents: 600,
  },
};

let cache = null;
let cacheAt = 0;

export async function getSettings() {
  if (cache && Date.now() - cacheAt < 10_000) return cache;
  const rows = await many('SELECT key, value FROM settings');
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  cache = {
    store: deepMerge(DEFAULT_SETTINGS.store, stored.store || {}),
    banners: stored.banners || DEFAULT_SETTINGS.banners,
    shipping: { ...DEFAULT_SETTINGS.shipping, ...(stored.shipping || {}) },
  };
  cacheAt = Date.now();
  return cache;
}

export async function saveSetting(key, value) {
  await query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
  cache = null;
}

function deepMerge(base, extra) {
  const out = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) ? deepMerge(base[k] || {}, v) : v;
  }
  return out;
}
