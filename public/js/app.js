// AyuShop Global App Core: Theme Toggle, Auth State, Navbar/Footer Shell, Cart Drawer, Toasts
(function () {
  // Apply saved or preferred theme immediately
  const savedTheme = localStorage.getItem('ayushop_theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
})();

const AyuShop = {
  user: null,
  cart: [],

  initCart() {
    try {
      this.cart = JSON.parse(localStorage.getItem('ayushop_cart') || '[]');
    } catch {
      this.cart = [];
    }
    this.updateCartBadges();
  },

  saveCart() {
    localStorage.setItem('ayushop_cart', JSON.stringify(this.cart));
    this.updateCartBadges();
    this.renderCartDrawer();
  },

  addToCart(product, qty = 1) {
    const existing = this.cart.find((c) => c.id === product.id);
    const finalPrice = Number((product.price * (1 - (product.discount_percent || 0) / 100)).toFixed(2));
    if (existing) {
      existing.quantity = Math.min(product.stock || 99, existing.quantity + qty);
      existing.final_price = finalPrice;
      existing.price = product.price;
      existing.discount_percent = product.discount_percent || 0;
    } else {
      this.cart.push({
        id: product.id,
        slug: product.slug,
        name: product.name,
        image_url: product.image_url,
        price: product.price,
        discount_percent: product.discount_percent || 0,
        final_price: finalPrice,
        stock: product.stock || 50,
        quantity: qty
      });
    }
    this.saveCart();
    this.toast(`Added "${product.name}" to cart`, 'success');
  },

  updateCartQty(productId, delta) {
    const item = this.cart.find((c) => c.id === productId);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
      this.cart = this.cart.filter((c) => c.id !== productId);
    } else if (item.stock && item.quantity > item.stock) {
      item.quantity = item.stock;
      this.toast(`Max available stock is ${item.stock}`, 'info');
    }
    this.saveCart();
  },

  removeFromCart(productId) {
    this.cart = this.cart.filter((c) => c.id !== productId);
    this.saveCart();
  },

  clearCart() {
    this.cart = [];
    this.saveCart();
  },

  getCartTotals() {
    let subtotal = 0;
    let mrpTotal = 0;
    let count = 0;
    for (const item of this.cart) {
      subtotal += item.final_price * item.quantity;
      mrpTotal += item.price * item.quantity;
      count += item.quantity;
    }
    return {
      subtotal: Number(subtotal.toFixed(2)),
      mrpTotal: Number(mrpTotal.toFixed(2)),
      savings: Number(Math.max(0, mrpTotal - subtotal).toFixed(2)),
      count
    };
  },

  updateCartBadges() {
    const { count } = this.getCartTotals();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      el.classList.toggle('hidden', count === 0);
    });
  },

  formatINR(amount) {
    const num = Number(amount) || 0;
    return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  },

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('ayushop_theme', isDark ? 'dark' : 'light');
    this.syncThemeIcons();
  },

  syncThemeIcons() {
    const isDark = document.documentElement.classList.contains('dark');
    document.querySelectorAll('[data-theme-sun]').forEach((el) => el.classList.toggle('hidden', !isDark));
    document.querySelectorAll('[data-theme-moon]').forEach((el) => el.classList.toggle('hidden', isDark));
  },

  async fetchUser() {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      this.user = data.user || null;
    } catch {
      this.user = null;
    }
    this.renderAuthNav();
    return this.user;
  },

  async logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    this.user = null;
    this.renderAuthNav();
    this.toast('Logged out successfully', 'info');
    if (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/orders')) {
      window.location.href = '/';
    }
  },

  renderAuthNav() {
    const authContainer = document.getElementById('nav-auth-area');
    const mobileAuthContainer = document.getElementById('mobile-auth-area');
    if (!authContainer) return;

    if (this.user) {
      const adminLink =
        this.user.role === 'admin'
          ? `<a href="/admin" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 transition">⚡ Admin</a>`
          : '';
      authContainer.innerHTML = `
        ${adminLink}
        <a href="/orders" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
          <span class="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">${this.esc(this.user.name[0].toUpperCase())}</span>
          <span class="max-w-[100px] truncate">${this.esc(this.user.name.split(' ')[0])}</span>
        </a>
        <button onclick="AyuShop.logout()" class="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition">
          Logout
        </button>
      `;
      if (mobileAuthContainer) {
        mobileAuthContainer.innerHTML = `
          <div class="text-xs text-slate-500 dark:text-slate-400 mb-2">Signed in as <strong class="text-slate-900 dark:text-white">${this.esc(this.user.name)}</strong></div>
          <div class="flex flex-wrap gap-2">
            <a href="/orders" class="flex-1 text-center px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm font-medium">My Orders</a>
            ${this.user.role === 'admin' ? `<a href="/admin" class="flex-1 text-center px-3 py-2 rounded-lg bg-amber-500 text-white text-sm font-semibold">Admin Panel</a>` : ''}
            <button onclick="AyuShop.logout()" class="px-3 py-2 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-sm font-semibold">Logout</button>
          </div>
        `;
      }
    } else {
      authContainer.innerHTML = `
        <a href="/auth" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm shadow-brand-600/20 transition">
          Sign In
        </a>
      `;
      if (mobileAuthContainer) {
        mobileAuthContainer.innerHTML = `
          <a href="/auth" class="block w-full text-center px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">Sign In / Register</a>
        `;
      }
    }
  },

  openCart() {
    const drawer = document.getElementById('cart-drawer-backdrop');
    if (drawer) {
      drawer.classList.remove('hidden');
      this.renderCartDrawer();
      document.body.style.overflow = 'hidden';
    }
  },

  closeCart() {
    const drawer = document.getElementById('cart-drawer-backdrop');
    if (drawer) {
      drawer.classList.add('hidden');
      document.body.style.overflow = '';
    }
  },

  renderCartDrawer() {
    const list = document.getElementById('cart-drawer-items');
    const summary = document.getElementById('cart-drawer-summary');
    if (!list || !summary) return;

    if (this.cart.length === 0) {
      list.innerHTML = `
        <div class="flex flex-col items-center justify-center py-16 text-center px-4">
          <div class="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-3xl mb-3">🛒</div>
          <p class="font-semibold text-slate-800 dark:text-slate-200">Your AyuShop cart is empty</p>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Explore Men, Women, Electronics, Groceries and more!</p>
          <button onclick="AyuShop.closeCart()" class="mt-4 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition">Start Shopping</button>
        </div>
      `;
      summary.innerHTML = '';
      return;
    }

    list.innerHTML = this.cart
      .map(
        (item) => `
        <div class="flex gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <img src="${this.esc(item.image_url)}" alt="${this.esc(item.name)}" class="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-200 dark:bg-slate-700" />
          <div class="flex-1 min-w-0">
            <a href="/product/${this.esc(item.slug)}" class="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 hover:text-brand-600 dark:hover:text-brand-400">${this.esc(item.name)}</a>
            <div class="flex items-center gap-2 mt-1">
              <span class="text-sm font-bold text-slate-900 dark:text-white">${this.formatINR(item.final_price)}</span>
              ${item.discount_percent > 0 ? `<span class="text-xs line-through text-slate-400">${this.formatINR(item.price)}</span>` : ''}
            </div>
            <div class="flex items-center justify-between mt-2">
              <div class="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <button onclick="AyuShop.updateCartQty(${item.id}, -1)" class="px-2.5 py-0.5 text-sm font-bold hover:text-brand-600">−</button>
                <span class="px-2 text-xs font-semibold">${item.quantity}</span>
                <button onclick="AyuShop.updateCartQty(${item.id}, 1)" class="px-2.5 py-0.5 text-sm font-bold hover:text-brand-600">+</button>
              </div>
              <button onclick="AyuShop.removeFromCart(${item.id})" class="text-xs text-rose-500 hover:underline font-medium">Remove</button>
            </div>
          </div>
        </div>
      `
      )
      .join('');

    const { subtotal, savings } = this.getCartTotals();
    summary.innerHTML = `
      <div class="space-y-1.5 text-sm mb-4">
        ${savings > 0 ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium"><span>Item Savings</span><span>−${this.formatINR(savings)}</span></div>` : ''}
        <div class="flex justify-between text-base font-bold text-slate-900 dark:text-white">
          <span>Subtotal</span>
          <span>${this.formatINR(subtotal)}</span>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400">Apply promo codes like <strong>AYU10</strong> at checkout.</p>
      </div>
      <a href="/checkout" class="block w-full text-center py-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-semibold shadow-lg shadow-brand-600/25 transition">
        Proceed to Checkout →
      </a>
    `;
  },

  toast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none';
      document.body.appendChild(container);
    }
    const colors = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-rose-600 text-white',
      info: 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-700'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center justify-between gap-3 animate-fade-in-up ${colors[type] || colors.info}`;
    el.innerHTML = `<span>${this.esc(message)}</span><button class="opacity-75 hover:opacity-100 font-bold" onclick="this.parentElement.remove()">✕</button>`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  },

  renderShell() {
    const header = document.getElementById('site-header');
    if (header) {
      header.innerHTML = `
        <div class="bg-gradient-to-r from-brand-700 via-indigo-600 to-accent-500 text-white text-xs py-1.5 px-3 text-center font-medium">
          🚀 Mega Deals Live! Use code <span class="font-bold underline decoration-dotted">AYU10</span> for 10% OFF (Min ₹999) or <span class="font-bold underline decoration-dotted">MEGA250</span> for ₹250 OFF!
        </div>
        <nav class="sticky top-0 z-40 backdrop-blur-lg bg-white/90 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex items-center justify-between h-16 gap-3">
              <!-- Brand + Mobile Trigger -->
              <div class="flex items-center gap-2.5">
                <button id="mobile-menu-btn" aria-label="Open menu" class="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
                </button>
                <a href="/" class="flex items-center gap-2.5 group">
                  <img src="/images/favicon.svg" alt="AyuShop Logo" class="w-9 h-9 rounded-xl shadow-sm group-hover:scale-105 transition" />
                  <div class="leading-tight">
                    <span class="text-xl font-extrabold tracking-tight bg-gradient-to-r from-brand-600 to-accent-500 bg-clip-text text-transparent">AyuShop</span>
                    <span class="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-slate-400">Everything Store</span>
                  </div>
                </a>
              </div>

              <!-- Global Search (Desktop) -->
              <form id="navbar-search-form" class="hidden md:flex flex-1 max-w-xl mx-4">
                <div class="relative w-full">
                  <input id="navbar-search-input" type="search" placeholder="Search Men, Women, Winter Wear, Groceries, Electronics..."
                    class="w-full pl-4 pr-11 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-white transition" />
                  <button type="submit" aria-label="Search products" class="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"/></svg>
                  </button>
                </div>
              </form>

              <!-- Right Nav Actions -->
              <div class="flex items-center gap-2 sm:gap-3">
                <div class="hidden lg:flex items-center gap-1 text-sm font-medium">
                  <a href="/#catalog" class="px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Shop</a>
                  <a href="/blogs" class="px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Tech Blogs</a>
                  <a href="/orders" class="px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Orders</a>
                </div>

                <!-- Light/Dark Theme Toggle in Navbar -->
                <button id="theme-toggle-btn" onclick="AyuShop.toggleTheme()" title="Toggle Light/Dark Theme" aria-label="Toggle Light/Dark Theme"
                  class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition">
                  <svg data-theme-sun class="w-5 h-5 hidden" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>
                  </svg>
                  <svg data-theme-moon class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>
                  </svg>
                </button>

                <!-- Cart Button -->
                <button onclick="AyuShop.openCart()" aria-label="Open shopping cart"
                  class="relative p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                  <span data-cart-count class="hidden absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-accent-500 text-white text-[11px] font-bold flex items-center justify-center shadow">0</span>
                </button>

                <!-- Auth Area -->
                <div id="nav-auth-area" class="flex items-center gap-2"></div>
              </div>
            </div>

            <!-- Mobile Search -->
            <form id="mobile-search-form" class="md:hidden pb-3">
              <div class="relative">
                <input id="mobile-search-input" type="search" placeholder="Search AyuShop products..."
                  class="w-full pl-4 pr-10 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
                <button type="submit" class="absolute right-2 top-1/2 -translate-y-1/2 text-brand-600 font-semibold text-xs">Go</button>
              </div>
            </form>
          </div>
        </nav>

        <!-- Mobile Slide Menu -->
        <div id="mobile-drawer" class="hidden fixed inset-0 z-50 lg:hidden">
          <div id="mobile-drawer-overlay" class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"></div>
          <div class="fixed inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 shadow-2xl p-5 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <span class="text-lg font-extrabold text-brand-600 dark:text-brand-400">AyuShop Menu</span>
                <button id="mobile-menu-close" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
              </div>
              <div class="mt-4 space-y-1.5 text-sm font-medium">
                <a href="/" class="block px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">🏠 Home Storefront</a>
                <a href="/#catalog" onclick="document.getElementById('mobile-drawer').classList.add('hidden')" class="block px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">🛍️ All Categories</a>
                <a href="/blogs" class="block px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">📝 Technical Blogs</a>
                <a href="/orders" class="block px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">📦 My Orders</a>
                <a href="/checkout" class="block px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">💳 Checkout</a>
                <a href="/admin" class="block px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400">⚡ Admin Portal</a>
              </div>
            </div>
            <div id="mobile-auth-area" class="pt-4 border-t border-slate-200 dark:border-slate-800"></div>
          </div>
        </div>

        <!-- Global Cart Drawer -->
        <div id="cart-drawer-backdrop" class="hidden fixed inset-0 z-50">
          <div onclick="AyuShop.closeCart()" class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"></div>
          <aside class="fixed inset-y-0 right-0 w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col">
            <div class="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 class="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">🛒 Shopping Cart <span data-cart-count class="px-2 py-0.5 text-xs rounded-full bg-brand-600 text-white">0</span></h2>
              <button onclick="AyuShop.closeCart()" class="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
            </div>
            <div id="cart-drawer-items" class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3"></div>
            <div id="cart-drawer-summary" class="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50"></div>
          </aside>
        </div>
      `;

      // Wire mobile menu
      const menuBtn = document.getElementById('mobile-menu-btn');
      const menuClose = document.getElementById('mobile-menu-close');
      const menuOverlay = document.getElementById('mobile-drawer-overlay');
      const drawer = document.getElementById('mobile-drawer');
      if (menuBtn && drawer) menuBtn.onclick = () => drawer.classList.remove('hidden');
      if (menuClose && drawer) menuClose.onclick = () => drawer.classList.add('hidden');
      if (menuOverlay && drawer) menuOverlay.onclick = () => drawer.classList.add('hidden');

      // Wire navbar search forms
      const handleSearch = (e, inputId) => {
        e.preventDefault();
        const q = document.getElementById(inputId)?.value.trim() || '';
        if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
          if (typeof window.onGlobalSearch === 'function') {
            window.onGlobalSearch(q);
            return;
          }
        }
        window.location.href = `/?search=${encodeURIComponent(q)}#catalog`;
      };
      document.getElementById('navbar-search-form')?.addEventListener('submit', (e) => handleSearch(e, 'navbar-search-input'));
      document.getElementById('mobile-search-form')?.addEventListener('submit', (e) => handleSearch(e, 'mobile-search-input'));
    }

    const footer = document.getElementById('site-footer');
    if (footer) {
      footer.innerHTML = `
        <footer class="mt-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <a href="/" class="flex items-center gap-2 mb-3">
                <img src="/images/favicon.svg" alt="AyuShop" class="w-8 h-8 rounded-lg" />
                <span class="text-lg font-extrabold bg-gradient-to-r from-brand-600 to-accent-500 bg-clip-text text-transparent">AyuShop</span>
              </a>
              <p class="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Your trusted online marketplace for Men, Women, Children, Winter &amp; Summer Wear, Groceries, Electronics, and Smart Home essentials.
              </p>
            </div>
            <div>
              <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Categories</h3>
              <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li><a href="/?category=men#catalog" class="hover:text-brand-600">Men's Fashion</a></li>
                <li><a href="/?category=women#catalog" class="hover:text-brand-600">Women's Collection</a></li>
                <li><a href="/?category=winter-wear#catalog" class="hover:text-brand-600">Winter &amp; Summer Wear</a></li>
                <li><a href="/?category=electronics#catalog" class="hover:text-brand-600">Electronics &amp; Groceries</a></li>
              </ul>
            </div>
            <div>
              <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Customer &amp; Tech</h3>
              <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li><a href="/blogs" class="hover:text-brand-600">Technical Engineering Blogs</a></li>
                <li><a href="/orders" class="hover:text-brand-600">Track &amp; Manage Orders</a></li>
                <li><a href="/auth" class="hover:text-brand-600">Customer Sign In</a></li>
                <li><a href="/admin" class="hover:text-brand-600">Admin Console</a></li>
              </ul>
            </div>
            <div>
              <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">SEO &amp; Trust</h3>
              <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li><a href="/sitemap.xml" class="hover:text-brand-600">XML Sitemap</a></li>
                <li><a href="/robots.txt" class="hover:text-brand-600">Robots.txt</a></li>
                <li>SHA-256 Protected Accounts</li>
                <li>Fast Render Cloud Deployment</li>
              </ul>
            </div>
          </div>
          <div class="border-t border-slate-200 dark:border-slate-800 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
            © 2026 AyuShop E-Commerce. Built with HTML, Tailwind CSS, JavaScript, Node.js &amp; SQLite.
          </div>
        </footer>
      `;
    }

    this.syncThemeIcons();
    this.initCart();
    this.fetchUser();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  AyuShop.renderShell();
});
