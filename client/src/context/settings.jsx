import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const DEFAULTS = {
  store: {
    name: 'Loja',
    tagline: '',
    logoUrl: '',
    colors: { primary: '#1F2A5C', accent: '#D9A441', sale: '#B3261E' },
    contact: {},
    social: {},
  },
  banners: [],
  shipping: { freeShippingMinCents: 0 },
};

const SettingsContext = createContext({ ...DEFAULTS, reload: () => {} });

/** Escolhe texto preto ou branco pelo maior contraste (fórmula de luminância da WCAG). */
function readableInk(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#000000' : '#FFFFFF';
}

export function applyTheme(colors) {
  const root = document.documentElement.style;
  root.setProperty('--brand', colors.primary);
  root.setProperty('--brand-ink', readableInk(colors.primary));
  root.setProperty('--accent', colors.accent);
  root.setProperty('--accent-ink', readableInk(colors.accent));
  root.setProperty('--sale', colors.sale);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.primary);
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await api.get('/settings');
      setSettings(s);
      applyTheme(s.store.colors);
      document.title = s.store.name;
    } catch {
      applyTheme(DEFAULTS.store.colors);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return <SettingsContext.Provider value={{ ...settings, ready, reload: load }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
