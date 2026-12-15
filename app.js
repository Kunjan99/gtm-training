/* Daily Brief - shared script. Loaded in <head> BEFORE the GTM snippet. */
window.dataLayer = window.dataLayer || [];
const $ = s => document.querySelector(s), P = new URLSearchParams(location.search);
const LS = {
  get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
};
const push = o => dataLayer.push(o);

/* ---------- Data ---------- */
const C = ['technology', 'sports', 'business', 'world'];
const A = [
  ['TECH-1042', 'Chip makers race to cut AI power use', 'technology', 'R. Mehta', 0, 1],
  ['TECH-1050', "India's startup funding rebounds in Q4", 'technology', 'S. Iyer', 1, 0],
  ['SPRT-2011', 'Last-over thriller seals series win', 'sports', 'A. Khan', 0, 1],
  ['SPRT-2020', "Inside the rise of women's cricket leagues", 'sports', 'P. Nair', 1, 0],
  ['BIZ-3005', 'RBI holds rates as inflation cools', 'business', 'N. Shah', 0, 0],
  ['BIZ-3014', "Why Surat's textile exports are surging", 'business', 'D. Patel', 1, 0],
  ['WRLD-4007', 'Climate summit ends with new pledges', 'world', 'L. Brown', 0, 1],
  ['WRLD-4019', 'Global shipping routes shift again', 'world', 'M. Rossi', 1, 0]
].map(([id, title, cat, author, premium, video]) => ({ id, title, cat, author, premium, video }));
const PLANS = [
  { item_id: 'PLAN-DM', item_name: 'Digital Monthly', price: 99 },
  { item_id: 'PLAN-DA', item_name: 'Digital Annual', price: 999 },
  { item_id: 'PLAN-EP', item_name: 'E-Paper', price: 499 },
  { item_id: 'PLAN-PB', item_name: 'Premium Bundle', price: 1499 }
];
const item = p => ({ item_id: p.item_id, item_name: p.item_name, item_category: 'subscription', price: p.price, quantity: 1 });

/* ---------- User state -> dataLayer (before GTM loads) ---------- */
let user = LS.get('user', { user_id: null, user_type: 'guest', login_status: 'logged_out', preferred_category: 'none' });
const cart = LS.get('cart', []);
push({ user_id: user.user_id, user_type: user.user_type, login_status: user.login_status, preferred_category: user.preferred_category });

/* Client ID from the GA cookie (needed later for Measurement Protocol) */
const getClientId = () => { const m = document.cookie.match(/_ga=GA\d\.\d\.(\d+\.\d+)/); return m ? m[1] : 'not-available-yet' };

/* eCommerce push: clear the previous object first so items never leak between events */
const ecom = (event, items, extra = {}) => {
  push({ ecommerce: null });
  push({ event, ecommerce: { currency: 'INR', value: items.reduce((s, i) => s + i.price * i.quantity, 0), ...extra, items } });
};
const setUser = u => { user = { ...user, ...u }; LS.set('user', user); push({ user_id: user.user_id, user_type: user.user_type, login_status: user.login_status, preferred_category: user.preferred_category }) };
const upd = (email, phone) => push({ event: 'user_data_submit', user_data: { email: email, phone_number: phone } });

