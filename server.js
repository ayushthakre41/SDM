const express = require('express');
const path = require('path');
const fs = require('fs');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const { initSchema, run, get, all, hashPasswordSha256 } = require('./db/database');
const { seedDatabase } = require('./db/seed');
const {
  attachUser,
  requireAuth,
  requireAdmin,
  setSessionCookie,
  clearSessionCookie
} = require('./utils/auth');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Trust Render / reverse proxy for accurate protocol/host in sitemap & cookies
app.set('trust proxy', 1);

app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser);

// Lazy singleton DB initialization (supports both Node server and Vercel serverless cold starts)
let readyPromise = null;
function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await initSchema();
      await seedDatabase();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Helpers
function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSiteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  return `${req.protocol}://${req.get('host')}`;
}

function validateContactNo(contact) {
  const cleaned = String(contact || '').trim();
  return /^\d{1,10}$/.test(cleaned);
}

// Health check for Render
app.get('/health', async (req, res) => {
  try {
    await get('SELECT 1 AS ok');
    res.json({ status: 'ok', service: 'AyuShop', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// ========================
// SEO: robots.txt & sitemap.xml
// ========================
app.get('/robots.txt', (req, res) => {
  const siteUrl = getSiteUrl(req);
  res.type('text/plain');
  res.send(
    `User-agent: *\n` +
    `Allow: /\n` +
    `Disallow: /api/\n` +
    `Disallow: /admin\n` +
    `Disallow: /admin.html\n\n` +
    `User-agent: Googlebot\n` +
    `Allow: /\n\n` +
    `User-agent: Bingbot\n` +
    `Allow: /\n\n` +
    `Sitemap: ${siteUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const siteUrl = getSiteUrl(req);
    const categories = await all('SELECT slug, created_at FROM categories WHERE is_active = 1');
    const products = await all('SELECT slug, created_at FROM products WHERE is_active = 1');
    const blogs = await all('SELECT slug, published_at FROM blogs WHERE is_published = 1');

    const today = new Date().toISOString().split('T')[0];
    let urls = [
      { loc: `${siteUrl}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      { loc: `${siteUrl}/blogs`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${siteUrl}/auth`, lastmod: today, changefreq: 'monthly', priority: '0.5' }
    ];

    for (const c of categories) {
      urls.push({
        loc: `${siteUrl}/?category=${encodeURIComponent(c.slug)}`,
        lastmod: (c.created_at || today).split(' ')[0],
        changefreq: 'daily',
        priority: '0.85'
      });
    }

    for (const p of products) {
      urls.push({
        loc: `${siteUrl}/product/${encodeURIComponent(p.slug)}`,
        lastmod: (p.created_at || today).split(' ')[0],
        changefreq: 'weekly',
        priority: '0.8'
      });
    }

    for (const b of blogs) {
      urls.push({
        loc: `${siteUrl}/blog/${encodeURIComponent(b.slug)}`,
        lastmod: b.published_at || today,
        changefreq: 'monthly',
        priority: '0.85'
      });
    }

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map(
          (u) =>
            `  <url>\n` +
            `    <loc>${escapeHtml(u.loc)}</loc>\n` +
            `    <lastmod>${escapeHtml(u.lastmod)}</lastmod>\n` +
            `    <changefreq>${u.changefreq}</changefreq>\n` +
            `    <priority>${u.priority}</priority>\n` +
            `  </url>`
        )
        .join('\n') +
      `\n</urlset>`;

    res.type('application/xml').send(xml);
  } catch (err) {
    res.status(500).send('Error generating sitemap');
  }
});

// ========================
// AUTH ROUTES (SHA-256)
// ========================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, contact_no, address, password } = req.body;
    if (!name || !email || !contact_no || !address || !password) {
      return res.status(400).json({ error: 'All fields (Name, Email, Contact No., Address, Password) are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!validateContactNo(contact_no)) {
      return res.status(400).json({ error: 'Contact number must contain digits only and be at most 10 digits.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = await get('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPasswordSha256(password);
    const result = await run(
      `INSERT INTO users (name, email, contact_no, address, password_hash, role)
       VALUES (?, ?, ?, ?, ?, 'user')`,
      [String(name).trim(), cleanEmail, String(contact_no).trim(), String(address).trim(), passwordHash]
    );

    const user = await get(
      'SELECT id, name, email, contact_no, address, role, created_at FROM users WHERE id = ?',
      [result.lastID]
    );
    setSessionCookie(res, user);
    res.status(201).json({ message: 'Registration successful!', user });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const userRow = await get('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const incomingHash = hashPasswordSha256(password);
    if (incomingHash !== userRow.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const safeUser = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      contact_no: userRow.contact_no,
      address: userRow.address,
      role: userRow.role,
      created_at: userRow.created_at
    };
    setSessionCookie(res, safeUser);
    res.json({ message: 'Login successful!', user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

app.get('/api/auth/me', async (req, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  const user = await get(
    'SELECT id, name, email, contact_no, address, role, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  if (!user) {
    clearSessionCookie(res);
    return res.json({ user: null });
  }
  res.json({ user });
});

app.put('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const { name, contact_no, address } = req.body;
    if (!name || !contact_no || !address) {
      return res.status(400).json({ error: 'Name, contact number, and address are required.' });
    }
    if (!validateContactNo(contact_no)) {
      return res.status(400).json({ error: 'Contact number must be numeric and max 10 digits.' });
    }
    await run(
      'UPDATE users SET name = ?, contact_no = ?, address = ? WHERE id = ?',
      [String(name).trim(), String(contact_no).trim(), String(address).trim(), req.user.id]
    );
    const updated = await get(
      'SELECT id, name, email, contact_no, address, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    setSessionCookie(res, updated);
    res.json({ message: 'Profile updated successfully.', user: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// PUBLIC STOREFRONT ROUTES
// ========================
app.get('/api/categories', async (req, res) => {
  try {
    const includeAll = req.query.all === '1' && req.user?.role === 'admin';
    const sql = includeAll
      ? `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
         FROM categories c ORDER BY c.id ASC`
      : `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
         FROM categories c WHERE c.is_active = 1 ORDER BY c.id ASC`;
    const categories = await all(sql);
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, discountOnly, featured, sort, all: showAll } = req.query;
    const isAdminAll = showAll === '1' && req.user?.role === 'admin';

    const where = [];
    const params = [];

    if (!isAdminAll) {
      where.push('p.is_active = 1');
      where.push('c.is_active = 1');
    }

    if (category && category !== 'all') {
      where.push('(c.slug = ? OR c.id = ?)');
      params.push(category, Number(category) || -1);
    }

    if (search && String(search).trim()) {
      const q = `%${String(search).trim().toLowerCase()}%`;
      where.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)');
      params.push(q, q, q);
    }

    if (minPrice !== undefined && minPrice !== '') {
      where.push('(p.price * (1 - p.discount_percent / 100.0)) >= ?');
      params.push(Number(minPrice));
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      where.push('(p.price * (1 - p.discount_percent / 100.0)) <= ?');
      params.push(Number(maxPrice));
    }

    if (discountOnly === '1') {
      where.push('p.discount_percent > 0');
    }

    if (featured === '1') {
      where.push('p.is_featured = 1');
    }

    let orderBy = 'p.is_featured DESC, p.id DESC';
    switch (sort) {
      case 'price_asc':
        orderBy = '(p.price * (1 - p.discount_percent / 100.0)) ASC';
        break;
      case 'price_desc':
        orderBy = '(p.price * (1 - p.discount_percent / 100.0)) DESC';
        break;
      case 'rating':
        orderBy = 'p.rating DESC, p.reviews_count DESC';
        break;
      case 'discount':
        orderBy = 'p.discount_percent DESC';
        break;
      case 'newest':
        orderBy = 'p.id DESC';
        break;
      default:
        orderBy = 'p.is_featured DESC, p.rating DESC, p.id ASC';
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon,
              ROUND(p.price * (1 - p.discount_percent / 100.0), 2) AS final_price
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}
       ORDER BY ${orderBy}`,
      params
    );

    res.json({ products: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/:slugOrId', async (req, res) => {
  try {
    const key = req.params.slugOrId;
    const product = await get(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon,
              ROUND(p.price * (1 - p.discount_percent / 100.0), 2) AS final_price
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ? OR p.id = ?`,
      [key, Number(key) || -1]
    );
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const related = await all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              ROUND(p.price * (1 - p.discount_percent / 100.0), 2) AS final_price
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.category_id = ? AND p.id != ? AND p.is_active = 1
       LIMIT 4`,
      [product.category_id, product.id]
    );
    res.json({ product, related });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Active discounts for storefront banner & promo validation
app.get('/api/discounts/active', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const discounts = await all(
      `SELECT id, code, title, description, discount_type, discount_value, min_order_amount, valid_until
       FROM discounts
       WHERE is_active = 1 AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)
       ORDER BY id DESC`,
      [today]
    );
    res.json({ discounts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/discounts/validate', async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    if (!code) return res.status(400).json({ error: 'Promo code is required.' });
    const cleanCode = String(code).trim().toUpperCase();
    const today = new Date().toISOString().split('T')[0];
    const disc = await get(
      `SELECT * FROM discounts
       WHERE UPPER(code) = ? AND is_active = 1 AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)`,
      [cleanCode, today]
    );
    if (!disc) {
      return res.status(404).json({ error: 'Invalid or expired promo code.' });
    }
    const sub = Number(subtotal) || 0;
    if (sub < disc.min_order_amount) {
      return res.status(400).json({
        error: `Minimum order of ₹${disc.min_order_amount} required for code ${disc.code}.`
      });
    }
    let discountAmount = 0;
    if (disc.discount_type === 'percent') {
      discountAmount = Number(((sub * disc.discount_value) / 100).toFixed(2));
    } else {
      discountAmount = Math.min(sub, Number(disc.discount_value));
    }
    res.json({
      valid: true,
      discount: disc,
      discount_amount: discountAmount,
      final_total: Number(Math.max(0, sub - discountAmount).toFixed(2))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// BLOGS API
// ========================
app.get('/api/blogs', async (req, res) => {
  try {
    const blogs = await all(
      `SELECT id, title, slug, excerpt, cover_image, author, tags, read_time, published_at
       FROM blogs WHERE is_published = 1 ORDER BY published_at DESC, id DESC`
    );
    res.json({ blogs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/blogs/:slug', async (req, res) => {
  try {
    const blog = await get('SELECT * FROM blogs WHERE slug = ? AND is_published = 1', [req.params.slug]);
    if (!blog) return res.status(404).json({ error: 'Blog post not found.' });
    const related = await all(
      'SELECT id, title, slug, excerpt, cover_image, read_time, published_at FROM blogs WHERE slug != ? AND is_published = 1 LIMIT 2',
      [req.params.slug]
    );
    res.json({ blog, related });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// ORDERS API (USER & GUEST CHECKOUT)
// ========================
app.post('/api/orders', async (req, res) => {
  try {
    const {
      customer_name,
      customer_email,
      contact_no,
      shipping_address,
      payment_method = 'COD',
      items,
      discount_code,
      notes = ''
    } = req.body;

    if (!customer_name || !customer_email || !contact_no || !shipping_address) {
      return res.status(400).json({ error: 'Customer name, email, contact no., and shipping address are required.' });
    }
    if (!validateContactNo(contact_no)) {
      return res.status(400).json({ error: 'Contact number must be digits only and max 10 digits.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    let subtotal = 0;
    const resolvedItems = [];

    for (const item of items) {
      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const prod = await get('SELECT * FROM products WHERE id = ? AND is_active = 1', [item.product_id]);
      if (!prod) {
        return res.status(400).json({ error: `Product ID ${item.product_id} is no longer available.` });
      }
      if (prod.stock < qty) {
        return res.status(400).json({ error: `Only ${prod.stock} units left for "${prod.name}".` });
      }
      const unitPrice = Number((prod.price * (1 - prod.discount_percent / 100)).toFixed(2));
      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal += lineTotal;
      resolvedItems.push({
        product_id: prod.id,
        product_name: prod.name,
        product_image: prod.image_url,
        quantity: qty,
        unit_price: unitPrice,
        discount_percent: prod.discount_percent,
        line_total: lineTotal
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    let appliedCode = null;
    let discountAmount = 0;

    if (discount_code && String(discount_code).trim()) {
      const cleanCode = String(discount_code).trim().toUpperCase();
      const today = new Date().toISOString().split('T')[0];
      const disc = await get(
        `SELECT * FROM discounts
         WHERE UPPER(code) = ? AND is_active = 1 AND (valid_until IS NULL OR valid_until = '' OR valid_until >= ?)`,
        [cleanCode, today]
      );
      if (!disc) {
        return res.status(400).json({ error: `Promo code "${cleanCode}" is invalid or expired.` });
      }
      if (subtotal < disc.min_order_amount) {
        return res.status(400).json({
          error: `Promo code ${disc.code} requires a minimum subtotal of ₹${disc.min_order_amount}.`
        });
      }
      appliedCode = disc.code;
      discountAmount =
        disc.discount_type === 'percent'
          ? Number(((subtotal * disc.discount_value) / 100).toFixed(2))
          : Math.min(subtotal, Number(disc.discount_value));
    }

    const totalAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
    const orderNumber = `AYU-${Math.floor(100000 + Math.random() * 900000)}`;

    const orderRes = await run(
      `INSERT INTO orders
       (order_number, user_id, customer_name, customer_email, contact_no, shipping_address, payment_method, subtotal, discount_code, discount_amount, total_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        orderNumber,
        req.user ? req.user.id : null,
        String(customer_name).trim(),
        String(customer_email).trim().toLowerCase(),
        String(contact_no).trim(),
        String(shipping_address).trim(),
        String(payment_method).trim(),
        subtotal,
        appliedCode,
        discountAmount,
        totalAmount,
        String(notes || '').trim()
      ]
    );

    for (const ri of resolvedItems) {
      await run(
        `INSERT INTO order_items
         (order_id, product_id, product_name, product_image, quantity, unit_price, discount_percent, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderRes.lastID, ri.product_id, ri.product_name, ri.product_image, ri.quantity, ri.unit_price, ri.discount_percent, ri.line_total]
      );
      await run('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?', [ri.quantity, ri.product_id]);
    }

    const createdOrder = await get('SELECT * FROM orders WHERE id = ?', [orderRes.lastID]);
    createdOrder.items = resolvedItems;

    res.status(201).json({ message: 'Order placed successfully!', order: createdOrder });
  } catch (err) {
    res.status(500).json({ error: 'Failed to place order: ' + err.message });
  }
});

app.get('/api/orders/my', requireAuth, async (req, res) => {
  try {
    const orders = await all(
      `SELECT * FROM orders
       WHERE user_id = ? OR LOWER(customer_email) = LOWER(?)
       ORDER BY id DESC`,
      [req.user.id, req.user.email]
    );
    for (const order of orders) {
      order.items = await all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    }
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/orders/:id/cancel', requireAuth, async (req, res) => {
  try {
    const order = await get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const isOwner = order.user_id === req.user.id || order.customer_email.toLowerCase() === req.user.email.toLowerCase();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to cancel this order.' });
    }
    if (order.status === 'Cancelled') {
      return res.status(400).json({ error: 'Order is already cancelled.' });
    }
    if (order.status === 'Delivered' && req.user.role !== 'admin') {
      return res.status(400).json({ error: 'Delivered orders cannot be cancelled.' });
    }

    await run(`UPDATE orders SET status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [order.id]);
    const items = await all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    for (const it of items) {
      if (it.product_id) {
        await run('UPDATE products SET stock = stock + ? WHERE id = ?', [it.quantity, it.product_id]);
      }
    }
    const updated = await get('SELECT * FROM orders WHERE id = ?', [order.id]);
    updated.items = items;
    res.json({ message: 'Order cancelled and stock restored.', order: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// ADMIN ROUTES
// ========================
app.get('/api/admin/stats', requireAdmin, async (req, res) => {
  try {
    const rev = await get(`SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS active_orders FROM orders WHERE status != 'Cancelled'`);
    const totalOrders = await get('SELECT COUNT(*) AS count FROM orders');
    const pendingOrders = await get(`SELECT COUNT(*) AS count FROM orders WHERE status = 'Pending'`);
    const products = await get('SELECT COUNT(*) AS count FROM products');
    const categories = await get('SELECT COUNT(*) AS count FROM categories');
    const discounts = await get('SELECT COUNT(*) AS count FROM discounts WHERE is_active = 1');
    const users = await get(`SELECT COUNT(*) AS count FROM users WHERE role = 'user'`);
    res.json({
      stats: {
        revenue: Number(rev.revenue.toFixed(2)),
        totalOrders: totalOrders.count,
        pendingOrders: pendingOrders.count,
        productsCount: products.count,
        categoriesCount: categories.count,
        activeDiscounts: discounts.count,
        customersCount: users.count
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Categories
app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  try {
    const { name, description = '', icon = '🛍️', image_url = '/images/products/cat-electronics.svg', is_active = 1 } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Category name is required.' });
    }
    const cleanName = String(name).trim();
    const slug = slugify(cleanName);
    const existing = await get('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) OR slug = ?', [cleanName, slug]);
    if (existing) {
      return res.status(409).json({ error: 'Category already exists.' });
    }
    const result = await run(
      `INSERT INTO categories (name, slug, description, icon, image_url, is_active) VALUES (?, ?, ?, ?, ?, ?)`,
      [cleanName, slug, description, icon || '🛍️', image_url || '/images/products/cat-electronics.svg', is_active ? 1 : 0]
    );
    const category = await get('SELECT * FROM categories WHERE id = ?', [result.lastID]);
    res.status(201).json({ message: 'Category added.', category });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const cat = await get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (!cat) return res.status(404).json({ error: 'Category not found.' });

    const name = req.body.name ? String(req.body.name).trim() : cat.name;
    const slug = req.body.name ? slugify(name) : cat.slug;
    const description = req.body.description !== undefined ? req.body.description : cat.description;
    const icon = req.body.icon !== undefined ? req.body.icon : cat.icon;
    const image_url = req.body.image_url !== undefined ? req.body.image_url : cat.image_url;
    const is_active = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : cat.is_active;

    await run(
      `UPDATE categories SET name = ?, slug = ?, description = ?, icon = ?, image_url = ?, is_active = ? WHERE id = ?`,
      [name, slug, description, icon, image_url, is_active, cat.id]
    );
    const updated = await get('SELECT * FROM categories WHERE id = ?', [cat.id]);
    res.json({ message: 'Category updated.', category: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  try {
    const cat = await get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (!cat) return res.status(404).json({ error: 'Category not found.' });
    await run('DELETE FROM categories WHERE id = ?', [cat.id]);
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Products / Items
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const {
      category_id,
      name,
      description,
      price,
      discount_percent = 0,
      stock = 25,
      image_url = '/images/products/elec-earbuds.svg',
      rating = 4.6,
      is_featured = 0,
      is_active = 1
    } = req.body;

    if (!category_id || !name || !description || price === undefined) {
      return res.status(400).json({ error: 'Category, item name, description, and price are required.' });
    }
    const cleanPrice = Number(price);
    const cleanDiscount = Math.min(95, Math.max(0, Number(discount_percent) || 0));
    if (Number.isNaN(cleanPrice) || cleanPrice <= 0) {
      return res.status(400).json({ error: 'Price must be greater than 0.' });
    }

    let slug = slugify(name);
    const dup = await get('SELECT id FROM products WHERE slug = ?', [slug]);
    if (dup) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const result = await run(
      `INSERT INTO products
       (category_id, name, slug, description, price, discount_percent, stock, image_url, rating, reviews_count, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 18, ?, ?)`,
      [
        Number(category_id),
        String(name).trim(),
        slug,
        String(description).trim(),
        cleanPrice,
        cleanDiscount,
        Math.max(0, parseInt(stock, 10) || 0),
        String(image_url || '/images/products/elec-earbuds.svg').trim(),
        Math.min(5, Math.max(1, Number(rating) || 4.6)),
        is_featured ? 1 : 0,
        is_active ? 1 : 0
      ]
    );
    const product = await get('SELECT * FROM products WHERE id = ?', [result.lastID]);
    res.status(201).json({ message: 'Item added successfully.', product });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const prod = await get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!prod) return res.status(404).json({ error: 'Product not found.' });

    const category_id = req.body.category_id !== undefined ? Number(req.body.category_id) : prod.category_id;
    const name = req.body.name !== undefined ? String(req.body.name).trim() : prod.name;
    const description = req.body.description !== undefined ? String(req.body.description).trim() : prod.description;
    const price = req.body.price !== undefined ? Number(req.body.price) : prod.price;
    const discount_percent =
      req.body.discount_percent !== undefined
        ? Math.min(95, Math.max(0, Number(req.body.discount_percent)))
        : prod.discount_percent;
    const stock = req.body.stock !== undefined ? Math.max(0, parseInt(req.body.stock, 10)) : prod.stock;
    const image_url = req.body.image_url !== undefined ? String(req.body.image_url).trim() : prod.image_url;
    const is_featured = req.body.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : prod.is_featured;
    const is_active = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : prod.is_active;

    if (Number.isNaN(price) || price <= 0) {
      return res.status(400).json({ error: 'Price must be greater than 0.' });
    }

    await run(
      `UPDATE products
       SET category_id = ?, name = ?, description = ?, price = ?, discount_percent = ?, stock = ?, image_url = ?, is_featured = ?, is_active = ?
       WHERE id = ?`,
      [category_id, name, description, price, discount_percent, stock, image_url, is_featured, is_active, prod.id]
    );

    const updated = await get('SELECT * FROM products WHERE id = ?', [prod.id]);
    res.json({ message: 'Item updated successfully.', product: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const prod = await get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!prod) return res.status(404).json({ error: 'Product not found.' });
    await run('DELETE FROM products WHERE id = ?', [prod.id]);
    res.json({ message: 'Item deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Discounts (Promo codes + optional category-wide item discount)
app.get('/api/admin/discounts', requireAdmin, async (req, res) => {
  try {
    const discounts = await all(
      `SELECT d.*, c.name AS category_name
       FROM discounts d
       LEFT JOIN categories c ON d.category_id = c.id
       ORDER BY d.id DESC`
    );
    res.json({ discounts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/discounts', requireAdmin, async (req, res) => {
  try {
    const {
      code,
      title,
      description = '',
      discount_type = 'percent',
      discount_value,
      min_order_amount = 0,
      category_id = null,
      is_active = 1,
      valid_until = null,
      apply_to_category_items = false
    } = req.body;

    if (!code || !title || discount_value === undefined) {
      return res.status(400).json({ error: 'Code, title, and discount value are required.' });
    }
    const cleanCode = String(code).trim().toUpperCase();
    const val = Number(discount_value);
    if (Number.isNaN(val) || val <= 0) {
      return res.status(400).json({ error: 'Discount value must be greater than 0.' });
    }

    const existing = await get('SELECT id FROM discounts WHERE UPPER(code) = ?', [cleanCode]);
    if (existing) {
      return res.status(409).json({ error: 'Discount code already exists.' });
    }

    const result = await run(
      `INSERT INTO discounts (code, title, description, discount_type, discount_value, min_order_amount, category_id, is_active, valid_until)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanCode,
        String(title).trim(),
        String(description).trim(),
        discount_type === 'flat' ? 'flat' : 'percent',
        val,
        Number(min_order_amount) || 0,
        category_id ? Number(category_id) : null,
        is_active ? 1 : 0,
        valid_until || null
      ]
    );

    if (apply_to_category_items && category_id && discount_type === 'percent') {
      await run('UPDATE products SET discount_percent = ? WHERE category_id = ?', [Math.min(90, val), Number(category_id)]);
    }

    const discount = await get('SELECT * FROM discounts WHERE id = ?', [result.lastID]);
    res.status(201).json({ message: 'Discount created successfully.', discount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/discounts/:id', requireAdmin, async (req, res) => {
  try {
    const disc = await get('SELECT * FROM discounts WHERE id = ?', [req.params.id]);
    if (!disc) return res.status(404).json({ error: 'Discount not found.' });

    const code = req.body.code ? String(req.body.code).trim().toUpperCase() : disc.code;
    const title = req.body.title !== undefined ? String(req.body.title).trim() : disc.title;
    const description = req.body.description !== undefined ? String(req.body.description).trim() : disc.description;
    const discount_type = req.body.discount_type || disc.discount_type;
    const discount_value = req.body.discount_value !== undefined ? Number(req.body.discount_value) : disc.discount_value;
    const min_order_amount = req.body.min_order_amount !== undefined ? Number(req.body.min_order_amount) : disc.min_order_amount;
    const category_id = req.body.category_id !== undefined ? (req.body.category_id ? Number(req.body.category_id) : null) : disc.category_id;
    const is_active = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : disc.is_active;
    const valid_until = req.body.valid_until !== undefined ? (req.body.valid_until || null) : disc.valid_until;

    await run(
      `UPDATE discounts
       SET code = ?, title = ?, description = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, category_id = ?, is_active = ?, valid_until = ?
       WHERE id = ?`,
      [code, title, description, discount_type, discount_value, min_order_amount, category_id, is_active, valid_until, disc.id]
    );

    if (req.body.apply_to_category_items && category_id && discount_type === 'percent') {
      await run('UPDATE products SET discount_percent = ? WHERE category_id = ?', [Math.min(90, discount_value), category_id]);
    }

    const updated = await get('SELECT * FROM discounts WHERE id = ?', [disc.id]);
    res.json({ message: 'Discount updated.', discount: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/discounts/:id', requireAdmin, async (req, res) => {
  try {
    await run('DELETE FROM discounts WHERE id = ?', [req.params.id]);
    res.json({ message: 'Discount deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Orders (View, Add, Update, Cancel)
app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const where = [];
    const params = [];

    if (status && status !== 'all') {
      where.push('status = ?');
      params.push(status);
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim().toLowerCase()}%`;
      where.push('(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ?)');
      params.push(q, q, q);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orders = await all(`SELECT * FROM orders ${whereClause} ORDER BY id DESC`, params);
    for (const o of orders) {
      o.items = await all('SELECT * FROM order_items WHERE order_id = ?', [o.id]);
    }
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    const {
      customer_name,
      customer_email,
      contact_no,
      shipping_address,
      payment_method = 'COD',
      status = 'Confirmed',
      product_id,
      quantity = 1,
      discount_code = '',
      notes = 'Created by Admin'
    } = req.body;

    if (!customer_name || !customer_email || !contact_no || !shipping_address || !product_id) {
      return res.status(400).json({ error: 'Customer details and product selection are required.' });
    }
    if (!validateContactNo(contact_no)) {
      return res.status(400).json({ error: 'Contact number must be digits only and max 10 digits.' });
    }

    const prod = await get('SELECT * FROM products WHERE id = ?', [Number(product_id)]);
    if (!prod) return res.status(404).json({ error: 'Selected product not found.' });

    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const unitPrice = Number((prod.price * (1 - prod.discount_percent / 100)).toFixed(2));
    const subtotal = Number((unitPrice * qty).toFixed(2));

    let discountAmount = 0;
    let appliedCode = null;
    if (discount_code && String(discount_code).trim()) {
      const disc = await get('SELECT * FROM discounts WHERE UPPER(code) = ? AND is_active = 1', [String(discount_code).trim().toUpperCase()]);
      if (disc) {
        appliedCode = disc.code;
        discountAmount =
          disc.discount_type === 'percent'
            ? Number(((subtotal * disc.discount_value) / 100).toFixed(2))
            : Math.min(subtotal, Number(disc.discount_value));
      }
    }

    const totalAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
    const orderNumber = `AYU-${Math.floor(100000 + Math.random() * 900000)}`;

    const matchedUser = await get('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [customer_email]);
    const validStatuses = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    const safeStatus = validStatuses.includes(status) ? status : 'Confirmed';

    const orderRes = await run(
      `INSERT INTO orders
       (order_number, user_id, customer_name, customer_email, contact_no, shipping_address, payment_method, subtotal, discount_code, discount_amount, total_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        matchedUser ? matchedUser.id : null,
        String(customer_name).trim(),
        String(customer_email).trim().toLowerCase(),
        String(contact_no).trim(),
        String(shipping_address).trim(),
        payment_method,
        subtotal,
        appliedCode,
        discountAmount,
        totalAmount,
        safeStatus,
        notes
      ]
    );

    await run(
      `INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price, discount_percent, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderRes.lastID, prod.id, prod.name, prod.image_url, qty, unitPrice, prod.discount_percent, subtotal]
    );

    if (safeStatus !== 'Cancelled') {
      await run('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?', [qty, prod.id]);
    }

    const created = await get('SELECT * FROM orders WHERE id = ?', [orderRes.lastID]);
    created.items = await all('SELECT * FROM order_items WHERE order_id = ?', [orderRes.lastID]);
    res.status(201).json({ message: 'Admin order created.', order: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  try {
    const order = await get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const validStatuses = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    const newStatus = req.body.status && validStatuses.includes(req.body.status) ? req.body.status : order.status;
    const customer_name = req.body.customer_name !== undefined ? String(req.body.customer_name).trim() : order.customer_name;
    const contact_no = req.body.contact_no !== undefined ? String(req.body.contact_no).trim() : order.contact_no;
    const shipping_address = req.body.shipping_address !== undefined ? String(req.body.shipping_address).trim() : order.shipping_address;
    const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : order.notes;

    if (!validateContactNo(contact_no)) {
      return res.status(400).json({ error: 'Contact number must be digits only and max 10 digits.' });
    }

    // Restore stock if moving into Cancelled
    if (order.status !== 'Cancelled' && newStatus === 'Cancelled') {
      const items = await all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
      for (const it of items) {
        if (it.product_id) {
          await run('UPDATE products SET stock = stock + ? WHERE id = ?', [it.quantity, it.product_id]);
        }
      }
    }

    await run(
      `UPDATE orders SET status = ?, customer_name = ?, contact_no = ?, shipping_address = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [newStatus, customer_name, contact_no, shipping_address, notes, order.id]
    );

    const updated = await get('SELECT * FROM orders WHERE id = ?', [order.id]);
    updated.items = await all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    res.json({ message: 'Order updated.', order: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/orders/:id/cancel', requireAdmin, async (req, res) => {
  try {
    const order = await get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.status === 'Cancelled') {
      return res.status(400).json({ error: 'Order is already cancelled.' });
    }

    await run(`UPDATE orders SET status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [order.id]);
    const items = await all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    for (const it of items) {
      if (it.product_id) {
        await run('UPDATE products SET stock = stock + ? WHERE id = ?', [it.quantity, it.product_id]);
      }
    }
    const updated = await get('SELECT * FROM orders WHERE id = ?', [order.id]);
    updated.items = items;
    res.json({ message: 'Order cancelled by Admin.', order: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const users = await all(
      'SELECT id, name, email, contact_no, address, role, created_at FROM users ORDER BY id DESC'
    );
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// SERVER-SIDE SEO HTML ROUTES & STATIC SERVING
// ========================
app.get('/blog/:slug', async (req, res, next) => {
  try {
    const blog = await get('SELECT * FROM blogs WHERE slug = ? AND is_published = 1', [req.params.slug]);
    const filePath = path.join(PUBLIC_DIR, 'blog.html');
    if (!fs.existsSync(filePath)) return next();

    let html = fs.readFileSync(filePath, 'utf8');
    if (blog) {
      const siteUrl = getSiteUrl(req);
      const canonical = `${siteUrl}/blog/${blog.slug}`;
      const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: blog.title,
        description: blog.meta_description,
        image: `${siteUrl}${blog.cover_image}`,
        author: { '@type': 'Organization', name: blog.author },
        publisher: { '@type': 'Organization', name: 'AyuShop' },
        datePublished: blog.published_at,
        mainEntityOfPage: canonical
      });
      html = html
        .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(blog.meta_title)}</title>`)
        .replace(/__META_DESCRIPTION__/g, escapeHtml(blog.meta_description))
        .replace(/__META_KEYWORDS__/g, escapeHtml(blog.meta_keywords))
        .replace(/__OG_TITLE__/g, escapeHtml(blog.meta_title))
        .replace(/__OG_DESCRIPTION__/g, escapeHtml(blog.meta_description))
        .replace(/__OG_IMAGE__/g, escapeHtml(`${siteUrl}${blog.cover_image}`))
        .replace(/__CANONICAL_URL__/g, escapeHtml(canonical))
        .replace('<!-- __JSON_LD__ -->', `<script type="application/ld+json">${jsonLd}</script>`);
    }
    res.type('html').send(html);
  } catch {
    next();
  }
});

app.get('/product/:slug', async (req, res, next) => {
  try {
    const product = await get(
      `SELECT p.*, c.name AS category_name
       FROM products p JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ?`,
      [req.params.slug]
    );
    const filePath = path.join(PUBLIC_DIR, 'product.html');
    if (!fs.existsSync(filePath)) return next();

    let html = fs.readFileSync(filePath, 'utf8');
    if (product) {
      const siteUrl = getSiteUrl(req);
      const canonical = `${siteUrl}/product/${product.slug}`;
      const finalPrice = Number((product.price * (1 - product.discount_percent / 100)).toFixed(2));
      const metaTitle = `${product.name} | Buy Online in ${product.category_name} | AyuShop`;
      const metaDesc = `${product.description} Shop ${product.name} at ₹${finalPrice} (${product.discount_percent}% OFF) on AyuShop.`;
      const metaKeys = `${product.name}, ${product.category_name}, buy ${product.name} online, AyuShop deals, ecommerce India`;
      const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        image: `${siteUrl}${product.image_url}`,
        description: product.description,
        category: product.category_name,
        brand: { '@type': 'Brand', name: 'AyuShop' },
        offers: {
          '@type': 'Offer',
          url: canonical,
          priceCurrency: 'INR',
          price: finalPrice,
          availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: product.rating,
          reviewCount: product.reviews_count
        }
      });
      html = html
        .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(metaTitle)}</title>`)
        .replace(/__META_DESCRIPTION__/g, escapeHtml(metaDesc))
        .replace(/__META_KEYWORDS__/g, escapeHtml(metaKeys))
        .replace(/__CANONICAL_URL__/g, escapeHtml(canonical))
        .replace('<!-- __JSON_LD__ -->', `<script type="application/ld+json">${jsonLd}</script>`);
    }
    res.type('html').send(html);
  } catch {
    next();
  }
});

// Clean page routes
const cleanRoutes = {
  '/blogs': 'blogs.html',
  '/admin': 'admin.html',
  '/orders': 'orders.html',
  '/auth': 'auth.html',
  '/checkout': 'checkout.html'
};

for (const [route, file] of Object.entries(cleanRoutes)) {
  app.get(route, (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, file));
  });
}

app.use(express.static(PUBLIC_DIR));

// Fallback 404
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  res.status(404).sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

if (require.main === module) {
  ensureReady()
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`AyuShop server running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Fatal startup error:', err);
      process.exit(1);
    });
}

module.exports = app;
