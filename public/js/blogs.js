async function initBlogsHub() {
  const grid = document.getElementById('blogs-list-grid');
  if (!grid) return;

  const res = await fetch('/api/blogs');
  const data = await res.json();
  const blogs = data.blogs || [];

  grid.innerHTML = blogs
    .map(
      (b) => `
      <article class="flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-xl transition">
        <a href="/blog/${AyuShop.esc(b.slug)}" class="block aspect-video bg-slate-800 overflow-hidden">
          <img src="${AyuShop.esc(b.cover_image)}" alt="${AyuShop.esc(b.title)}" class="w-full h-full object-cover hover:scale-105 transition duration-300" />
        </a>
        <div class="p-6 flex-1 flex flex-col justify-between">
          <div>
            <div class="flex flex-wrap gap-1.5 mb-3">
              ${b.tags
                .split(',')
                .slice(0, 3)
                .map((t) => `<span class="px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 text-[11px] font-bold">${AyuShop.esc(t.trim())}</span>`)
                .join('')}
            </div>
            <a href="/blog/${AyuShop.esc(b.slug)}" class="block text-xl font-extrabold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 leading-snug">
              ${AyuShop.esc(b.title)}
            </a>
            <p class="text-sm text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed">${AyuShop.esc(b.excerpt)}</p>
          </div>
          <div class="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>${AyuShop.esc(b.author)} • ${AyuShop.esc(b.read_time)}</span>
            <a href="/blog/${AyuShop.esc(b.slug)}" class="font-bold text-brand-600 dark:text-brand-400 hover:underline">Read →</a>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

async function initBlogArticle() {
  const container = document.getElementById('blog-article-container');
  if (!container) return;

  const parts = window.location.pathname.split('/').filter(Boolean);
  const slug = parts[1] || new URLSearchParams(window.location.search).get('slug');
  if (!slug) {
    window.location.href = '/blogs';
    return;
  }

  const res = await fetch(`/api/blogs/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    container.innerHTML = `<div class="p-10 text-center"><h2 class="text-xl font-bold">Article not found</h2><a href="/blogs" class="inline-block mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold">All Blogs</a></div>`;
    return;
  }

  const { blog, related } = await res.json();
  document.getElementById('blog-crumb-title').textContent = blog.title;

  container.innerHTML = `
    <div class="aspect-video w-full bg-slate-900 overflow-hidden">
      <img src="${AyuShop.esc(blog.cover_image)}" alt="${AyuShop.esc(blog.title)}" class="w-full h-full object-cover" />
    </div>
    <div class="p-6 sm:p-10">
      <div class="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
        <span class="text-brand-600 dark:text-brand-400">${AyuShop.esc(blog.author)}</span>
        <span>•</span>
        <span>${AyuShop.esc(blog.published_at)}</span>
        <span>•</span>
        <span>${AyuShop.esc(blog.read_time)}</span>
      </div>
      <h1 class="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">${AyuShop.esc(blog.title)}</h1>
      <div class="flex flex-wrap gap-2 mt-4">
        ${blog.tags
          .split(',')
          .map((t) => `<span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">${AyuShop.esc(t.trim())}</span>`)
          .join('')}
      </div>

      <div class="mt-8 space-y-5 text-slate-700 dark:text-slate-300 leading-relaxed [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-extrabold [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:pt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_pre]:p-4 [&_pre]:rounded-2xl [&_pre]:bg-slate-950 [&_pre]:text-indigo-200 [&_pre]:overflow-x-auto [&_pre]:text-xs [&_pre]:sm:text-sm [&_code]:font-mono">
        ${blog.content}
      </div>

      <div class="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <a href="/blogs" class="text-sm font-bold text-brand-600 dark:text-brand-400 hover:underline">← Back to All Blogs</a>
        <a href="/#catalog" class="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold transition">Shop Featured Deals →</a>
      </div>
    </div>
  `;

  const relGrid = document.getElementById('related-blogs-grid');
  if (relGrid) {
    relGrid.innerHTML = (related || [])
      .map(
        (r) => `
        <a href="/blog/${AyuShop.esc(r.slug)}" class="flex gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500 transition">
          <img src="${AyuShop.esc(r.cover_image)}" alt="${AyuShop.esc(r.title)}" class="w-24 h-20 rounded-xl object-cover shrink-0" />
          <div>
            <div class="text-xs text-brand-600 dark:text-brand-400 font-semibold">${AyuShop.esc(r.read_time)}</div>
            <div class="font-bold text-sm line-clamp-2 mt-0.5">${AyuShop.esc(r.title)}</div>
          </div>
        </a>
      `
      )
      .join('');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initBlogsHub();
  initBlogArticle();
});
