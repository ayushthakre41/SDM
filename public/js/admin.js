let admCategories = [];
let admProducts = [];
let admDiscounts = [];
let admOrders = [];
let admUsers = [];

const ORDER_STATUS_COLORS = {
  Pending: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  Confirmed: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  Shipped: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  Delivered: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  Cancelled: 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
};

function switchAdminTab(tabName) {
  ['orders', 'products', 'categories', 'discounts', 'users'].forEach((t) => {
    document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tabName);
    const btn = document.querySelector(`[data-adm-tab="${t}"]`);
    if (btn) {
      btn.className =
        t === tabName
          ? 'px-4 py-2 rounded-xl text-sm font-bold bg-brand-600 text-white shrink-0'
          : 'px-4 py-2 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0';
    }
  });
}

function openAdminModal(title, html) {
  document.getElementById('admin-modal-title').textContent = title;
  document.getElementById('admin-modal-body').innerHTML = html;
  document.getElementById('admin-modal-backdrop').classList.remove('hidden');
}

function closeAdminModal() {
  document.getElementById('admin-modal-backdrop').classList.add('hidden');
}

async function loadAllAdminData() {
  await Promise.all([
    loadAdminStats(),
    loadAdminCategories(),
    loadAdminProducts(),
    loadAdminDiscounts(),
    loadAdminOrders(),
    loadAdminUsers()
  ]);
}

async function loadAdminStats() {
  const res = await fetch('/api/admin/stats');
  if (!res.ok) return;
  const { stats } = await res.json();
  const cards = [
    ['Revenue', AyuShop.formatINR(stats.revenue), 'text-emerald-600 dark:text-emerald-400'],
    ['Total Orders', stats.totalOrders, 'text-brand-600 dark:text-brand-400'],
    ['Pending', stats.pendingOrders, 'text-amber-600 dark:text-amber-400'],
    ['Products', stats.productsCount, 'text-indigo-600 dark:text-indigo-400'],
    ['Categories', stats.categoriesCount, 'text-purple-600 dark:text-purple-400'],
    ['Customers', stats.customersCount, 'text-cyan-600 dark:text-cyan-400']
  ];
  document.getElementById('admin-kpis').innerHTML = cards
    .map(
      ([label, val, color]) => `
      <div class="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div class="text-xs font-bold uppercase text-slate-400">${label}</div>
        <div class="text-xl font-extrabold mt-1 ${color}">${val}</div>
      </div>
    `
    )
    .join('');
}

// ========================
// CATEGORIES
// ========================
async function loadAdminCategories() {
  const res = await fetch('/api/categories?all=1');
  const data = await res.json();
  admCategories = data.categories || [];
  renderAdminCategories();
}

function renderAdminCategories() {
  const grid = document.getElementById('adm-categories-grid');
  grid.innerHTML = admCategories
    .map(
      (c) => `
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4">
        <div>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="text-2xl">${AyuShop.esc(c.icon)}</span>
              <div>
                <h3 class="font-bold text-base">${AyuShop.esc(c.name)}</h3>
                <span class="text-xs text-slate-400">/${AyuShop.esc(c.slug)} • ${c.product_count} items</span>
              </div>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${c.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'}">
              ${c.is_active ? 'Active' : 'Hidden'}
            </span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-3">${AyuShop.esc(c.description || 'No description')}</p>
        </div>
        <div class="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button onclick="openCategoryModal(${c.id})" class="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-brand-600 hover:text-white transition">Edit</button>
          <button onclick="deleteCategory(${c.id})" class="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold">Delete</button>
        </div>
      </div>
    `
    )
    .join('');
}

