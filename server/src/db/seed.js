import { fileURLToPath } from 'node:url';
import { config } from '../config.js';
import { slugify } from '../lib/http.js';
import { hashPassword } from '../lib/security.js';
import { DEFAULT_SETTINGS } from '../lib/settings.js';
import { garmentSvg } from './garments.js';
import { migrate } from './migrate.js';
import { one, pool, query } from './pool.js';

/**
 * Seed inicial: categorias, catálogo de exemplo, cupons, configurações e o
 * usuário administrador. Pode ser executado mais de uma vez com segurança:
 * o catálogo só é criado se a tabela de produtos estiver vazia.
 *   npm run seed            → cria o que falta
 *   npm run seed -- --reset → apaga TODO o banco e recria (apenas desenvolvimento)
 */

const COLORS = {
  Preto: '#1A1A1A', Branco: '#F5F5F3', 'Off-white': '#ECE8DE', Grafite: '#3B3B3B', Areia: '#CBBE9F',
  'Cinza mescla': '#A3A5A8', 'Cinza-concreto': '#8E8E89', 'Verde-militar': '#4B5135', Lavado: '#5E6B7A',
  Jeans: '#4A6A94', Laranja: '#FF5A1A', Vinho: '#5C1F2B',
};
const BGS = ['#ECECEC', '#E6E6E4', '#EFEFEF', '#E9E9E6'];

const ADULT = ['PP', 'P', 'M', 'G', 'GG'];
const KIDS = ['2', '4', '6', '8', '10', '12', '14'];
const PANTS_M = ['38', '40', '42', '44', '46'];
const PANTS_F = ['34', '36', '38', '40', '42', '44'];
const PANTS_U = ['36', '38', '40', '42', '44', '46'];
const SHOES = ['34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44'];
const SHOES_KIDS = ['26', '27', '28', '29', '30', '31', '32', '33'];

const CARE = {
  camisetas: 'Lavar à mão ou na máquina em ciclo delicado, com água fria. Não usar alvejante. Secar à sombra.',
  calcas: 'Lavar do avesso, com cores semelhantes. Não usar secadora para preservar a cor e o caimento.',
  bermudas: 'Lavar do avesso, em água fria. Passar em temperatura média.',
  jaquetas: 'Lavar do avesso em ciclo delicado. Fechar zíperes e botões antes da lavagem.',
  calcados: 'Limpar com pano úmido e sabão neutro. Secar à sombra, longe do sol direto.',
  acessorios: 'Limpar com pano úmido. Não torcer. Secar à sombra.',
};

