// ---------- Data (no database needed) ----------
const CATS = ['Engine Parts','Brakes & Tires','Lighting & Electrical','Accessories'];
const VEHICLES = ['Maruti Swift','Hyundai i20','Honda City','Tata Nexon'];
const ALL = VEHICLES;
// [name, category, brand, price, old price (0 = no deal), icon, fits, specification]
const products = [
  ['Oil Filter',0,'Bosch',350,450,'🛢️',['Maruti Swift','Hyundai i20'],'Spin-on filter'],
  ['Spark Plug Set',0,'NGK',1200,0,'⚡',['Maruti Swift','Honda City'],'Set of 4, iridium'],
  ['Engine Oil 3.5L',0,'Castrol',1800,2100,'🧴',ALL,'5W-30 synthetic'],
  ['Brake Pads',1,'Bosch',1650,1999,'🛑',['Honda City','Tata Nexon'],'Front set, ceramic'],
  ['Tubeless Tire',1,'MRF',5200,0,'🛞',['Maruti Swift','Hyundai i20'],'185/65 R15'],
  ['Brake Fluid',1,'Castrol',420,0,'💧',ALL,'DOT 4, 500 ml'],
  ['LED Headlight Bulbs',2,'Philips',2400,2999,'💡',ALL,'Pair, check socket type'],
  ['Car Battery',2,'Exide',6500,0,'🔋',['Honda City','Tata Nexon'],'12V maintenance free'],
  ['Floor Mats',3,'3M',1500,1900,'🧽',ALL,'4-piece, anti-slip'],
  ['Phone Mount',3,'Portronics',600,0,'📱',ALL,'360° dashboard clamp'],
  ['Car Cover',3,'3M',1350,0,'🚗',ALL,'Water resistant']
].map(([name,cat,brand,price,old,icon,fits,spec],id) =>
  ({id,name,cat:CATS[cat],brand,price,old,icon,fits,spec}));

// ---------- Storage and helpers ----------
const $ = s => document.querySelector(s);
const load = (k,d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = () => { try { localStorage.setItem('autozone', JSON.stringify(state)); } catch {} };
const state = load('autozone', {cart:{}, wish:[], orders:[], user:null, vehicle:''});
const money = n => '₹' + n.toLocaleString('en-IN');
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const options = (el, list, all) => el.innerHTML =
  `<option value="">${all}</option>` + list.map(v => `<option>${v}</option>`).join('');
function toast(msg) {
  $('#toast').textContent = msg;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('#toast').textContent = '', 2000);
}

// ---------- Rendering ----------
const card = p => `<article class="card">
  <a href="#product/${p.id}"><div class="pic">${p.icon}</div><h3>${p.name}</h3></a>
  <span>${p.brand}</span>
  <span class="price">${money(p.price)}${p.old ? `<del>${money(p.old)}</del>` : ''}</span>
  <button data-add="${p.id}">Add to cart</button>
</article>`;

function renderList() {
  const q = $('#search').value.toLowerCase(), c = $('#fCat').value,
        b = $('#fBrand').value, v = $('#fVehicle').value, max = +$('#fPrice').value;
  $('#priceOut').textContent = money(max);
  const found = products.filter(p =>
    (p.name + p.cat + p.brand).toLowerCase().includes(q) &&
    (!c || p.cat === c) && (!b || p.brand === b) &&
    (!v || p.fits.includes(v)) && p.price <= max);
  $('#list').innerHTML = found.map(card).join('') || '<p>No parts match. Clear a filter and try again.</p>';
}

function renderProduct(id) {
  const p = products[id];
  if (!p) return location.hash = 'shop';
  $('#product').innerHTML = `<h2>${p.name}</h2><div class="split">
    <div class="pic big">${p.icon}</div>
    <div class="stack">
      <p class="price">${money(p.price)}</p>
      <p><b>Brand:</b> ${p.brand}<br><b>Specification:</b> ${p.spec}<br><b>Fits:</b> ${p.fits.join(', ')}</p>
      <label>Check compatibility <select id="check" data-id="${p.id}"></select></label>
      <p id="fitMsg" role="status"></p>
      <button data-add="${p.id}">Add to cart</button>
      <button class="alt" data-wish="${p.id}">${state.wish.includes(p.id) ? 'Remove from wishlist' : 'Save to wishlist'}</button>
    </div></div>
    <h2>Related products</h2>
    <div class="grid">${products.filter(x => x.cat === p.cat && x.id !== p.id).map(card).join('')}</div>`;
  options($('#check'), VEHICLES, 'Choose your vehicle');
}

const items = () => Object.entries(state.cart).map(([id,qty]) => ({...products[id], qty}));
function totals() {
  const sub = items().reduce((s,i) => s + i.price * i.qty, 0);
  const ship = sub === 0 || sub >= 2000 ? 0 : 99;
  return {sub, ship, total: sub + ship};
}
const totalHTML = t => `<p>Subtotal: ${money(t.sub)}<br>Shipping: ${t.ship ? money(t.ship) : 'Free'}</p>
  <p class="price">Total: ${money(t.total)}</p>`;

