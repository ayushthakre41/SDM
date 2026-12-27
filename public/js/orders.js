const STATUS_BADGES = {
  Pending: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  Confirmed: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  Shipped: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  Delivered: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  Cancelled: 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
};

async function loadMyOrders() {
  const list = document.getElementById('my-orders-list');
  const res = await fetch('/api/orders/my');
  const data = await res.json();
  const orders = data.orders || [];

  if (orders.length === 0) {
    list.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center">
        <div class="text-4xl mb-2">📦</div>
        <h3 class="font-bold text-lg">No orders placed yet</h3>
        <p class="text-sm text-slate-500 mt-1">Once you place an order, it will appear here.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = orders
    .map((o) => {
      const canCancel = o.status === 'Pending' || o.status === 'Confirmed';
      return `
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div class="font-extrabold text-base">${AyuShop.esc(o.order_number)}</div>
              <div class="text-xs text-slate-500">${AyuShop.esc(o.created_at)} • Payment: ${AyuShop.esc(o.payment_method)}</div>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-full text-xs font-bold ${STATUS_BADGES[o.status] || ''}">${AyuShop.esc(o.status)}</span>
              ${canCancel ? `<button onclick="cancelMyOrder(${o.id})" class="px-3 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-100 transition">Cancel Order</button>` : ''}
            </div>
          </div>

          <div class="py-3 space-y-2.5">
            ${(o.items || [])
              .map(
                (it) => `
              <div class="flex items-center justify-between gap-3 text-sm">
                <div class="flex items-center gap-3">
                  <img src="${AyuShop.esc(it.product_image || '/images/products/cat-electronics.svg')}" class="w-11 h-11 rounded-lg object-cover bg-slate-100 dark:bg-slate-800" />
                  <div>
                    <div class="font-semibold">${AyuShop.esc(it.product_name)}</div>
                    <div class="text-xs text-slate-500">Qty: ${it.quantity} × ${AyuShop.formatINR(it.unit_price)}</div>
                  </div>
                </div>
                <div class="font-bold">${AyuShop.formatINR(it.line_total)}</div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Ship to: ${AyuShop.esc(o.shipping_address)} (${AyuShop.esc(o.contact_no)})</span>
            <span class="text-sm font-extrabold text-slate-900 dark:text-white">
              Total: ${AyuShop.formatINR(o.total_amount)}
              ${o.discount_code ? `<span class="text-xs font-medium text-emerald-600 ml-1">(${AyuShop.esc(o.discount_code)})</span>` : ''}
            </span>
          </div>
        </div>
      `;
    })
    .join('');
}

async function cancelMyOrder(orderId) {
  if (!confirm('Are you sure you want to cancel this order?')) return;
  const res = await fetch(`/api/orders/${orderId}/cancel`, { method: 'PATCH' });
  const data = await res.json();
  if (!res.ok) {
    AyuShop.toast(data.error || 'Could not cancel order', 'error');
    return;
  }
  AyuShop.toast('Order cancelled and stock restored.', 'success');
  loadMyOrders();
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await AyuShop.fetchUser();
  if (!user) {
    document.getElementById('orders-guest').classList.remove('hidden');
    return;
  }
  document.getElementById('orders-dashboard').classList.remove('hidden');
  document.getElementById('prof-name').value = user.name || '';
  document.getElementById('prof-email').value = user.email || '';
  document.getElementById('prof-contact').value = user.contact_no || '';
  document.getElementById('prof-address').value = user.address || '';

  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('prof-name').value.trim(),
        contact_no: document.getElementById('prof-contact').value.trim(),
        address: document.getElementById('prof-address').value.trim()
      })
    });
    const data = await res.json();
    if (!res.ok) {
      AyuShop.toast(data.error || 'Update failed', 'error');
      return;
    }
    AyuShop.toast('Profile updated!', 'success');
    AyuShop.fetchUser();
  });

  loadMyOrders();
});