// [nome, marca, tipo, departamentos, preço, promo, cores, tamanhos, destaque, forma, peso(g), composição, texto, diasDesdeLançamento]
const PRODUCTS = [
  ['Camiseta Oversized Pesada', 'Trama Studio', 'camisetas', ['masculino', 'feminino'], 129.9, null, ['Preto', 'Branco', 'Grafite', 'Areia'], ['P', 'M', 'G', 'GG'], true, 'tshirt', 280, '100% algodão, malha 30.1 penteada 240 g/m²', 'A base de tudo: malha pesada que não fica transparente, ombro caído, manga na altura do cotovelo e gola canelada larga.', 4],
  ['Camiseta Oversized Lavada', 'Asfalto', 'camisetas', ['masculino', 'feminino'], 149.9, 119.9, ['Lavado', 'Preto'], ['P', 'M', 'G', 'GG'], false, 'tshirt', 280, '100% algodão com lavagem estonada', 'Lavagem estonada peça a peça, então cada camiseta sai com um tom um pouco diferente. Modelagem larga e comprida.', 18],
  ['Regata Oversized Canelada', 'Bloco 22', 'camisetas', ['masculino'], 89.9, null, ['Preto', 'Branco', 'Verde-militar'], ['P', 'M', 'G', 'GG'], false, 'tshirt', 180, '96% algodão, 4% elastano — canelado', 'Cava funda, comprimento abaixo do quadril e canelado que mantém a forma. Para usar sozinha ou por baixo da camisa aberta.', 40],
  ['Camiseta Boxy Cropped', 'Trama Studio', 'camisetas', ['feminino'], 99.9, null, ['Branco', 'Preto', 'Areia'], ['PP', 'P', 'M', 'G'], true, 'tshirt', 200, '100% algodão, malha 220 g/m²', 'Corte quadrado e curto, que fica certo com calça de cintura alta, baggy ou cargo.', 9],
  ['Camiseta Manga Longa Oversized', 'Asfalto', 'camisetas', ['masculino', 'feminino'], 159.9, 129.9, ['Off-white', 'Preto'], ['P', 'M', 'G', 'GG'], false, 'tshirt', 320, '100% algodão, malha 240 g/m²', 'Manga longa com punho canelado e ombro deslocado. Funciona sozinha ou por baixo da camiseta de manga curta.', 70],
  ['Camiseta Infantil Oversized', 'Vila Kids', 'camisetas', ['infantil'], 59.9, null, ['Preto', 'Laranja', 'Branco'], KIDS, false, 'tshirt', 130, '100% algodão', 'A mesma modelagem larga dos adultos, em malha macia e sem etiqueta que pinica.', 25],
  ['Moletom Canguru com Capuz', 'Trama Studio', 'jaquetas', ['masculino', 'feminino'], 279.9, null, ['Cinza mescla', 'Preto', 'Areia'], ['P', 'M', 'G', 'GG'], true, 'hoodie', 780, '80% algodão, 20% poliéster — moletom 3 cabos flanelado 400 g/m²', 'Moletom pesado e felpudo por dentro, capuz forrado com cordão chato, bolso canguru e punhos firmes.', 2],
  ['Moletom Capuz Lavado', 'Asfalto', 'jaquetas', ['masculino', 'feminino'], 319.9, 249.9, ['Lavado', 'Grafite'], ['P', 'M', 'G', 'GG'], false, 'hoodie', 780, '100% algodão com lavagem estonada', 'Lavagem desbotada, modelagem boxy e barra sem elástico para cair reto.', 30],
  ['Moletom Infantil com Capuz', 'Vila Kids', 'jaquetas', ['infantil'], 149.9, 119.9, ['Laranja', 'Cinza mescla'], KIDS, false, 'hoodie', 420, '80% algodão, 20% poliéster', 'Quentinho, com capuz sem cordão (mais seguro para crianças) e bolso canguru.', 55],
  ['Jaqueta Corta-Vento Reflexiva', 'Bloco 22', 'jaquetas', ['masculino'], 299.9, null, ['Preto', 'Verde-militar'], ['P', 'M', 'G', 'GG'], true, 'jacket', 380, '100% poliamida com detalhes refletivos', 'Leve, repelente à água e com faixas refletivas para quem anda de bike ou volta tarde.', 12],
  ['Jaqueta Jeans Oversized', 'Asfalto', 'jaquetas', ['masculino', 'feminino'], 339.9, 269.9, ['Jeans', 'Preto'], ['P', 'M', 'G', 'GG'], false, 'jacket', 820, '100% algodão — denim 13 oz', 'Trucker com corpo largo e manga comprida, para usar aberta por cima do moletom.', 85],
  ['Calça Cargo Ripstop', 'Bloco 22', 'calcas', ['masculino'], 259.9, null, ['Verde-militar', 'Preto', 'Areia'], PANTS_M, true, 'cargo', 620, '100% algodão — ripstop', 'Tecido ripstop que não rasga fácil, seis bolsos, perna reta e larga com regulagem na barra.', 6],
  ['Calça Cargo Parachute', 'Trama Studio', 'calcas', ['feminino'], 239.9, 189.9, ['Preto', 'Grafite', 'Areia'], PANTS_F, false, 'cargo', 420, '100% poliamida', 'Tecido leve e com caimento solto, cintura com elástico e cordão na barra para ajustar o volume.', 16],
  ['Calça Jeans Baggy', 'Asfalto', 'calcas', ['masculino', 'feminino'], 249.9, null, ['Jeans', 'Lavado', 'Preto'], PANTS_U, true, 'pants', 700, '100% algodão — denim rígido 13 oz', 'Gancho baixo, perna bem larga do quadril à barra. O jeans que define o visual.', 10],
  ['Calça Moletom Jogger', 'Trama Studio', 'calcas', ['masculino', 'feminino'], 179.9, null, ['Cinza mescla', 'Preto'], ['P', 'M', 'G', 'GG'], false, 'pants', 520, '80% algodão, 20% poliéster — moletom flanelado', 'Moletom felpado, cós com cordão e punho na barra. Combina com o moletom canguru.', 60],
  ['Calça Cargo Infantil', 'Vila Kids', 'calcas', ['infantil'], 109.9, null, ['Verde-militar', 'Preto'], KIDS, false, 'cargo', 340, '98% algodão, 2% elastano', 'Bolsos laterais, cintura com elástico e joelho reforçado para aguentar o parquinho.', 45],
  ['Bermuda Moletom Oversized', 'Trama Studio', 'bermudas', ['masculino'], 159.9, 129.9, ['Cinza mescla', 'Preto', 'Areia'], ['P', 'M', 'G', 'GG'], false, 'shorts', 380, '80% algodão, 20% poliéster — moletom 3 cabos', 'Comprimento abaixo do joelho, perna larga e bolsos fundos. O par da camiseta oversized.', 22],
  ['Bermuda Cargo Ripstop', 'Bloco 22', 'bermudas', ['masculino'], 179.9, null, ['Verde-militar', 'Preto'], PANTS_M, false, 'shorts', 360, '100% algodão — ripstop', 'Mesmo ripstop da calça cargo, em versão bermuda com bolsos laterais com lapela.', 34],
  ['Bermuda Jorts Baggy', 'Asfalto', 'bermudas', ['masculino', 'feminino'], 189.9, 149.9, ['Jeans', 'Lavado'], PANTS_U, true, 'shorts', 420, '100% algodão — denim 12 oz', 'Jeans largo cortado abaixo do joelho, com barra a fio.', 14],
  ['Short Moletom Feminino', 'Trama Studio', 'bermudas', ['feminino'], 119.9, null, ['Cinza mescla', 'Preto'], ['PP', 'P', 'M', 'G'], false, 'shorts', 220, '80% algodão, 20% poliéster', 'Cintura alta com cordão e barra desfiada. Fica bem com a camiseta boxy.', 50],
  ['Bermuda Infantil Moletom', 'Vila Kids', 'bermudas', ['infantil'], 69.9, null, ['Cinza mescla', 'Laranja'], KIDS, false, 'shorts', 160, '80% algodão, 20% poliéster', 'Macia, com elástico na cintura e bolsos laterais.', 75],
  ['Tênis Skate Cano Baixo', 'Passo Urbano', 'calcados', ['masculino', 'feminino'], 329.9, null, ['Preto', 'Branco'], SHOES, true, 'sneaker', 900, 'Cabedal em camurça e lona; solado vulcanizado', 'Biqueira reforçada contra lixa, palmilha acolchoada e solado que gruda no shape.', 8],
  ['Tênis Chunky Retrô', 'Passo Urbano', 'calcados', ['masculino', 'feminino'], 449.9, 359.9, ['Branco', 'Cinza-concreto'], SHOES, false, 'sneaker', 980, 'Cabedal em couro sintético e tela; entressola em EVA', 'Solado alto em camadas, inspirado nos tênis de corrida dos anos 90.', 38],
  ['Tênis de Lona Clássico', 'Bloco 22', 'calcados', ['masculino', 'feminino'], 199.9, null, ['Preto', 'Off-white'], SHOES, false, 'sneaker', 650, 'Cabedal em lona de algodão; solado de borracha', 'O tênis que vai com qualquer coisa. Leve, simples e fácil de lavar.', 90],
  ['Tênis Infantil Skate', 'Vila Kids', 'calcados', ['infantil'], 179.9, null, ['Preto', 'Laranja'], SHOES_KIDS, false, 'sneaker', 450, 'Cabedal em lona; solado de borracha antiderrapante', 'Fecho em velcro para calçar sozinho e solado que não escorrega.', 28],
  ['Boné Dad Hat Bordado', 'Trama Studio', 'acessorios', ['masculino', 'feminino'], 99.9, null, ['Preto', 'Areia', 'Laranja'], ['Único'], false, 'cap', 110, '100% algodão — sarja lavada', 'Aba curva, copa baixa e regulagem de metal atrás.', 20],
  ['Boné Trucker Tela', 'Bloco 22', 'acessorios', ['masculino'], 89.9, 69.9, ['Preto', 'Verde-militar'], ['Único'], false, 'cap', 100, 'Frente em espuma; traseira em tela', 'Frente alta, aba reta e tela atrás para ventilar.', 65],
  ['Shoulder Bag Ripstop', 'Asfalto', 'acessorios', ['masculino', 'feminino'], 139.9, null, ['Preto', 'Verde-militar'], ['Único'], false, 'bag', 300, 'Ripstop de poliamida; fivela plástica', 'Pequena, de alça transversal regulável. Cabe celular, carteira, chave e fone.', 26],
  ['Ecobag Pesada', 'Trama Studio', 'acessorios', ['masculino', 'feminino'], 69.9, null, ['Off-white', 'Preto'], ['Único'], false, 'bag', 260, 'Lona de algodão 14 oz', 'Lona grossa que aguenta peso, alças longas para usar no ombro.', 80],
  ['Boné Infantil Aba Reta', 'Vila Kids', 'acessorios', ['infantil'], 59.9, null, ['Laranja', 'Preto'], ['Único'], false, 'cap', 90, '100% algodão', 'Aba reta e regulagem em velcro para acompanhar o crescimento.', 100],
];

