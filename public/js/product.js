let loadedProduct = null;

async function loadProductDetail() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  const slug = parts[1] || new URLSearchParams(window.location.search).get('slug');
  const container = document.getElementById('product-detail-container');
  const breadcrumb = document.getElementById('product-breadcrumb');

  if (!slug) {
    window.location.href = '/';
    return;
  }

  try {
    const res = await fetch(`/api/products/${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error('Not found');
    const { product, related } = await res.json();
    loadedProduct = product;

    if (breadcrumb) {
      breadcrumb.innerHTML = `
        <a href="/" class="hover:text-brand-600">Home</a>
        <span>/</span>
        <a href="/?category=${AyuShop.esc(product.category_slug)}#catalog" class="hover:text-brand-600">${AyuShop.esc(product.category_name)}</a>
        <span>/</span>
        <span class="text-slate-900 dark:text-white font-semibold truncate">${AyuShop.esc(product.name)}</span>
      `;
    }

    const outOfStock = product.stock <= 0;
    const savings = Number((product.price - product.final_price).toFixed(2));

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5">
          <div class="relative aspect-[5/4] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <img src="${AyuShop.esc(product.image_url)}" alt="${AyuShop.esc(product.name)}" class="w-full h-full object-cover" />
            ${product.discount_percent > 0 ? `<span class="absolute top-4 left-4 px-3 py-1.5 rounded-xl bg-accent-500 text-white text-sm font-extrabold shadow">${product.discount_percent}% OFF</span>` : ''}
          </div>
        </div>

        <div class="lg:col-span-7 space-y-5">
          <div>
            <a href="/?category=${AyuShop.esc(product.category_slug)}#catalog" class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              ${AyuShop.esc(product.category_icon)} ${AyuShop.esc(product.category_name)}
            </a>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">${AyuShop.esc(product.name)}</h1>
            <div class="flex items-center gap-3 mt-2 text-sm">
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold">★ ${product.rating}</span>
              <span class="text-slate-500 dark:text-slate-400">${product.reviews_count} verified ratings</span>
              <span class="text-slate-300 dark:text-slate-700">|</span>
              <span class="font-semibold ${outOfStock ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}">
                ${outOfStock ? 'Out of Stock' : `In Stock (${product.stock} available)`}
              </span>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div class="flex items-baseline gap-3">
              <span class="text-3xl font-extrabold text-slate-900 dark:text-white">${AyuShop.formatINR(product.final_price)}</span>
              ${product.discount_percent > 0 ? `<span class="text-base line-through text-slate-400">${AyuShop.formatINR(product.price)}</span>` : ''}
              ${savings > 0 ? `<span class="text-sm font-bold text-emerald-600 dark:text-emerald-400">You save ${AyuShop.formatINR(savings)}</span>` : ''}
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Inclusive of all taxes. Use promo code <strong>AYU10</strong> at checkout for extra savings.</p>
          </div>

          <p class="text-slate-600 dark:text-slate-300 leading-relaxed">${AyuShop.esc(product.description)}</p>

          <div class="flex flex-wrap items-center gap-3 pt-2">
            <div class="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <button onclick="stepQty(-1)" class="px-4 py-2.5 font-bold text-lg hover:text-brand-600">−</button>
              <input id="detail-qty" type="number" min="1" max="${Math.max(1, product.stock)}" value="1" class="w-12 text-center bg-transparent font-bold focus:outline-none" />
              <button onclick="stepQty(1)" class="px-4 py-2.5 font-bold text-lg hover:text-brand-600">+</button>
            </div>
            <button ${outOfStock ? 'disabled' : ''} onclick="handleDetailAdd(false)"
              class="flex-1 min-w-[160px] py-3 px-6 rounded-xl font-bold text-white transition ${outOfStock ? 'bg-slate-400 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-700 shadow-lg shadow-brand-600/25'}">
              🛒 Add to Cart
            </button>
            <button ${outOfStock ? 'disabled' : ''} onclick="handleDetailAdd(true)"
              class="flex-1 min-w-[160px] py-3 px-6 rounded-xl font-bold text-white transition ${outOfStock ? 'bg-slate-400 cursor-not-allowed' : 'bg-accent-500 hover:bg-accent-600 shadow-lg shadow-orange-500/25'}">
              ⚡ Buy Now
            </button>
          </div>
        </div>
      </div>
    `;

    const relGrid = document.getElementById('related-products-grid');
    if (relGrid) {
      relGrid.innerHTML = (related || [])
        .map(
          (r) => `
          <a href="/product/${AyuShop.esc(r.slug)}" class="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg transition">
            <div class="aspect-[5/4] bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <img src="${AyuShop.esc(r.image_url)}" alt="${AyuShop.esc(r.name)}" class="w-full h-full object-cover group-hover:scale-105 transition" />
            </div>
            <div class="p-4">
              <div class="font-bold text-sm line-clamp-1">${AyuShop.esc(r.name)}</div>
              <div class="mt-1 flex items-center gap-2">
                <span class="font-extrabold text-brand-600 dark:text-brand-400">${AyuShop.formatINR(r.final_price)}</span>
                ${r.discount_percent > 0 ? `<span class="text-xs line-through text-slate-400">${AyuShop.formatINR(r.price)}</span>` : ''}
              </div>
            </div>
          </a>
        `
        )
        .join('');
    }
  } catch {
    container.innerHTML = `
      <div class="text-center py-12">
        <h2 class="text-xl font-bold">Product not found</h2>
        <a href="/" class="inline-block mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold">Back to Store</a>
      </div>
    `;
  }
}

function stepQty(delta) {
  const input = document.getElementById('detail-qty');
  if (!input || !loadedProduct) return;
  const val = Math.max(1, Math.min(loadedProduct.stock || 99, (parseInt(input.value, 10) || 1) + delta));
  input.value = val;
}

function handleDetailAdd(buyNow) {
  if (!loadedProduct) return;
  const qty = Math.max(1, parseInt(document.getElementById('detail-qty')?.value, 10) || 1);
  AyuShop.addToCart(loadedProduct, qty);
  if (buyNow) {
    window.location.href = '/checkout';
  }
}

document.addEventListener('DOMContentLoaded', loadProductDetail);
