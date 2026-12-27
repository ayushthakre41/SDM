const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'public', 'images', 'products');
fs.mkdirSync(dir, { recursive: true });

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const items = [
  ['cat-men.svg', '#1e3a8a', '#3b82f6', 'MEN', 'Shirts, Denim & Watches', '👔'],
  ['cat-women.svg', '#831843', '#ec4899', 'WOMEN', 'Dresses, Totes & Ethnic', '👗'],
  ['cat-children.svg', '#9a3412', '#f97316', 'CHILDREN', 'Kids Apparel & Gear', '🧸'],
  ['cat-winter.svg', '#0f172a', '#0284c7', 'WINTER WEAR', 'Jackets & Knitwear', '🧥'],
  ['cat-summer.svg', '#b45309', '#f59e0b', 'SUMMER WEAR', 'Linen & Sunwear', '🕶️'],
  ['cat-groceries.svg', '#14532d', '#22c55e', 'GROCERIES', 'Organic Pantry & Coffee', '🛒'],
  ['cat-electronics.svg', '#312e81', '#8b5cf6', 'ELECTRONICS', 'Audio, Watches & Tech', '⚡'],
  ['cat-home.svg', '#134e4a', '#14b8a6', 'HOME & KITCHEN', 'Appliances & Smart Decor', '🏠'],
  ['men-shirt.svg', '#1e293b', '#3b82f6', 'OXFORD SHIRT', '100% Egyptian Cotton', '👔'],
  ['men-jeans.svg', '#172554', '#2563eb', 'SELVEDGE DENIM', 'Stretch Tapered Fit', '👖'],
  ['men-watch.svg', '#0f172a', '#6366f1', 'CHRONO WATCH', 'Sapphire Mineral Glass', '⌚'],
  ['women-dress.svg', '#701a75', '#ec4899', 'MIDI DRESS', 'Floral Viscose Crepe', '👗'],
  ['women-tote.svg', '#881337', '#f43f5e', 'VEGAN TOTE', '14-Inch Laptop Sleeve', '👜'],
  ['women-kurta.svg', '#7c2d12', '#f59e0b', 'FESTIVE KURTA', 'Chanderi Silk Set', '✨'],
  ['children-hoodie.svg', '#c2410c', '#fb923c', 'KIDS HOODIE', 'Organic Cotton Co-ord', '🧸'],
  ['children-bag.svg', '#0369a1', '#38bdf8', 'SCHOOL PACK', '18L Water-Resistant', '🎒'],
  ['winter-jacket.svg', '#0f172a', '#0ea5e9', 'PUFFER JACKET', 'Recycled Thermal Fill', '🧥'],
  ['winter-sweater.svg', '#374151', '#64748b', 'MERINO KNIT', 'Fine-Gauge Wool', '🧶'],
  ['summer-shirt.svg', '#0f766e', '#2dd4bf', 'LINEN SHIRT', 'Breathable Resort Fit', '🌴'],
  ['summer-shades.svg', '#92400e', '#fbbf24', 'AVIATORS', 'UV400 Polarized', '🕶️'],
  ['grocery-coffee.svg', '#451a03', '#b45309', 'ARABICA ROAST', 'Single-Origin 500g', '☕'],
  ['grocery-oil.svg', '#365314', '#84cc16', 'OLIVE OIL', 'Cold-Pressed Extra Virgin', '🫒'],
  ['grocery-almonds.svg', '#78350f', '#d97706', 'RAW ALMONDS', 'Premium 1kg Pack', '🌰'],
  ['elec-earbuds.svg', '#1e1b4b', '#6366f1', 'ANC EARBUDS', '42dB Noise Cancelling', '🎧'],
  ['elec-watch.svg', '#09090b', '#8b5cf6', 'AMOLED WATCH', '1.43" Fitness Tracker', '⌚'],
  ['elec-keyboard.svg', '#1e293b', '#06b6d4', 'MECH KEYBOARD', '75% Gasket Hot-Swap', '⌨️'],
  ['home-airfryer.svg', '#111827', '#10b981', 'AIR FRYER 4.5L', '1500W Rapid Crisp', '🍳'],
  ['home-lamp.svg', '#312e81', '#f59e0b', 'AMBIENT LAMP', '15W Qi Wireless Dock', '💡']
];

for (const [file, c1, c2, title, sub, emoji] of items) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480" width="600" height="480">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="45%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="480" rx="24" fill="url(#bg)"/>
  <rect width="600" height="480" rx="24" fill="url(#glow)"/>
  <circle cx="510" cy="80" r="110" fill="#ffffff" fill-opacity="0.05"/>
  <circle cx="90" cy="400" r="140" fill="#ffffff" fill-opacity="0.05"/>
  <rect x="190" y="85" width="220" height="220" rx="48" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
  <text x="300" y="212" font-size="104" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  <text x="300" y="362" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="28" font-weight="800" letter-spacing="2" fill="#ffffff" text-anchor="middle">${escapeXml(title)}</text>
  <text x="300" y="398" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="17" font-weight="500" fill="#ffffff" fill-opacity="0.82" text-anchor="middle">${escapeXml(sub)}</text>
  <text x="300" y="448" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="3" fill="#ffffff" fill-opacity="0.48" text-anchor="middle">AYUSHOP OFFICIAL</text>
</svg>`;
  fs.writeFileSync(path.join(dir, file), svg, 'utf8');
}
console.log('Generated', items.length, 'SVG assets in', dir);
