let currentCategory = 'all';
let currentSearch = '';
let allProductsCache = [];

function getUrlParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get('category') || 'all',
    search: params.get('search') || ''
  };
}

async function loadCategories() {
  const res = await fetch('/api/categories');
  const data = await res.json();
  const strip = document.getElementById('categories-strip');
  if (!strip) return;

  const allPill = `
    <button onclick="selectCategory('all')" data-cat-btn="all"
      class="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
        currentCategory === 'all'
          ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20'
          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-500'
      }">
      <span>✨</span><span>All</span>
    </button>
  `;

  const catPills = (data.categories || [])
    .map(
      (c) => `
      <button onclick="selectCategory('${AyuShop.esc(c.slug)}')" data-cat-btn="${AyuShop.esc(c.slug)}"
        class="shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
          currentCategory === c.slug
            ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20'
            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-500'
        }">
        <span>${AyuShop.esc(c.icon)}</span>
        <span>${AyuShop.esc(c.name)}</span>
        <span class="text-[11px] opacity-70">(${c.product_count})</span>
      </button>
    `
    )
    .join('');

  strip.innerHTML = allPill + catPills;
}

async function loadHeroDiscounts() {
  const box = document.getElementById('hero-discounts-list');
  if (!box) return;
  try {
    const res = await fetch('/api/discounts/active');
    const data = await res.json();
    const list = (data.discounts || []).slice(0, 3);
    if (list.length === 0) {
      box.innerHTML = '<p class="text-sm text-slate-300">Great everyday prices across all categories!</p>';
      return;
    }
    box.innerHTML = list
      .map(
        (d) => `
        <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/10 border border-white/10">
          <div>
            <div class="text-sm font-bold text-white">${AyuShop.esc(d.title)}</div>
            <div class="text-xs text-slate-300 mt-0.5">${AyuShop.esc(d.description)}</div>
          </div>
          <button onclick="navigator.clipboard?.writeText('${AyuShop.esc(d.code)}'); AyuShop.toast('Copied code ${AyuShop.esc(d.code)}!', 'success')"
            class="shrink-0 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs tracking-wider shadow cursor-pointer transition">
            ${AyuShop.esc(d.code)}
          </button>
        </div>
      `
      )
      .join('');
  } catch {
    box.innerHTML = '';
  }
}

function selectCategory(slug) {
  currentCategory = slug;
  document.querySelectorAll('[data-cat-btn]').forEach((btn) => {
    const active = btn.getAttribute('data-cat-btn') === slug;
    btn.className = `shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition ${
      active
        ? 'bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-600/20'
        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-500'
    }`;
  });
  loadProducts();
}

window.onGlobalSearch = function (query) {
  currentSearch = query;
  loadProducts();
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
};