function renderCart() {
  $('#cart').innerHTML = '<h2>Your cart</h2>' + (items().length ? items().map(i => `
    <div class="row"><span>${i.icon} ${i.name}</span>
      <span><button class="alt" data-qty="${i.id}" data-d="-1" aria-label="Decrease">−</button>
      ${i.qty} <button class="alt" data-qty="${i.id}" data-d="1" aria-label="Increase">+</button></span>
      <b>${money(i.price * i.qty)}</b>
      <button data-remove="${i.id}">Remove</button></div>`).join('')
    + totalHTML(totals()) + '<a class="btn" href="#checkout">Checkout</a>'
    : '<p>Your cart is empty. <a href="#shop">Browse parts</a></p>');
}

function renderSummary() {
  $('#summary').innerHTML = '<h3>Order summary</h3>' +
    items().map(i => `<p>${i.name} × ${i.qty}: ${money(i.price * i.qty)}</p>`).join('') + totalHTML(totals());
}

// Simulated tracking: status moves forward one step per minute
const status = o => ['Order placed','Packed','Shipped','Delivered'][Math.min(3, Math.floor((Date.now() - o.time) / 60000))];

function renderAccount() {
  const u = state.user;
  if (!u) return $('#account').innerHTML = '<h2>Your account</h2><p><a href="#login">Login</a> to see your profile and orders.</p>';
  $('#account').innerHTML = `<h2>Hello, ${esc(u.name)}</h2><p>${esc(u.email)}</p>
    <button class="alt" id="logout">Logout</button>
    <h3>Saved vehicle</h3><p>${state.vehicle || 'None yet. Choose one on the home page.'}</p>
    <h3>Order history</h3>${state.orders.map(o => `<div class="row"><b>${o.id}</b><span>${money(o.total)}</span><span>${status(o)}</span></div>`).join('') || '<p>No orders yet.</p>'}
    <h3>Wishlist</h3><div class="grid">${state.wish.map(i => card(products[i])).join('') || '<p>Nothing saved yet.</p>'}</div>`;
}

// ---------- Routing ----------
function route() {
  let [page, id] = (location.hash.slice(1) || 'home').split('/');
  if (!$('#' + page)?.classList.contains('page')) page = 'home';
  if (page === 'checkout' && !items().length) return location.hash = 'cart';
  if (page === 'checkout' && !state.user) { toast('Login to check out'); return location.hash = 'login'; }
  document.querySelectorAll('.page').forEach(s => s.classList.toggle('show', s.id === page));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.hash === '#' + page));
  if (page === 'shop') renderList();
  if (page === 'product') renderProduct(id);
  if (page === 'cart') renderCart();
  if (page === 'checkout') renderSummary();
  if (page === 'account') renderAccount();
  $('#nav').classList.remove('open');
  $('#menuBtn').setAttribute('aria-expanded', false);
  scrollTo(0, 0);
}
function update() {
  save();
  $('#count').textContent = items().reduce((s,i) => s + i.qty, 0);
}

// ---------- Events ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button, a');
  if (!t) return;
  const {add, wish, qty, remove, d, cat} = t.dataset;
  if (add) { state.cart[add] = (state.cart[add] || 0) + 1; toast('Added to cart'); }
  if (wish) {
    const i = +wish;
    state.wish = state.wish.includes(i) ? state.wish.filter(x => x !== i) : [...state.wish, i];
    renderProduct(i);
  }
  if (qty) { state.cart[qty] += +d; if (state.cart[qty] < 1) delete state.cart[qty]; }
  if (remove) delete state.cart[remove];
  if (qty || remove) renderCart();
  if (cat) { $('#filters').reset(); $('#fCat').value = cat; renderList(); }
  if (t.id === 'logout') { state.user = null; renderAccount(); }
  if (t.id === 'menuBtn') t.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
  update();
});
document.addEventListener('change', e => {
  if (e.target.id !== 'check') return;
  const v = e.target.value;
  $('#fitMsg').textContent = !v ? '' : products[e.target.dataset.id].fits.includes(v) ? '✅ Fits your ' + v : '❌ Does not fit ' + v;
});
$('#filters').addEventListener('input', renderList);
$('#filters').addEventListener('reset', () => setTimeout(renderList));
$('#filters').addEventListener('submit', e => e.preventDefault());
$('#vehicleForm').addEventListener('submit', e => {
  e.preventDefault();
  state.vehicle = $('#fVehicle').value = $('#heroVehicle').value;
  update();
  location.hash = 'shop';
});
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  state.user = {name: f.get('name'), email: f.get('email')}; // password is never stored
  e.target.reset(); update();
  location.hash = items().length ? 'checkout' : 'account';
});
$('#checkoutForm').addEventListener('submit', e => {
  e.preventDefault();
  const order = {id: 'AZ' + Date.now().toString().slice(-6), total: totals().total, time: Date.now()};
  state.orders.unshift(order);
  state.cart = {};
  e.target.reset(); update();
  toast('Order ' + order.id + ' placed');
  location.hash = 'account';
});
$('#contactForm').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('Message sent (demo)'); });

// ---------- Start ----------
options($('#heroVehicle'), VEHICLES, 'All vehicles');
options($('#fVehicle'), VEHICLES, 'All vehicles');
options($('#fCat'), CATS, 'All categories');
options($('#fBrand'), [...new Set(products.map(p => p.brand))], 'All brands');
$('#cats').innerHTML = CATS.map(c => `<a href="#shop" data-cat="${c}">${c}</a>`).join('');
$('#deals').innerHTML = products.filter(p => p.old).slice(0,4).map(card).join('');
$('#featured').innerHTML = [4,7,1,9].map(i => card(products[i])).join('');
$('#fVehicle').value = state.vehicle;
addEventListener('hashchange', route);
update();
route();
