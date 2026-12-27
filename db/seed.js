const { get, run, hashPasswordSha256 } = require('./database');

async function seedDatabase() {
  // 1. Ensure default Admin exists: admin@gmail.com / Admin@321 (SHA-256)
  const adminEmail = 'admin@gmail.com';
  const existingAdmin = await get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existingAdmin) {
    await run(
      `INSERT INTO users (name, email, contact_no, address, password_hash, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        'AyuShop Admin',
        adminEmail,
        '9876543210',
        'AyuShop HQ, Tech Park Phase 2, Bengaluru, KA 560100',
        hashPasswordSha256('Admin@321'),
        'admin'
      ]
    );
  }

  // Ensure a sample customer user exists for quick testing
  const sampleEmail = 'aarav@example.com';
  const existingUser = await get('SELECT id FROM users WHERE email = ?', [sampleEmail]);
  if (!existingUser) {
    await run(
      `INSERT INTO users (name, email, contact_no, address, password_hash, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        'Aarav Sharma',
        sampleEmail,
        '9123456789',
        '42 MG Road, Indiranagar, Bengaluru 560038',
        hashPasswordSha256('User@123'),
        'user'
      ]
    );
  }

  // 2. Seed Categories if empty
  const catCount = await get('SELECT COUNT(*) as count FROM categories');
  if (catCount.count === 0) {
    const categories = [
      {
        name: 'Men',
        slug: 'men',
        description: 'Shirts, denim, sneakers, watches, and everyday menswear essentials.',
        icon: '👔',
        image_url: '/images/products/cat-men.svg'
      },
      {
        name: 'Women',
        slug: 'women',
        description: 'Dresses, ethnic wear, handbags, footwear, and modern fashion.',
        icon: '👗',
        image_url: '/images/products/cat-women.svg'
      },
      {
        name: 'Children',
        slug: 'children',
        description: 'Comfortable kids apparel, school backpacks, and playful outfits.',
        icon: '🧸',
        image_url: '/images/products/cat-children.svg'
      },
      {
        name: 'Winter Wear',
        slug: 'winter-wear',
        description: 'Thermal jackets, woollen sweaters, hoodies, and cozy mufflers.',
        icon: '🧥',
        image_url: '/images/products/cat-winter.svg'
      },
      {
        name: 'Summer Wear',
        slug: 'summer-wear',
        description: 'Breathable linen shirts, cotton tees, sunglasses, and breezy shorts.',
        icon: '🕶️',
        image_url: '/images/products/cat-summer.svg'
      },
      {
        name: 'Groceries',
        slug: 'groceries',
        description: 'Organic staples, cold-pressed oils, roasted coffee, and daily pantry.',
        icon: '🛒',
        image_url: '/images/products/cat-groceries.svg'
      },
      {
        name: 'Electronics',
        slug: 'electronics',
        description: 'Wireless earbuds, smartwatches, mechanical keyboards, and power tech.',
        icon: '⚡',
        image_url: '/images/products/cat-electronics.svg'
      },
      {
        name: 'Home & Kitchen',
        slug: 'home-kitchen',
        description: 'Smart appliances, ceramic cookware, ambient lamps, and home decor.',
        icon: '🏠',
        image_url: '/images/products/cat-home.svg'
      }
    ];

    for (const c of categories) {
      await run(
        `INSERT INTO categories (name, slug, description, icon, image_url, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [c.name, c.slug, c.description, c.icon, c.image_url]
      );
    }
  }

  // 3. Seed Products if empty
  const prodCount = await get('SELECT COUNT(*) as count FROM products');
  if (prodCount.count === 0) {
    const cats = await getCatMap();
    const products = [
      // Men
      {
        category_id: cats['men'],
        name: 'AyuClassic Oxford Slim Fit Shirt',
        slug: 'ayuclassic-oxford-slim-fit-shirt',
        description: '100% combed Egyptian cotton Oxford button-down shirt with wrinkle-resistant finish and tailored silhouette for work or weekend.',
        price: 1799,
        discount_percent: 20,
        stock: 48,
        image_url: '/images/products/men-shirt.svg',
        rating: 4.7,
        reviews_count: 214,
        is_featured: 1
      },
      {
        category_id: cats['men'],
        name: 'UrbanStride Stretch Selvedge Jeans',
        slug: 'urbanstride-stretch-selvedge-jeans',
        description: 'Mid-rise tapered denim crafted with 2% elastane for all-day comfort and durable contrast stitching.',
        price: 2499,
        discount_percent: 15,
        stock: 35,
        image_url: '/images/products/men-jeans.svg',
        rating: 4.5,
        reviews_count: 148,
        is_featured: 0
      },
      {
        category_id: cats['men'],
        name: 'ChronoEdge Minimalist Analog Watch',
        slug: 'chronoedge-minimalist-analog-watch',
        description: 'Brushed stainless steel 40mm case with sapphire-coated mineral glass, Japanese quartz movement, and genuine leather strap.',
        price: 3999,
        discount_percent: 25,
        stock: 22,
        image_url: '/images/products/men-watch.svg',
        rating: 4.8,
        reviews_count: 312,
        is_featured: 1
      },

      // Women
      {
        category_id: cats['women'],
        name: 'Aurelia Floral Wrap Midi Dress',
        slug: 'aurelia-floral-wrap-midi-dress',
        description: 'Flowy viscose crepe wrap dress with flared sleeves and adjustable waist tie, tailored for effortless daytime elegance.',
        price: 2299,
        discount_percent: 22,
        stock: 40,
        image_url: '/images/products/women-dress.svg',
        rating: 4.8,
        reviews_count: 289,
        is_featured: 1
      },
      {
        category_id: cats['women'],
        name: 'VogueCraft Vegan Leather Tote Bag',
        slug: 'voguecraft-vegan-leather-tote-bag',
        description: 'Spacious structured tote with padded 14-inch laptop sleeve, magnetic clasp, and gold-tone hardware.',
        price: 2899,
        discount_percent: 18,
        stock: 30,
        image_url: '/images/products/women-tote.svg',
        rating: 4.6,
        reviews_count: 175,
        is_featured: 1
      },
      {
        category_id: cats['women'],
        name: 'SilkWeave Festive Kurta & Dupatta Set',
        slug: 'silkweave-festive-kurta-dupatta-set',
        description: 'Hand-inspired zari border kurta paired with breathable chanderi dupatta and matching straight trousers.',
        price: 3499,
        discount_percent: 30,
        stock: 25,
        image_url: '/images/products/women-kurta.svg',
        rating: 4.9,
        reviews_count: 194,
        is_featured: 0
      },

      // Children
      {
        category_id: cats['children'],
        name: 'KidCloud Organic Cotton Hoodie Set',
        slug: 'kidcloud-organic-cotton-hoodie-set',
        description: 'Ultra-soft GOTS-certified organic cotton hoodie and jogger co-ord set, gentle on sensitive skin and built for active play.',
        price: 1299,
        discount_percent: 15,
        stock: 60,
        image_url: '/images/products/children-hoodie.svg',
        rating: 4.7,
        reviews_count: 128,
        is_featured: 1
      },
      {
        category_id: cats['children'],
        name: 'AstroJunior Water-Resistant School Backpack',
        slug: 'astrojunior-school-backpack',
        description: 'Lightweight ergonomic 18L kids backpack with padded shoulder straps, reflective strips, and insulated lunch pocket.',
        price: 1199,
        discount_percent: 10,
        stock: 52,
        image_url: '/images/products/children-bag.svg',
        rating: 4.6,
        reviews_count: 96,
        is_featured: 0
      },

      // Winter Wear
      {
        category_id: cats['winter-wear'],
        name: 'AlpinePeak Insulated Puffer Jacket',
        slug: 'alpinepeak-insulated-puffer-jacket',
        description: 'Windproof quilted puffer jacket engineered with high-loft recycled thermal fill, storm hood, and zippered fleece pockets.',
        price: 4499,
        discount_percent: 25,
        stock: 28,
        image_url: '/images/products/winter-jacket.svg',
        rating: 4.9,
        reviews_count: 263,
        is_featured: 1
      },
      {
        category_id: cats['winter-wear'],
        name: 'NordicKnit Merino Wool Pullover',
        slug: 'nordicknit-merino-wool-pullover',
        description: 'Fine-gauge Australian merino wool crewneck sweater providing lightweight warmth without bulk.',
        price: 2799,
        discount_percent: 20,
        stock: 34,
        image_url: '/images/products/winter-sweater.svg',
        rating: 4.7,
        reviews_count: 119,
        is_featured: 0
      },

      // Summer Wear
      {
        category_id: cats['summer-wear'],
        name: 'BreezeLinen Resort Camp Collar Shirt',
        slug: 'breezelinen-resort-camp-collar-shirt',
        description: 'Airy European flax-linen blend shirt engineered to keep you cool in humid weather with a relaxed vacation drape.',
        price: 1599,
        discount_percent: 12,
        stock: 45,
        image_url: '/images/products/summer-shirt.svg',
        rating: 4.6,
        reviews_count: 141,
        is_featured: 1
      },
      {
        category_id: cats['summer-wear'],
        name: 'SunShield Polarized Aviator Sunglasses',
        slug: 'sunshield-polarized-aviator-sunglasses',
        description: 'UV400 polarized TAC lenses with featherlight titanium-alloy frame and anti-glare coating.',
        price: 1499,
        discount_percent: 30,
        stock: 70,
        image_url: '/images/products/summer-shades.svg',
        rating: 4.5,
        reviews_count: 205,
        is_featured: 0
      },

      // Groceries
      {
        category_id: cats['groceries'],
        name: 'PureHarvest Organic Arabica Roast Coffee (500g)',
        slug: 'pureharvest-organic-arabica-coffee',
        description: 'Single-origin Chikmagalur medium-dark roast 100% Arabica beans with rich notes of dark chocolate and toasted hazelnut.',
        price: 649,
        discount_percent: 10,
        stock: 120,
        image_url: '/images/products/grocery-coffee.svg',
        rating: 4.9,
        reviews_count: 410,
        is_featured: 1
      },
      {
        category_id: cats['groceries'],
        name: 'Cold-Pressed Extra Virgin Olive Oil (1L)',
        slug: 'cold-pressed-extra-virgin-olive-oil',
        description: 'First cold-press Mediterranean olive oil rich in antioxidants, ideal for dressings, sautéing, and everyday healthy cooking.',
        price: 1149,
        discount_percent: 15,
        stock: 85,
        image_url: '/images/products/grocery-oil.svg',
        rating: 4.7,
        reviews_count: 182,
        is_featured: 0
      },
      {
        category_id: cats['groceries'],
        name: 'Himalayan Premium California Almonds (1kg)',
        slug: 'himalayan-california-almonds-1kg',
        description: 'Vacuum-sealed crunchy raw almonds packed with plant protein, vitamin E, and dietary fiber.',
        price: 899,
        discount_percent: 18,
        stock: 95,
        image_url: '/images/products/grocery-almonds.svg',
        rating: 4.8,
        reviews_count: 356,
        is_featured: 0
      },

      // Electronics
      {
        category_id: cats['electronics'],
        name: 'SonicPulse ANC Wireless Earbuds Pro',
        slug: 'sonicpulse-anc-wireless-earbuds-pro',
        description: '42dB hybrid Active Noise Cancellation, 11mm dynamic drivers, Bluetooth 5.4 multipoint, and 38-hour total battery with fast USB-C charge.',
        price: 3999,
        discount_percent: 30,
        stock: 64,
        image_url: '/images/products/elec-earbuds.svg',
        rating: 4.8,
        reviews_count: 520,
        is_featured: 1
      },
      {
        category_id: cats['electronics'],
        name: 'AyuWatch AMOLED Fitness Smartwatch',
        slug: 'ayuwatch-amoled-fitness-smartwatch',
        description: '1.43-inch 60Hz AMOLED always-on display, SpO2 & heart-rate tracking, 100+ sports modes, Bluetooth calling, and 10-day battery.',
        price: 4999,
        discount_percent: 20,
        stock: 42,
        image_url: '/images/products/elec-watch.svg',
        rating: 4.7,
        reviews_count: 389,
        is_featured: 1
      },
      {
        category_id: cats['electronics'],
        name: 'KeyForge Tactile 75% Mechanical Keyboard',
        slug: 'keyforge-tactile-mechanical-keyboard',
        description: 'Hot-swappable gasket-mount wireless mechanical keyboard with PBT keycaps, per-key RGB backlight, and Mac/Windows toggle.',
        price: 5499,
        discount_percent: 15,
        stock: 27,
        image_url: '/images/products/elec-keyboard.svg',
        rating: 4.9,
        reviews_count: 234,
        is_featured: 1
      },

      // Home & Kitchen
      {
        category_id: cats['home-kitchen'],
        name: 'AeroCrisp Digital Air Fryer 4.5L',
        slug: 'aerocrisp-digital-air-fryer',
        description: '1500W rapid 360-degree air circulation technology with 8 preset cooking modes, non-stick dishwasher-safe basket, and digital touch panel.',
        price: 5999,
        discount_percent: 25,
        stock: 30,
        image_url: '/images/products/home-airfryer.svg',
        rating: 4.8,
        reviews_count: 310,
        is_featured: 1
      },
      {
        category_id: cats['home-kitchen'],
        name: 'LumaDesk Minimalist LED Ambient Lamp',
        slug: 'lumadesk-minimalist-led-ambient-lamp',
        description: 'Stepless dimming warm-to-cool color temperature desk lamp with built-in 15W wireless Qi phone charging pad.',
        price: 1999,
        discount_percent: 20,
        stock: 44,
        image_url: '/images/products/home-lamp.svg',
        rating: 4.6,
        reviews_count: 162,
        is_featured: 0
      }
    ];

    for (const p of products) {
      await run(
        `INSERT INTO products
         (category_id, name, slug, description, price, discount_percent, stock, image_url, rating, reviews_count, is_featured, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          p.category_id,
          p.name,
          p.slug,
          p.description,
          p.price,
          p.discount_percent,
          p.stock,
          p.image_url,
          p.rating,
          p.reviews_count,
          p.is_featured
        ]
      );
    }
  }

  // 4. Seed Discounts / Promo Codes if empty
  const discCount = await get('SELECT COUNT(*) as count FROM discounts');
  if (discCount.count === 0) {
    const discounts = [
      {
        code: 'AYU10',
        title: 'Welcome 10% Off',
        description: 'Flat 10% extra discount on all orders above ₹999.',
        discount_type: 'percent',
        discount_value: 10,
        min_order_amount: 999,
        valid_until: '2027-12-31'
      },
      {
        code: 'MEGA250',
        title: 'Mega Cart Saver ₹250',
        description: 'Flat ₹250 instant off on orders above ₹2,499.',
        discount_type: 'flat',
        discount_value: 250,
        min_order_amount: 2499,
        valid_until: '2027-12-31'
      },
      {
        code: 'TECH15',
        title: 'Tech Fest 15% Off',
        description: 'Extra 15% savings on electronics & smart gear above ₹1,999.',
        discount_type: 'percent',
        discount_value: 15,
        min_order_amount: 1999,
        valid_until: '2027-12-31'
      }
    ];

    for (const d of discounts) {
      await run(
        `INSERT INTO discounts (code, title, description, discount_type, discount_value, min_order_amount, is_active, valid_until)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [d.code, d.title, d.description, d.discount_type, d.discount_value, d.min_order_amount, d.valid_until]
      );
    }
  }

  // 5. Seed Sample Orders if empty
  const orderCount = await get('SELECT COUNT(*) as count FROM orders');
  if (orderCount.count === 0) {
    const user = await get('SELECT * FROM users WHERE email = ?', [sampleEmail]);
    const earbuds = await get('SELECT * FROM products WHERE slug = ?', ['sonicpulse-anc-wireless-earbuds-pro']);
    const coffee = await get('SELECT * FROM products WHERE slug = ?', ['pureharvest-organic-arabica-coffee']);

    if (user && earbuds && coffee) {
      const unit1 = Number((earbuds.price * (1 - earbuds.discount_percent / 100)).toFixed(2));
      const unit2 = Number((coffee.price * (1 - coffee.discount_percent / 100)).toFixed(2));
      const subtotal = Number((unit1 + unit2 * 2).toFixed(2));
      const discountAmount = Number((subtotal * 0.1).toFixed(2));
      const total = Number((subtotal - discountAmount).toFixed(2));

      const res = await run(
        `INSERT INTO orders
         (order_number, user_id, customer_name, customer_email, contact_no, shipping_address, payment_method, subtotal, discount_code, discount_amount, total_amount, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'AYU-100241',
          user.id,
          user.name,
          user.email,
          user.contact_no,
          user.address,
          'UPI',
          subtotal,
          'AYU10',
          discountAmount,
          total,
          'Confirmed',
          'Deliver between 10 AM - 6 PM'
        ]
      );

      await run(
        `INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price, discount_percent, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [res.lastID, earbuds.id, earbuds.name, earbuds.image_url, 1, unit1, earbuds.discount_percent, unit1]
      );
      await run(
        `INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price, discount_percent, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [res.lastID, coffee.id, coffee.name, coffee.image_url, 2, unit2, coffee.discount_percent, Number((unit2 * 2).toFixed(2))]
      );
    }
  }

  // 6. Seed 3 Technical Blogs with images if empty
  const blogCount = await get('SELECT COUNT(*) as count FROM blogs');
  if (blogCount.count === 0) {
    const blogs = [
      {
        title: 'How Modern E-Commerce Recommendation Engines Work: From Collaborative Filtering to Vector Search',
        slug: 'ecommerce-recommendation-engines-vector-search',
        excerpt: 'A deep technical dive into how large-scale marketplaces like Amazon, Flipkart, and AyuShop match millions of products to user intent in under 20 milliseconds using hybrid embeddings and HNSW vector indexes.',
        cover_image: '/images/blogs/blog-ai-recommendations.jpg',
        author: 'AyuShop AI & Search Engineering',
        tags: 'Machine Learning, Vector Search, E-Commerce, System Design',
        meta_title: 'How E-Commerce Recommendation Engines Work | Vector Search & AI | AyuShop Tech Blog',
        meta_description: 'Learn how modern e-commerce platforms combine collaborative filtering, two-tower neural networks, and HNSW vector search to deliver real-time personalized product recommendations.',
        meta_keywords: 'ecommerce recommendation engine, vector search, collaborative filtering, hnsw, online shopping ai, ayushop engineering',
        read_time: '7 min read',
        published_at: '2026-12-10',
        content: `
          <p class="lead">Every time you open an online store and immediately spot the exact jacket, wireless earbuds, or specialty coffee you were thinking about, a multi-stage machine learning pipeline has just executed in under 20 milliseconds.</p>
          <h2>1. The Two-Stage Retrieval &amp; Ranking Funnel</h2>
          <p>Modern e-commerce recommendation engines cannot score 10 million SKUs with a heavy deep neural network on every page load. Instead, engineering teams split the architecture into two distinct phases:</p>
          <ul>
            <li><strong>Candidate Generation (Retrieval):</strong> Rapidly narrows millions of items down to ~500 relevant products using Approximate Nearest Neighbor (ANN) vector search and item-to-item co-occurrence graphs.</li>
            <li><strong>Precision Ranking:</strong> Scores those 500 candidates using gradient boosted trees or multi-task neural networks conditioned on price sensitivity, category affinity, stock availability, and real-time session clicks.</li>
          </ul>
          <h2>2. Collaborative Filtering vs. Dense Vector Embeddings</h2>
          <p>Traditional collaborative filtering relies on sparse user-item interaction matrices. While effective for popular items, it struggles with the <em>cold-start problem</em> when new seasonal winter wear or electronics arrive in the catalog.</p>
          <p>By encoding product titles, descriptions, category taxonomy, and visual attributes into 768-dimensional dense vectors, semantic similarity lets a store connect a newly listed "Merino Wool Pullover" to shoppers browsing thermal jackets—even before a single purchase occurs.</p>
          <pre><code>// Simplified Cosine Similarity for Product Embeddings
function cosineSimilarity(vecA, vecB) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i &lt; vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}</code></pre>
          <h2>3. Real-Time Session Signals &amp; Business Rules</h2>
          <p>Pure relevance is never enough. Production stores blend ML scores with real-time inventory constraints, active discount campaigns, and diversity re-ranking so your homepage showcases Men's fashion, Groceries, and Electronics without repeating the same brand ten times in a row.</p>
          <p>At <strong>AyuShop</strong>, keeping catalog metadata clean, structured, and fast-indexed enables instant search and high-converting discovery across every device.</p>
        `
      },
      {
        title: 'Building Zero-Latency Web Stores with Node.js, SQLite WAL Mode, and Tailwind CSS',
        slug: 'nodejs-sqlite-wal-tailwind-ecommerce-architecture',
        excerpt: 'Why embedded SQLite in Write-Ahead Logging (WAL) mode paired with a lean Node.js backend and utility-first Tailwind CSS beats over-engineered microservices for speed, SEO, and Core Web Vitals.',
        cover_image: '/images/blogs/blog-nodejs-sqlite.jpg',
        author: 'Ayush Patel, Lead Systems Architect',
        tags: 'Node.js, SQLite, Tailwind CSS, Web Performance, Render',
        meta_title: 'Zero-Latency E-Commerce with Node.js, SQLite WAL & Tailwind CSS | AyuShop Blog',
        meta_description: 'Discover how Node.js, SQLite WAL mode, and statically compiled Tailwind CSS achieve sub-10ms database reads, top Core Web Vitals, and effortless Render deployment.',
        meta_keywords: 'nodejs sqlite ecommerce, sqlite wal mode performance, tailwind css seo speed, render deploy nodejs sqlite, ayushop tech',
        read_time: '6 min read',
        published_at: '2026-12-14',
        content: `
          <p class="lead">Page speed directly impacts both conversion rates and search engine rankings. Every 100ms of latency costs e-commerce stores measurable revenue—and unnecessary network hops between web servers and remote databases are often the hidden culprit.</p>
          <h2>1. Eliminating Database Network Round-Trips</h2>
          <p>In a classic three-tier setup, rendering a category page executes multiple TCP round-trips to a separate database host. By running <strong>SQLite</strong> in-process alongside <strong>Node.js</strong>, read queries execute directly against OS page-cache memory in microseconds.</p>
          <p>Enabling <code>PRAGMA journal_mode = WAL;</code> (Write-Ahead Logging) allows concurrent readers to never block writers—meaning hundreds of shoppers can browse Men, Women, and Electronics catalogs simultaneously while admins update prices or shoppers place orders.</p>
          <pre><code>// Production SQLite pragmas for high-concurrency web stores
await db.run('PRAGMA journal_mode = WAL');
await db.run('PRAGMA synchronous = NORMAL');
await db.run('PRAGMA foreign_keys = ON');</code></pre>
          <h2>2. Why Compiled Tailwind CSS Boosts Google &amp; Bing SEO</h2>
          <p>Search engines evaluate <strong>Core Web Vitals</strong>—specifically Largest Contentful Paint (LCP) and Cumulative Layout Shift (CLS). Shipping a tiny, purged, gzip-compressed CSS bundle compiled with Tailwind CSS avoids render-blocking style recalculations and keeps mobile payloads lightweight on 4G connections.</p>
          <h2>3. Single-Service Cloud Deployment on Render</h2>
          <p>A monolithic Node.js + SQLite architecture compiles cleanly, starts in under a second, serves compressed HTML/API responses, and deploys seamlessly on platforms like Render with automated <code>sitemap.xml</code> and <code>robots.txt</code> generation out of the box.</p>
        `
      },
      {
        title: 'E-Commerce Security in 2026: SHA-256 Hashing, Signed Sessions, and Checkout Protection',
        slug: 'ecommerce-security-sha256-hashing-signed-sessions',
        excerpt: 'An engineering breakdown of how modern online storefronts safeguard user credentials with SHA-256 cryptographic digests, validate input boundaries, and enforce server-side price integrity during checkout.',
        cover_image: '/images/blogs/blog-security-sha256.jpg',
        author: 'AyuShop Security Engineering',
        tags: 'Cybersecurity, SHA-256, Cryptography, Node.js Auth, E-Commerce',
        meta_title: 'E-Commerce Security Guide: SHA-256 Hashing & Checkout Integrity | AyuShop Blog',
        meta_description: 'Explore essential e-commerce security practices including SHA-256 credential hashing, HMAC-signed HTTP-only cookies, strict input validation, and server-side checkout verification.',
        meta_keywords: 'sha256 password hashing, ecommerce security best practices, nodejs hmac session, checkout price tampering prevention, ayushop',
        read_time: '8 min read',
        published_at: '2026-12-18',
        content: `
          <p class="lead">Trust is the foundation of online commerce. Whether a shopper is buying daily groceries or flagship electronics, protecting credentials, personal contact details, and checkout totals requires defense-in-depth at every layer.</p>
          <h2>1. Cryptographic Hashing with SHA-256</h2>
          <p>Plaintext passwords should never touch disk. Using Node.js's native <code>crypto</code> module, passwords are transformed into irreversible 256-bit hexadecimal digests before being persisted to SQLite:</p>
          <pre><code>const crypto = require('crypto');

function hashPasswordSha256(password) {
  return crypto
    .createHash('sha256')
    .update(String(password))
    .digest('hex');
}</code></pre>
          <p>Combined with constant-time comparison and HTTPS transport encryption in production, credential storage stays auditable and deterministic.</p>
          <h2>2. Never Trust Client-Submitted Cart Prices</h2>
          <p>One of the oldest e-commerce vulnerabilities is price tampering—modifying a JSON payload in browser DevTools to send a ₹1 price for a ₹4,999 smartwatch. Secure backends ignore client-submitted prices completely:</p>
          <ul>
            <li>The client sends only <code>product_id</code> and <code>quantity</code>.</li>
            <li>The server queries authoritative unit prices, active product discounts, and promo coupon rules directly from SQLite inside a transaction.</li>
            <li>Stock levels are verified and decremented atomically before the order confirmation is generated.</li>
          </ul>
          <h2>3. Strict Input Validation &amp; Role-Based Admin Controls</h2>
          <p>From enforcing a strict 10-digit numeric boundary on customer contact numbers to verifying HMAC-signed <code>HttpOnly</code> session cookies before granting access to Admin category, inventory, discount, and order cancellation APIs, clean validation eliminates entire classes of injection and privilege escalation flaws.</p>
        `
      }
    ];

    for (const b of blogs) {
      await run(
        `INSERT INTO blogs (title, slug, excerpt, content, cover_image, author, tags, meta_title, meta_description, meta_keywords, read_time, published_at, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          b.title,
          b.slug,
          b.excerpt,
          b.content.trim(),
          b.cover_image,
          b.author,
          b.tags,
          b.meta_title,
          b.meta_description,
          b.meta_keywords,
          b.read_time,
          b.published_at
        ]
      );
    }
  }
}

async function getCatMap() {
  const { all } = require('./database');
  const rows = await all('SELECT id, slug FROM categories');
  const map = {};
  for (const r of rows) {
    map[r.slug] = r.id;
  }
  return map;
}

module.exports = { seedDatabase };