/* ---------- Layout ---------- */
const ICON = { technology: '💻', sports: '🏏', business: '📈', world: '🌍' };
const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const header = () => `<div class="top"><span>${today}</span><span><a href="login.html">${user.login_status === 'logged_in' ? 'Hi, ' + user.user_id : 'Login / Sign up'}</a><a href="cart.html">Cart (${cart.length})</a></span></div>
<header><a class="logo" href="index.html">DAILY<b>BRIEF</b></a><form action="search.html"><input name="q" placeholder="Search news" aria-label="Search" required><button>Search</button></form></header>
<nav class="menu"><a href="index.html">Home</a>${C.map(c => `<a href="category.html?c=${c}" data-cat="${c}">${c}</a>`).join('')}<a href="plans.html">Subscribe</a></nav>
<div class="ticker"><b>BREAKING</b><div><span>${A.map(a => a.title).join('   |   ')}</span></div></div>`;
const footer = () => `<footer><strong>Daily Brief</strong><br>Get the morning newsletter
<form id="nl"><input type="email" name="e" placeholder="test@example.com" required aria-label="Email"><button>Subscribe</button></form></footer>`;
const card = (a, big) => `<a class="card${big ? ' big' : ''}" href="article.html?id=${a.id}"><div class="img ${a.cat}"><span>${ICON[a.cat]}</span>${a.video ? '<i class="live">VIDEO</i>' : ''}</div><span class="tag">${a.cat}${a.premium ? ' | Premium' : ''}</span><h3>${a.title}</h3><span class="by">By ${a.author}</span></a>`;