function openCategoryModal(id = null) {
  const cat = id ? admCategories.find((c) => c.id === id) : null;
  openAdminModal(
    cat ? `Update Category: ${cat.name}` : 'Add New Category',
    `<form id="cat-modal-form" class="space-y-4">
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Category Name</label>
        <input id="m-cat-name" type="text" required value="${AyuShop.esc(cat?.name || '')}" placeholder="e.g. Sports & Fitness" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Emoji Icon</label>
        <input id="m-cat-icon" type="text" value="${AyuShop.esc(cat?.icon || '🛍️')}" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
        <textarea id="m-cat-desc" rows="2" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">${AyuShop.esc(cat?.description || '')}</textarea>
      </div>
      <label class="flex items-center gap-2 text-sm font-medium">
        <input id="m-cat-active" type="checkbox" ${!cat || cat.is_active ? 'checked' : ''} class="rounded text-brand-600" />
        <span>Category Active on Storefront</span>
      </label>
      <button type="submit" class="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm">
        ${cat ? 'Save Changes' : 'Create Category'}
      </button>
    </form>`
  );

  document.getElementById('cat-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('m-cat-name').value.trim(),
      icon: document.getElementById('m-cat-icon').value.trim() || '🛍️',
      description: document.getElementById('m-cat-desc').value.trim(),
      is_active: document.getElementById('m-cat-active').checked ? 1 : 0
    };
    const res = await fetch(cat ? `/api/admin/categories/${cat.id}` : '/api/admin/categories', {
      method: cat ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return AyuShop.toast(data.error || 'Error', 'error');
    AyuShop.toast(data.message, 'success');
    closeAdminModal();
    loadAllAdminData();
  };
}

async function deleteCategory(id) {
  if (!confirm('Delete this category and its products?')) return;
  const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) return AyuShop.toast(data.error || 'Failed', 'error');
  AyuShop.toast('Category deleted', 'success');
  loadAllAdminData();
}

// ========================
// PRODUCTS / ITEMS & PRICES
// ========================
async function loadAdminProducts() {
  const res = await fetch('/api/products?all=1');
  const data = await res.json();
  admProducts = data.products || [];
  renderAdminProducts();
}

function renderAdminProducts() {
  const tbody = document.getElementById('adm-products-tbody');
  const q = (document.getElementById('adm-prod-search')?.value || '').trim().toLowerCase();
  const filtered = admProducts.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.category_name.toLowerCase().includes(q)
  );

  tbody.innerHTML = filtered
    .map(
      (p) => `
      <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
        <td class="p-3.5">
          <div class="flex items-center gap-3">
            <img src="${AyuShop.esc(p.image_url)}" class="w-10 h-10 rounded-lg object-cover bg-slate-100" />
            <div>
              <div class="font-bold line-clamp-1">${AyuShop.esc(p.name)}</div>
              <div class="text-xs text-slate-400">${p.is_featured ? '★ Featured' : 'Standard'}</div>
            </div>
          </div>
        </td>
        <td class="p-3.5 text-xs font-semibold">${AyuShop.esc(p.category_name)}</td>
        <td class="p-3.5 font-semibold">${AyuShop.formatINR(p.price)}</td>
        <td class="p-3.5 text-accent-500 font-bold">${p.discount_percent}%</td>
        <td class="p-3.5 font-extrabold text-emerald-600 dark:text-emerald-400">${AyuShop.formatINR(p.final_price)}</td>
        <td class="p-3.5 font-semibold">${p.stock}</td>
        <td class="p-3.5">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${p.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'}">
            ${p.is_active ? 'Active' : 'Hidden'}
          </span>
        </td>
        <td class="p-3.5 text-right space-x-1.5 whitespace-nowrap">
          <button onclick="openProductModal(${p.id})" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-brand-600 hover:text-white transition">Edit</button>
          <button onclick="deleteProduct(${p.id})" class="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold">Del</button>
        </td>
      </tr>
    `
    )
    .join('');
}

