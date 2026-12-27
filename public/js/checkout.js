let appliedPromo = null;

function renderCheckoutSummary() {
  const main = document.getElementById('checkout-main');
  const empty = document.getElementById('checkout-empty');
  const itemsList = document.getElementById('co-items-list');
  const totalsBox = document.getElementById('co-totals');

  if (AyuShop.cart.length === 0) {
    main.classList.add('hidden');
    empty.classList.remove('hidden');
    return;
  }
  main.classList.remove('hidden');
  empty.classList.add('hidden');

  itemsList.innerHTML = AyuShop.cart
    .map(
      (item) => `
      <div class="flex items-center gap-3">
        <img src="${AyuShop.esc(item.image_url)}" alt="${AyuShop.esc(item.name)}" class="w-14 h-14 rounded-xl object-cover bg-slate-100 dark:bg-slate-800" />
        <div class="flex-1 min-w-0">
          <div class="text-sm font-semibold line-clamp-1">${AyuShop.esc(item.name)}</div>
          <div class="text-xs text-slate-500">Qty: ${item.quantity} × ${AyuShop.formatINR(item.final_price)}</div>
        </div>
        <div class="text-sm font-bold">${AyuShop.formatINR(item.final_price * item.quantity)}</div>
      </div>
    `
    )
    .join('');

  const { subtotal, savings } = AyuShop.getCartTotals();
  const promoDiscount = appliedPromo ? appliedPromo.discount_amount : 0;
  const finalTotal = Math.max(0, Number((subtotal - promoDiscount).toFixed(2)));

  totalsBox.innerHTML = `
    <div class="flex justify-between text-slate-600 dark:text-slate-400">
      <span>Subtotal</span>
      <span>${AyuShop.formatINR(subtotal)}</span>
    </div>
    ${savings > 0 ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Catalog Discount</span><span>−${AyuShop.formatINR(savings)}</span></div>` : ''}
    ${appliedPromo ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold"><span>Promo (${AyuShop.esc(appliedPromo.code)})</span><span>−${AyuShop.formatINR(promoDiscount)}</span></div>` : ''}
    <div class="flex justify-between text-slate-600 dark:text-slate-400">
      <span>Shipping</span>
      <span class="text-emerald-600 dark:text-emerald-400 font-semibold">FREE</span>
    </div>
    <div class="flex justify-between text-lg font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
      <span>Total Payable</span>
      <span>${AyuShop.formatINR(finalTotal)}</span>
    </div>
  `;
}

async function applyPromoCode() {
  const code = document.getElementById('co-promo').value.trim().toUpperCase();
  const statusEl = document.getElementById('promo-status');
  if (!code) {
    appliedPromo = null;
    statusEl.textContent = '';
    renderCheckoutSummary();
    return;
  }

  const { subtotal } = AyuShop.getCartTotals();
  const res = await fetch('/api/discounts/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, subtotal })
  });
  const data = await res.json();
  if (!res.ok) {
    appliedPromo = null;
    statusEl.className = 'text-xs mt-1.5 text-rose-500 font-medium';
    statusEl.textContent = data.error || 'Invalid promo code';
  } else {
    appliedPromo = { code: data.discount.code, discount_amount: data.discount_amount };
    statusEl.className = 'text-xs mt-1.5 text-emerald-600 dark:text-emerald-400 font-semibold';
    statusEl.textContent = `Applied ${data.discount.code}! You save ${AyuShop.formatINR(data.discount_amount)}.`;
  }
  renderCheckoutSummary();
}

document.addEventListener('DOMContentLoaded', async () => {
  renderCheckoutSummary();
  const user = await AyuShop.fetchUser();
  if (user) {
    document.getElementById('co-name').value = user.name || '';
    document.getElementById('co-email').value = user.email || '';
    document.getElementById('co-contact').value = user.contact_no || '';
    document.getElementById('co-address').value = user.address || '';
  }

  document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('checkout-error');
    errBox.classList.add('hidden');

    const contact_no = document.getElementById('co-contact').value.trim();
    if (!/^\d{1,10}$/.test(contact_no)) {
      errBox.textContent = 'Contact number must contain digits only and max 10 digits.';
      errBox.classList.remove('hidden');
      return;
    }

    const payment_method = document.querySelector('input[name="payment_method"]:checked')?.value || 'COD';
    const payload = {
      customer_name: document.getElementById('co-name').value.trim(),
      customer_email: document.getElementById('co-email').value.trim(),
      contact_no,
      shipping_address: document.getElementById('co-address').value.trim(),
      payment_method,
      notes: document.getElementById('co-notes').value.trim(),
      discount_code: appliedPromo ? appliedPromo.code : '',
      items: AyuShop.cart.map((c) => ({ product_id: c.id, quantity: c.quantity }))
    };

    const btn = document.getElementById('place-order-btn');
    btn.disabled = true;
    btn.textContent = 'Placing Order...';

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    btn.disabled = false;
    btn.textContent = 'Place Order Securely →';

    if (!res.ok) {
      errBox.textContent = data.error || 'Could not place order.';
      errBox.classList.remove('hidden');
      return;
    }

    AyuShop.clearCart();
    document.getElementById('checkout-main').classList.add('hidden');
    document.getElementById('checkout-success').classList.remove('hidden');
    document.getElementById('confirmed-order-details').innerHTML = `
      <div><strong>Order Number:</strong> ${AyuShop.esc(data.order.order_number)}</div>
      <div><strong>Status:</strong> ${AyuShop.esc(data.order.status)}</div>
      <div><strong>Payment:</strong> ${AyuShop.esc(data.order.payment_method)}</div>
      <div><strong>Total Paid:</strong> ${AyuShop.formatINR(data.order.total_amount)}</div>
      <div><strong>Deliver To:</strong> ${AyuShop.esc(data.order.shipping_address)}</div>
    `;
  });
});