/* ---------- Pages ---------- */
const pages = {
  home: () => `<section class="hero">${card(A[0], 1)}<div class="side">${[A[2], A[6]].map(x => card(x)).join('')}</div>
<div class="latest"><h2 class="sec">Latest</h2><ol>${A.map(x => `<li><a href="article.html?id=${x.id}">${x.title}</a></li>`).join('')}</ol></div></section>
${C.map(c => `<h2 class="sec">${c}</h2><div class="grid">${A.filter(x => x.cat === c).map(x => card(x)).join('')}</div>`).join('')}`,
  category: () => { const c = P.get('c') || 'technology'; return `<h1 style="text-transform:capitalize">${c}</h1><div class="grid">${A.filter(a => a.cat === c).map(card).join('')}</div>` },
  search: () => {
    const q = (P.get('q') || '').toLowerCase(), r = A.filter(a => a.title.toLowerCase().includes(q));
    if (q) push({ event: 'search', search_term: q, results_count: r.length });
    return `<h1>Results for "${q}"</h1><div class="grid">${r.map(card).join('') || '<p>No stories found. Try another word.</p>'}</div>`;
  },
  article: () => {
    const a = A.find(x => x.id === P.get('id')) || A[0], locked = a.premium && user.user_type !== 'subscriber';
    const ap = { article_id: a.id, article_title: a.title, article_category: a.cat, author: a.author, content_type: a.video ? 'video' : 'text' };
    push({ event: 'article_view', ...ap });
    if (locked) push({ event: 'paywall_view', article_id: a.id, plan_shown: 'PLAN-DM' });
    setTimeout(() => {
      $('#share').onclick = () => push({ event: 'article_share', article_id: a.id, method: 'copy_link' });
      $('#save').onclick = () => push({ event: 'article_save', article_id: a.id, article_category: a.cat });
      if ($('#vid')) $('#vid').onclick = () => push({ event: 'video_play', video_title: a.title, article_id: a.id });
      $('#cm').onsubmit = e => { e.preventDefault(); push({ event: 'comment_submit', article_id: a.id }); e.target.reset(); };
    });
    return `<div class="article"><span class="tag" style="padding-left:0">${a.cat} | By ${a.author}</span><h1>${a.title}</h1>
<div class="row"><button class="ghost" id="share">Share</button><button class="ghost" id="save">Save</button>${a.video ? '<button id="vid">Play video</button>' : ''}</div>
<p>This is placeholder story text for the Daily Brief analytics project.</p>
${locked ? '<div class="paywall"><h3>Keep reading with a subscription</h3><p>Plans start at Rs 99 a month.</p><a class="btn" href="plans.html">See plans</a></div>' : '<p>Full story text continues here for subscribers and free stories.</p>'}
<h3>Comments</h3><form id="cm" class="stack"><textarea required aria-label="Comment"></textarea><button>Post comment</button></form></div>`;
  },
  login: () => {
    setTimeout(() => {
      const f = $('#lf'), go = (ev, type) => {
        const email = f.email.value, phone = f.phone.value;
        if (!f.reportValidity()) return;
        upd(email, phone);
        push({ event: ev, method: 'email' });
        setUser({ user_id: 'U' + (user.user_id ? user.user_id.slice(1) : Date.now()), user_type: user.user_type === 'subscriber' ? 'subscriber' : 'registered', login_status: 'logged_in', preferred_category: C[0] });
        location.href = 'index.html';
      };
      $('#su').onclick = () => go('sign_up'); $('#li').onclick = () => go('login');
    });
    return `<h1>Sign up or log in</h1><p>Use dummy data only.</p><form id="lf" class="stack"><input name="email" type="email" placeholder="test@example.com" required aria-label="Email"><input name="phone" type="tel" placeholder="+91 90000 00000" required aria-label="Phone"><div class="row"><button type="button" id="su">Sign up</button><button type="button" id="li" class="ghost">Log in</button></div></form>`;
  },
  plans: () => {
    setTimeout(() => document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => {
      const p = PLANS.find(x => x.item_id === b.dataset.plan);
      ecom('select_item', [item(p)], { item_list_name: 'Subscription plans' });
      location.href = 'plan.html?id=' + p.item_id;
    }));
    return `<h1>Choose your plan</h1><div class="grid">${PLANS.map(p => `<div class="card"><h3>${p.item_name}</h3><p>Rs ${p.price}</p><button data-plan="${p.item_id}">Select</button></div>`).join('')}</div>`;
  },
  plan: () => {
    const p = PLANS.find(x => x.item_id === P.get('id')) || PLANS[0];
    ecom('view_item', [item(p)]);
    setTimeout(() => $('#add').onclick = () => { ecom('add_to_cart', [item(p)]); LS.set('cart', [item(p)]); location.href = 'cart.html'; });
    return `<h1>${p.item_name}</h1><p>Rs ${p.price}. Unlimited stories, no ads.</p><button id="add">Add to cart</button>`;
  },
  cart: () => `<h1>Your cart</h1>${cart.length ? cart.map(i => `<p>${i.item_name}: Rs ${i.price}</p>`).join('') + '<a class="btn" href="checkout.html">Go to checkout</a>' : '<p>Your cart is empty. <a href="plans.html">Browse plans</a></p>'}`,
  checkout: () => {
    if (cart.length) ecom('begin_checkout', cart);
    setTimeout(() => { const f = $('#cf'); if (f) f.onsubmit = e => {
      e.preventDefault();
      upd(f.email.value, f.phone.value);
      LS.set('order', { id: 'T' + Date.now(), items: cart, pushed: false });
      location.href = 'confirmation.html';
    } });
    return cart.length ? `<h1>Checkout</h1><form id="cf" class="stack"><input name="email" type="email" placeholder="test@example.com" required aria-label="Email"><input name="phone" type="tel" placeholder="+91 90000 00000" required aria-label="Phone"><button>Place order</button></form>` : '<p>Nothing to check out.</p>';
  },
  confirmation: () => {
    const o = LS.get('order', null);
    if (!o) return '<p>No order found.</p>';
    if (!o.pushed) {  /* guard: a refresh must not fire purchase twice */
      ecom('purchase', o.items, { transaction_id: o.id });
      o.pushed = true; LS.set('order', o); LS.set('cart', []);
      setUser({ user_type: 'subscriber' });
    }
    return `<h1>Thank you</h1><p>Order ${o.id} confirmed.</p><small class="id">client_id for Measurement Protocol: ${getClientId()}</small>`;
  }
};

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const pg = document.body.dataset.page;
  push({ page_type: pg });
  document.body.innerHTML = header() + '<main>' + pages[pg]() + '</main>' + footer();
  $('#nl').onsubmit = e => { e.preventDefault(); upd(e.target.e.value, ''); push({ event: 'newsletter_subscribe', newsletter_type: 'daily_morning' }); e.target.reset(); };
});
document.addEventListener('click', e => { const a = e.target.closest('[data-cat]'); if (a) push({ event: 'category_select', category_name: a.dataset.cat }) });