function openProductModal(id = null) {
  const prod = id ? admProducts.find((p) => p.id === id) : null;
  const catOptions = admCategories
    .map((c) => `<option value="${c.id}" ${prod?.category_id === c.id ? 'selected' : ''}>${AyuShop.esc(c.icon)} ${AyuShop.esc(c.name)}</option>`)
    .join('');

  const imagePresets = [
    ['/images/products/men-shirt.svg', 'Men Shirt'],
    ['/images/products/women-dress.svg', 'Women Dress'],
    ['/images/products/children-hoodie.svg', 'Children Hoodie'],
    ['/images/products/winter-jacket.svg', 'Winter Jacket'],
    ['/images/products/summer-shirt.svg', 'Summer Shirt'],
    ['/images/products/grocery-coffee.svg', 'Groceries'],
    ['/images/products/elec-earbuds.svg', 'Electronics'],
    ['/images/products/home-airfryer.svg', 'Home & Kitchen']
  ];

  openAdminModal(
    prod ? `Update Item: ${prod.name}` : 'Add New Product Item',
    `<form id="prod-modal-form" class="space-y-3.5">
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Category</label>
        <select id="m-prod-cat" required class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">${catOptions}</select>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Item Name</label>
        <input id="m-prod-name" type="text" required value="${AyuShop.esc(prod?.name || '')}" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Price (₹)</label>
          <input id="m-prod-price" type="number" step="0.01" min="1" required value="${prod?.price || ''}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Discount %</label>
          <input id="m-prod-disc" type="number" step="1" min="0" max="95" value="${prod?.discount_percent ?? 0}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Stock</label>
          <input id="m-prod-stock" type="number" min="0" value="${prod?.stock ?? 30}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Image URL (or pick preset)</label>
        <div class="flex gap-2">
          <input id="m-prod-img" type="text" required value="${AyuShop.esc(prod?.image_url || '/images/products/elec-earbuds.svg')}" class="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          <select onchange="if(this.value) document.getElementById('m-prod-img').value=this.value" class="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            <option value="">Presets...</option>
            ${imagePresets.map(([u, l]) => `<option value="${u}">${l}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
        <textarea id="m-prod-desc" rows="3" required class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">${AyuShop.esc(prod?.description || '')}</textarea>
      </div>
      <div class="flex gap-5 text-sm">
        <label class="flex items-center gap-2"><input id="m-prod-feat" type="checkbox" ${prod?.is_featured ? 'checked' : ''} class="rounded text-brand-600" /><span>Featured</span></label>
        <label class="flex items-center gap-2"><input id="m-prod-active" type="checkbox" ${!prod || prod.is_active ? 'checked' : ''} class="rounded text-brand-600" /><span>Active</span></label>
      </div>
      <button type="submit" class="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm">
        ${prod ? 'Update Item & Price' : 'Add Item to Catalog'}
      </button>
    </form>`
  );

  document.getElementById('prod-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      category_id: Number(document.getElementById('m-prod-cat').value),
      name: document.getElementById('m-prod-name').value.trim(),
      price: Number(document.getElementById('m-prod-price').value),
      discount_percent: Number(document.getElementById('m-prod-disc').value) || 0,
      stock: Number(document.getElementById('m-prod-stock').value) || 0,
      image_url: document.getElementById('m-prod-img').value.trim(),
      description: document.getElementById('m-prod-desc').value.trim(),
      is_featured: document.getElementById('m-prod-feat').checked ? 1 : 0,
      is_active: document.getElementById('m-prod-active').checked ? 1 : 0
    };
    const res = await fetch(prod ? `/api/admin/products/${prod.id}` : '/api/admin/products', {
      method: prod ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return AyuShop.toast(data.error || 'Error', 'error');
    AyuShop.toast(data.message, 'success');
    closeAdminModal();
    loadAllAdminData();
  };
}

async function deleteProduct(id) {
  if (!confirm('Delete this item permanently?')) return;
  const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) return AyuShop.toast(data.error || 'Failed', 'error');
  AyuShop.toast('Item deleted', 'success');
  loadAllAdminData();
}

// ========================
// DISCOUNTS
// ========================
async function loadAdminDiscounts() {
  const res = await fetch('/api/admin/discounts');
  const data = await res.json();
  admDiscounts = data.discounts || [];
  renderAdminDiscounts();
}

function renderAdminDiscounts() {
  const grid = document.getElementById('adm-discounts-grid');
  grid.innerHTML = admDiscounts
    .map(
      (d) => `
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between">
            <span class="px-3 py-1 rounded-lg bg-amber-400/20 text-amber-600 dark:text-amber-300 font-extrabold text-sm tracking-wider">${AyuShop.esc(d.code)}</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${d.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'}">
              ${d.is_active ? 'Active' : 'Disabled'}
            </span>
          </div>
          <h3 class="font-bold mt-3">${AyuShop.esc(d.title)}</h3>
          <p class="text-xs text-slate-500 mt-1">${AyuShop.esc(d.description)}</p>
          <div class="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-0.5">
            <div>Value: ${d.discount_type === 'percent' ? `${d.discount_value}% OFF` : `₹${d.discount_value} FLAT OFF`}</div>
            <div>Min Order: ${AyuShop.formatINR(d.min_order_amount)} • Expires: ${AyuShop.esc(d.valid_until || 'Never')}</div>
          </div>
        </div>
        <div class="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button onclick="openDiscountModal(${d.id})" class="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-brand-600 hover:text-white transition">Edit</button>
          <button onclick="deleteDiscount(${d.id})" class="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold">Delete</button>
        </div>
      </div>
    `
    )
    .join('');
}

function openDiscountModal(id = null) {
  const disc = id ? admDiscounts.find((d) => d.id === id) : null;
  const catOptions = `<option value="">All Categories (Promo Code)</option>` +
    admCategories.map((c) => `<option value="${c.id}" ${disc?.category_id === c.id ? 'selected' : ''}>${AyuShop.esc(c.name)}</option>`).join('');

  openAdminModal(
    disc ? `Update Discount: ${disc.code}` : 'Add New Discount / Offer',
    `<form id="disc-modal-form" class="space-y-3.5">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Promo Code</label>
          <input id="m-disc-code" type="text" required value="${AyuShop.esc(disc?.code || '')}" placeholder="WINTER20" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm uppercase" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Type</label>
          <select id="m-disc-type" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
            <option value="percent" ${disc?.discount_type === 'percent' ? 'selected' : ''}>Percentage (%)</option>
            <option value="flat" ${disc?.discount_type === 'flat' ? 'selected' : ''}>Flat Amount (₹)</option>
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Offer Title</label>
        <input id="m-disc-title" type="text" required value="${AyuShop.esc(disc?.title || '')}" placeholder="Winter Clearance 20% Off" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Value</label>
          <input id="m-disc-val" type="number" step="0.01" min="1" required value="${disc?.discount_value || ''}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Min Order (₹)</label>
          <input id="m-disc-min" type="number" min="0" value="${disc?.min_order_amount ?? 0}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Valid Until</label>
          <input id="m-disc-exp" type="date" value="${AyuShop.esc(disc?.valid_until || '2027-12-31')}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Target Category (Optional)</label>
        <select id="m-disc-cat" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">${catOptions}</select>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
        <input id="m-disc-desc" type="text" value="${AyuShop.esc(disc?.description || '')}" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <label class="flex items-center gap-2 text-xs font-medium">
        <input id="m-disc-apply-cat" type="checkbox" class="rounded text-brand-600" />
        <span>Also apply this % discount directly to all items in the selected category</span>
      </label>
      <label class="flex items-center gap-2 text-sm font-medium">
        <input id="m-disc-active" type="checkbox" ${!disc || disc.is_active ? 'checked' : ''} class="rounded text-brand-600" />
        <span>Active</span>
      </label>
      <button type="submit" class="w-full py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-bold text-sm">
        ${disc ? 'Update Discount' : 'Create Discount'}
      </button>
    </form>`
  );

  document.getElementById('disc-modal-form').onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      code: document.getElementById('m-disc-code').value.trim().toUpperCase(),
      discount_type: document.getElementById('m-disc-type').value,
      title: document.getElementById('m-disc-title').value.trim(),
      discount_value: Number(document.getElementById('m-disc-val').value),
      min_order_amount: Number(document.getElementById('m-disc-min').value) || 0,
      valid_until: document.getElementById('m-disc-exp').value || null,
      category_id: document.getElementById('m-disc-cat').value || null,
      description: document.getElementById('m-disc-desc').value.trim(),
      apply_to_category_items: document.getElementById('m-disc-apply-cat').checked,
      is_active: document.getElementById('m-disc-active').checked ? 1 : 0
    };
    const res = await fetch(disc ? `/api/admin/discounts/${disc.id}` : '/api/admin/discounts', {
      method: disc ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return AyuShop.toast(data.error || 'Error', 'error');
    AyuShop.toast(data.message, 'success');
    closeAdminModal();
    loadAllAdminData();
  };
}

async function deleteDiscount(id) {
  if (!confirm('Delete this discount?')) return;
  await fetch(`/api/admin/discounts/${id}`, { method: 'DELETE' });
  AyuShop.toast('Discount removed', 'success');
  loadAllAdminData();
}

// ========================
// ORDERS (VIEW, ADD, UPDATE, CANCEL)
// ========================
async function loadAdminOrders() {
  const search = document.getElementById('adm-order-search')?.value.trim() || '';
  const status = document.getElementById('adm-order-status')?.value || 'all';
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status !== 'all') params.set('status', status);

  const res = await fetch(`/api/admin/orders?${params.toString()}`);
  const data = await res.json();
  admOrders = data.orders || [];
  renderAdminOrders();
}

function renderAdminOrders() {
  const list = document.getElementById('adm-orders-list');
  if (admOrders.length === 0) {
    list.innerHTML = `<div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-slate-500">No matching orders found.</div>`;
    return;
  }

  list.innerHTML = admOrders
    .map(
      (o) => `
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div class="flex items-center gap-2.5">
              <span class="font-extrabold text-base">${AyuShop.esc(o.order_number)}</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${ORDER_STATUS_COLORS[o.status] || ''}">${AyuShop.esc(o.status)}</span>
            </div>
            <div class="text-xs text-slate-500 mt-0.5">
              ${AyuShop.esc(o.customer_name)} (${AyuShop.esc(o.customer_email)}) • 📞 ${AyuShop.esc(o.contact_no)} • ${AyuShop.esc(o.created_at)}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-base font-extrabold mr-2">${AyuShop.formatINR(o.total_amount)}</span>
            <button onclick="openEditOrderModal(${o.id})" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-brand-600 hover:text-white transition">View / Update</button>
            ${o.status !== 'Cancelled' ? `<button onclick="adminCancelOrder(${o.id})" class="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-100 transition">Cancel Order</button>` : ''}
          </div>
        </div>
        <div class="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div>Items: ${(o.items || []).map((i) => `${AyuShop.esc(i.product_name)} ×${i.quantity}`).join(', ')}</div>
          <div>Ship: ${AyuShop.esc(o.shipping_address)}</div>
        </div>
      </div>
    `
    )
    .join('');
}

function openEditOrderModal(id) {
  const o = admOrders.find((ord) => ord.id === id);
  if (!o) return;
  const statuses = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
  openAdminModal(
    `Order ${o.order_number}`,
    `<div class="space-y-4">
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1.5">
        <div class="font-bold text-sm mb-1">Line Items</div>
        ${(o.items || []).map((it) => `<div class="flex justify-between"><span>${AyuShop.esc(it.product_name)} × ${it.quantity}</span><strong>${AyuShop.formatINR(it.line_total)}</strong></div>`).join('')}
        <div class="border-t border-slate-200 dark:border-slate-700 pt-1.5 flex justify-between font-extrabold text-sm">
          <span>Total (${AyuShop.esc(o.payment_method)})</span>
          <span>${AyuShop.formatINR(o.total_amount)}</span>
        </div>
      </div>
      <form id="edit-order-form" class="space-y-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Order Status</label>
          <select id="m-ord-status" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
            ${statuses.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Customer Name</label>
            <input id="m-ord-name" type="text" required value="${AyuShop.esc(o.customer_name)}" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Contact No. (Max 10)</label>
            <input id="m-ord-contact" type="tel" maxlength="10" required value="${AyuShop.esc(o.contact_no)}" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,10)" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Shipping Address</label>
          <textarea id="m-ord-addr" rows="2" required class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">${AyuShop.esc(o.shipping_address)}</textarea>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Admin Notes</label>
          <input id="m-ord-notes" type="text" value="${AyuShop.esc(o.notes || '')}" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm">Save Order Updates</button>
      </form>
    </div>`
  );

  document.getElementById('edit-order-form').onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/orders/${o.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: document.getElementById('m-ord-status').value,
        customer_name: document.getElementById('m-ord-name').value.trim(),
        contact_no: document.getElementById('m-ord-contact').value.trim(),
        shipping_address: document.getElementById('m-ord-addr').value.trim(),
        notes: document.getElementById('m-ord-notes').value.trim()
      })
    });
    const data = await res.json();
    if (!res.ok) return AyuShop.toast(data.error || 'Error', 'error');
    AyuShop.toast('Order updated!', 'success');
    closeAdminModal();
    loadAllAdminData();
  };
}