async function loadProducts() {
  const grid = document.getElementById('products-grid');
  const heading = document.getElementById('catalog-heading');
  const resetBtn = document.getElementById('clear-filters-btn');
  if (!grid) return;

  const dealsOnly = document.getElementById('filter-deals-only')?.checked ? '1' : '';
  const maxPrice = document.getElementById('filter-max-price')?.value || '';
  const sort = document.getElementById('sort-products')?.value || 'featured';

  const hasFilters = currentCategory !== 'all' || currentSearch || dealsOnly || maxPrice;
  if (resetBtn) resetBtn.classList.toggle('hidden', !hasFilters);

  const params = new URLSearchParams();
  if (currentCategory !== 'all') params.set('category', currentCategory);
  if (currentSearch) params.set('search', currentSearch);
  if (dealsOnly) params.set('discountOnly', '1');
  if (maxPrice) params.set('maxPrice', maxPrice);
  if (sort) params.set('sort', sort);

  grid.innerHTML = Array(8)
    .fill('<div class="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"></div>')
    .join('');

  const res = await fetch(`/api/products?${params.toString()}`);
  const data = await res.json();
  const products = data.products || [];
  allProductsCache = products;

  if (heading) {
    if (currentSearch) {
      heading.textContent = `Search results for "${currentSearch}" (${products.length})`;
    } else if (currentCategory !== 'all') {
      const activeBtn = document.querySelector(`[data-cat-btn="${currentCategory}"]`);
      heading.textContent = activeBtn ? `${activeBtn.textContent.replace(/\(\d+\)/, '').trim()} (${products.length})` : 'Filtered Products';
    } else {
      heading.textContent = `Featured & Trending Products (${products.length})`;
    }
  }

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div class="text-4xl mb-3">🔍</div>
        <h3 class="text-lg font-bold">No matching products found</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Try clearing your search or selecting a different category.</p>
        <button onclick="resetAllFilters()" class="mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">Show All Products</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = products
    .map((p) => {
      const outOfStock = p.stock <= 0;
      return `
        <article class="group flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-xl hover:border-brand-500/40 transition duration-200">
          <a href="/product/${AyuShop.esc(p.slug)}" class="relative block aspect-[5/4] overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img src="${AyuShop.esc(p.image_url)}" alt="${AyuShop.esc(p.name)}" loading="lazy"
              onerror="this.src='/images/products/cat-electronics.svg'"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
            ${p.discount_percent > 0 ? `<span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-accent-500 text-white text-xs font-extrabold shadow">${p.discount_percent}% OFF</span>` : ''}
            ${p.is_featured ? `<span class="absolute top-3 right-3 px-2 py-1 rounded-lg bg-slate-950/75 text-amber-300 text-[11px] font-bold">★ Top Pick</span>` : ''}
          </a>
          <div class="p-4 flex-1 flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span class="font-semibold text-brand-600 dark:text-brand-400">${AyuShop.esc(p.category_icon)} ${AyuShop.esc(p.category_name)}</span>
                <span class="flex items-center gap-1 font-semibold text-amber-500">★ ${p.rating} <span class="text-slate-400 font-normal">(${p.reviews_count})</span></span>
              </div>
              <a href="/product/${AyuShop.esc(p.slug)}" class="block font-bold text-slate-900 dark:text-white line-clamp-2 hover:text-brand-600 dark:hover:text-brand-400 transition">
                ${AyuShop.esc(p.name)}
              </a>
              <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">${AyuShop.esc(p.description)}</p>
            </div>
            <div>
              <div class="flex items-baseline gap-2 mb-3">
                <span class="text-lg font-extrabold text-slate-900 dark:text-white">${AyuShop.formatINR(p.final_price)}</span>
                ${p.discount_percent > 0 ? `<span class="text-xs line-through text-slate-400">${AyuShop.formatINR(p.price)}</span>` : ''}
                <span class="ml-auto text-[11px] font-semibold ${outOfStock ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}">
                  ${outOfStock ? 'Out of stock' : `${p.stock} left`}
                </span>
              </div>
              <div class="flex gap-2">
                <button ${outOfStock ? 'disabled' : ''} onclick="addProductById(${p.id})"
                  class="flex-1 py-2.5 px-3 rounded-xl font-semibold text-sm transition ${
                    outOfStock
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      : 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm shadow-brand-600/20'
                  }">
                  ${outOfStock ? 'Sold Out' : 'Add to Cart'}
                </button>
                <a href="/product/${AyuShop.esc(p.slug)}" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center hover:bg-slate-50 dark:hover:bg-slate-800 transition">
                  View
                </a>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function addProductById(id) {
  const prod = allProductsCache.find((p) => p.id === id);
  if (prod) AyuShop.addToCart(prod, 1);
}

function resetAllFilters() {
  currentCategory = 'all';
  currentSearch = '';
  const navIn = document.getElementById('navbar-search-input');
  const mobIn = document.getElementById('mobile-search-input');
  if (navIn) navIn.value = '';
  if (mobIn) mobIn.value = '';
  document.getElementById('filter-deals-only').checked = false;
  document.getElementById('filter-max-price').value = '';
  document.getElementById('sort-products').value = 'featured';
  selectCategory('all');
}

async function loadHomeBlogs() {
  const container = document.getElementById('home-blogs-grid');
  if (!container) return;
  try {
    const res = await fetch('/api/blogs');
    const data = await res.json();
    const blogs = data.blogs || [];
    container.innerHTML = blogs
      .map(
        (b) => `
        <article class="flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-xl transition">
          <a href="/blog/${AyuShop.esc(b.slug)}" class="block aspect-video overflow-hidden bg-slate-800">
            <img src="${AyuShop.esc(b.cover_image)}" alt="${AyuShop.esc(b.title)}" loading="lazy" class="w-full h-full object-cover hover:scale-105 transition duration-300" />
          </a>
          <div class="p-5 flex-1 flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-400 mb-2">
                <span>${AyuShop.esc(b.read_time)}</span>
                <span>•</span>
                <span class="text-slate-500 dark:text-slate-400">${AyuShop.esc(b.published_at)}</span>
              </div>
              <a href="/blog/${AyuShop.esc(b.slug)}" class="block text-lg font-bold text-slate-900 dark:text-white line-clamp-2 hover:text-brand-600 dark:hover:text-brand-400">
                ${AyuShop.esc(b.title)}
              </a>
              <p class="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 mt-2">${AyuShop.esc(b.excerpt)}</p>
            </div>
            <a href="/blog/${AyuShop.esc(b.slug)}" class="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand-600 dark:text-brand-400 hover:underline">
              Read Technical Guide →
            </a>
          </div>
        </article>
      `
      )
      .join('');
  } catch {
    container.innerHTML = '';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const { category, search } = getUrlParams();
  currentCategory = category;
  currentSearch = search;

  setTimeout(() => {
    const navIn = document.getElementById('navbar-search-input');
    const mobIn = document.getElementById('mobile-search-input');
    if (navIn && search) navIn.value = search;
    if (mobIn && search) mobIn.value = search;
  }, 50);

  document.getElementById('filter-deals-only')?.addEventListener('change', loadProducts);
  document.getElementById('filter-max-price')?.addEventListener('change', loadProducts);
  document.getElementById('sort-products')?.addEventListener('change', loadProducts);
  document.getElementById('clear-filters-btn')?.addEventListener('click', resetAllFilters);

  await Promise.all([loadCategories(), loadHeroDiscounts(), loadProducts(), loadHomeBlogs()]);
});