const CATEGORIES = [
  ['Masculino', 'masculino', 'departamento', 1, 'Oversized, cargo, moletom e tênis.'],
  ['Feminino', 'feminino', 'departamento', 2, 'Boxy, parachute, baggy e moletom.'],
  ['Infantil', 'infantil', 'departamento', 3, 'O mesmo estilo, do 2 ao 14.'],
  ['Camisetas', 'camisetas', 'tipo', 1, 'Camisetas, blusas e polos.'],
  ['Calças', 'calcas', 'tipo', 2, 'Jeans, sarja, linho e moletom.'],
  ['Bermudas', 'bermudas', 'tipo', 3, 'Bermudas e shorts para os dias quentes.'],
  ['Jaquetas', 'jaquetas', 'tipo', 4, 'Moletons, corta-ventos e jaquetas.'],
  ['Calçados', 'calcados', 'tipo', 5, 'Tênis para o dia a dia e para treinar.'],
  ['Acessórios', 'acessorios', 'tipo', 6, 'Bonés, bags e ecobags.'],
];

// gerador determinístico para que o estoque inicial seja sempre o mesmo
let seedState = 42;
const rand = () => ((seedState = (seedState * 1103515245 + 12345) % 2147483648) / 2147483648);

async function seedCatalog() {
  const catIds = {};
  for (const [name, slug, kind, order, desc] of CATEGORIES) {
    const c = await one(
      `INSERT INTO categories (name, slug, kind, sort_order, description) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [name, slug, kind, order, desc],
    );
    catIds[slug] = c.id;
  }

  const { n } = await one('SELECT count(*)::int AS n FROM products');
  if (n > 0) {
    console.log('[seed] catálogo já existe — produtos não foram recriados');
    return false;
  }

  for (const [idx, row] of PRODUCTS.entries()) {
    const [name, brand, type, depts, price, sale, colors, sizes, featured, shape, weight, composition, text, daysAgo] = row;
    const slug = slugify(name);
    const description = `${text}\n\nComposição: ${composition}.\n\nCuidados: ${CARE[type]}`;
    const p = await one(
      `INSERT INTO products (name, slug, description, brand, price_cents, sale_price_cents, featured, weight_grams, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now() - ($9 || ' days')::interval) RETURNING id`,
      [name, slug, description, brand, Math.round(price * 100), sale ? Math.round(sale * 100) : null, featured, weight, String(daysAgo)],
    );
    for (const c of [type, ...depts]) {
      await query('INSERT INTO product_categories (product_id, category_id) VALUES ($1, $2)', [p.id, catIds[c]]);
    }

    // imagens: cor principal, detalhe aproximado e a segunda cor (se houver)
    const imgs = [
      { color: colors[0], zoom: false, alt: `${name} — ${colors[0]}` },
      { color: colors[0], zoom: true, alt: `${name} — detalhe` },
      ...(colors[1] ? [{ color: colors[1], zoom: false, alt: `${name} — ${colors[1]}` }] : []),
    ];
    for (const [i, img] of imgs.entries()) {
      const svg = Buffer.from(garmentSvg(shape, COLORS[img.color], { bg: BGS[(idx + i) % BGS.length], zoom: img.zoom, id: `p${idx}i${i}` }));
      const media = await one(`INSERT INTO media (mime, data, size) VALUES ('image/svg+xml', $1, $2) RETURNING id`, [svg, svg.length]);
      await query('INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ($1,$2,$3,$4)', [p.id, `/api/media/${media.id}`, img.alt, i]);
    }

    for (const color of colors) {
      for (const size of sizes) {
        const r = rand();
        const stock = r < 0.08 ? 0 : r < 0.18 ? 1 + Math.floor(rand() * 3) : 4 + Math.floor(rand() * 22);
        const sku = `${slug.split('-').map((w) => w[0]).join('').toUpperCase()}${p.id}-${slugify(color).slice(0, 3).toUpperCase()}-${size}`;
        await query('INSERT INTO product_variants (product_id, size, color_name, color_hex, sku, stock) VALUES ($1,$2,$3,$4,$5,$6)', [
          p.id, size, color, COLORS[color], sku, stock,
        ]);
      }
    }
  }
  console.log(`[seed] ${PRODUCTS.length} produtos criados com variações, estoque e imagens`);
  return true;
}

async function seedAdmin() {
  let password = config.admin.password;
  if (!password) {
    if (config.isProd) throw new Error('Defina ADMIN_PASSWORD no .env para criar o administrador em produção.');
    password = 'Admin@12345';
    console.warn('[seed] ADMIN_PASSWORD não definido — usando a senha de desenvolvimento "Admin@12345". Troque antes de publicar.');
  }
  const existing = await one('SELECT id FROM users WHERE email = $1', [config.admin.email]);
  if (existing) {
    await query(`UPDATE users SET role = 'admin' WHERE id = $1`, [existing.id]);
    console.log(`[seed] administrador já existe: ${config.admin.email}`);
    return;
  }
  await query(
    `INSERT INTO users (name, email, phone, password_hash, role, email_verified_at) VALUES ($1, $2, '', $3, 'admin', now())`,
    [config.admin.name, config.admin.email, await hashPassword(password)],
  );
  console.log(`[seed] administrador criado: ${config.admin.email}`);
}

async function seedRest(firstRun) {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, JSON.stringify(value)]);
  }
  // cupons de exemplo só na primeira execução (não recria cupons excluídos no painel)
  if (!firstRun) return;
  await query(
    `INSERT INTO coupons (code, description, discount_type, value, min_order_cents) VALUES
       ('BEMVINDO10', '10% de desconto na primeira compra', 'percent', 10, 0),
       ('VALE20', 'R$ 20 de desconto em compras acima de R$ 200', 'fixed', 2000, 20000)
     ON CONFLICT (code) DO NOTHING`,
  );
}

async function main() {
  // Trava de segurança: prévia da Vercel sem banco próprio não pode tocar no banco do site principal
  if (process.env.VERCEL_ENV === 'preview' && !process.env.PREVIEW_DATABASE_URL) {
    throw new Error('Prévia sem banco próprio. Crie um banco Neon com o prefixo PREVIEW_DATABASE e faça Redeploy.');
  }
  if (process.argv.includes('--reset')) {
    if (config.isProd) throw new Error('--reset não é permitido em produção.');
    await query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    console.log('[seed] banco apagado');
  }
  await migrate();
  const firstRun = await seedCatalog();
  await seedRest(firstRun);
  await seedAdmin();
  console.log('[seed] concluído');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main()
    .then(() => pool.end())
    .catch((err) => {
      console.error('[seed] erro:', err.message);
      process.exit(1);
    });
}