function openAddOrderModal() {
  const prodOptions = admProducts
    .map((p) => `<option value="${p.id}">${AyuShop.esc(p.name)} — ${AyuShop.formatINR(p.final_price)}</option>`)
    .join('');

  openAdminModal(
    'Add New Order (Admin)',
    `<form id="add-order-form" class="space-y-3">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Customer Name</label>
          <input id="ao-name" type="text" required placeholder="Customer Name" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Email</label>
          <input id="ao-email" type="email" required placeholder="customer@example.com" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Contact No. (Max 10)</label>
          <input id="ao-contact" type="tel" required maxlength="10" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,10)" placeholder="9876543210" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Initial Status</label>
          <select id="ao-status" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Shipped">Shipped</option>
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Shipping Address</label>
        <input id="ao-addr" type="text" required placeholder="Full shipping address" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div class="col-span-2">
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Select Item</label>
          <select id="ao-prod" required class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">${prodOptions}</select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Qty</label>
          <input id="ao-qty" type="number" min="1" value="1" required class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Payment</label>
          <select id="ao-pay" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm">
            <option value="COD">COD</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Promo Code (Optional)</label>
          <input id="ao-promo" type="text" placeholder="AYU10" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm uppercase" />
        </div>
      </div>
      <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm">Create Order</button>
    </form>`
  );

  document.getElementById('add-order-form').onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: document.getElementById('ao-name').value.trim(),
        customer_email: document.getElementById('ao-email').value.trim(),
        contact_no: document.getElementById('ao-contact').value.trim(),
        status: document.getElementById('ao-status').value,
        shipping_address: document.getElementById('ao-addr').value.trim(),
        product_id: Number(document.getElementById('ao-prod').value),
        quantity: Number(document.getElementById('ao-qty').value) || 1,
        payment_method: document.getElementById('ao-pay').value,
        discount_code: document.getElementById('ao-promo').value.trim()
      })
    });
    const data = await res.json();
    if (!res.ok) return AyuShop.toast(data.error || 'Error creating order', 'error');
    AyuShop.toast(`Order ${data.order.order_number} created!`, 'success');
    closeAdminModal();
    loadAllAdminData();
  };
}

async function adminCancelOrder(id) {
  if (!confirm('Cancel this order and restore product stock?')) return;
  const res = await fetch(`/api/admin/orders/${id}/cancel`, { method: 'PATCH' });
  const data = await res.json();
  if (!res.ok) return AyuShop.toast(data.error || 'Failed', 'error');
  AyuShop.toast('Order cancelled!', 'success');
  loadAllAdminData();
}

// ========================
// USERS
// ========================
async function loadAdminUsers() {
  const res = await fetch('/api/admin/users');
  if (!res.ok) return;
  const data = await res.json();
  admUsers = data.users || [];
  document.getElementById('adm-users-tbody').innerHTML = admUsers
    .map(
      (u) => `
      <tr>
        <td class="p-3.5 font-semibold">${AyuShop.esc(u.name)}</td>
        <td class="p-3.5 text-slate-500">${AyuShop.esc(u.email)}</td>
        <td class="p-3.5">${AyuShop.esc(u.contact_no)}</td>
        <td class="p-3.5 text-xs text-slate-500 max-w-xs truncate">${AyuShop.esc(u.address)}</td>
        <td class="p-3.5"><span class="px-2 py-0.5 rounded-full text-xs font-bold ${u.role === 'admin' ? 'bg-amber-500/15 text-amber-600' : 'bg-brand-500/15 text-brand-600'}">${AyuShop.esc(u.role)}</span></td>
      </tr>
    `
    )
    .join('');
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await AyuShop.fetchUser();
  if (!user || user.role !== 'admin') {
    document.getElementById('admin-login-gate').classList.remove('hidden');
  } else {
    document.getElementById('admin-panel').classList.remove('hidden');
    loadAllAdminData();
  }

  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('admin-login-err');
    errEl.classList.add('hidden');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('adm-email').value.trim(),
        password: document.getElementById('adm-pass').value
      })
    });
    const data = await res.json();
    if (!res.ok || data.user?.role !== 'admin') {
      errEl.textContent = !res.ok ? data.error : 'This account does not have Admin privileges.';
      errEl.classList.remove('hidden');
      return;
    }
    document.getElementById('admin-login-gate').classList.add('hidden');
    document.getElementById('admin-panel').classList.remove('hidden');
    AyuShop.fetchUser();
    loadAllAdminData();
  });
});
