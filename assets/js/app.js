
const MOCKAPI_BASE_URL = 'https://68f824f7deff18f212b5454c.mockapi.io'; 
const PRODUCTS_ENDPOINT = MOCKAPI_BASE_URL ? MOCKAPI_BASE_URL + '/productos' : null;
const CART_ENDPOINT = MOCKAPI_BASE_URL ? MOCKAPI_BASE_URL + '/carrito' : null;

const sampleProducts = [
  { id: "1", nombre: "Docena Empanadas - Carne", precio: 16000, stock: 50, marca: "Sabor", categoria: "Empanadas", descripcionCorta: "Docena artesanal", foto: "assets/img/empanadas.jpg" },
  { id: "2", nombre: "Sándwich Lomito", precio: 12000, stock: 30, marca: "Sabor", categoria: "Sandwich", descripcionCorta: "Con lechuga y tomate", foto: "assets/img/sandwich.jpg" },
  { id: "3", nombre: "Tarta Queso y Cebolla", precio: 9000, stock: 20, marca: "Sabor", categoria: "Tartas", descripcionCorta: "Ideal para horno", foto: "assets/img/tarta.jpg" }
];


const routes = {
  '/': renderHome,
  '/alta': renderAlta,
  '/contacto': renderContacto
};

const app = document.getElementById('app');
const cartBtn = document.getElementById('cart-btn');
const cartCountEl = document.getElementById('cart-count');
const cartModal = document.getElementById('cart-modal');
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const checkoutBtn = document.getElementById('checkout-btn');
const clearCartBtn = document.getElementById('clear-cart-btn');

let products = [];
let cart = loadCart();


window.addEventListener('hashchange', router);
document.addEventListener('DOMContentLoaded', () => {
  router();
  initHeaderLinks();
  cartBtn.addEventListener('click', toggleCart);
  cartModal.addEventListener('click', (e) => {
    if(e.target.dataset.close !== undefined) hideCart();
  });
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape') hideCart();
  });
  checkoutBtn.addEventListener('click', submitCartToMockapi);
  clearCartBtn.addEventListener('click', () => { if(confirm('Vaciar carrito?')) { cart = []; saveCart(); renderCart(); }});
  renderCart();
});


function router(){
  const path = location.hash.replace('#','') || '/';
  const routeFn = routes[path] || routes['/'];
  routeFn();
}

function initHeaderLinks(){
  document.querySelectorAll('a[data-link]').forEach(a => {
    a.addEventListener('click', (e) => {
      
    });
  });
}


async function fetchProducts(){
  if(PRODUCTS_ENDPOINT){
    try{
      const res = await fetch(PRODUCTS_ENDPOINT);
      if(!res.ok) throw new Error('Error al traer productos');
      const data = await res.json();
      products = data;
      return;
    }catch(err){
      console.warn('Falló fetch a mockapi, usando muestras locales', err);
    }
  }
  products = sampleProducts;
}

async function renderHome(){
  await fetchProducts();
  app.innerHTML = `<section><h1>Home</h1><div id="cards" class="grid"></div></section>`;
  const cards = document.getElementById('cards');
  products.forEach(p => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <img src="${p.foto || 'assets/img/placeholder.png'}" alt="${p.nombre}">
      <h3>${p.nombre}</h3>
      <p>${p.descripcionCorta || ''}</p>
      <div class="actions">
        <div class="small">Precio: $${p.precio}</div>
        <button class="btn" data-add="${p.id}">Agregar</button>
        <button class="btn secondary small" data-view="${p.id}">Ver</button>
      </div>
    `;
    cards.appendChild(card);
  });
  cards.addEventListener('click', (e) => {
    if(e.target.dataset.add){
      const id = e.target.dataset.add;
      const product = products.find(x => x.id == id);
      addToCart(product);
      showToast('Producto agregado al carrito');
    } else if(e.target.dataset.view){
      const id = e.target.dataset.view;
      const product = products.find(x => x.id == id);
      alert(JSON.stringify(product, null, 2));
    }
  });
}


function loadCart(){
  try{
    return JSON.parse(localStorage.getItem('mi_carrito_v2')) || [];
  }catch(e){ return []; }
}
function saveCart(){
  localStorage.setItem('mi_carrito_v2', JSON.stringify(cart));
  renderCart();
}
function addToCart(product){
  const existing = cart.find(i => i.id == product.id);
  if(existing){ existing.qty++; }
  else{ cart.push({ id: product.id, nombre: product.nombre, precio: product.precio, qty: 1 }); }
  saveCart();
  renderCart();
}
function removeFromCart(id){
  cart = cart.filter(i => i.id != id);
  saveCart();
}
function updateQty(id, qty){
  const it = cart.find(i => i.id == id);
  if(!it) return;
  it.qty = Math.max(0, qty);
  if(it.qty === 0) removeFromCart(id);
  saveCart();
}

function renderCart(){
  cartCountEl.textContent = cart.reduce((s,i)=>s+i.qty,0);
  cartItemsEl.innerHTML = '';
  if(cart.length === 0){ cartItemsEl.innerHTML = '<p class="center">El carrito está vacío</p>'; cartTotalEl.textContent = 'Total: $0'; return; }
  cart.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div><strong>${item.nombre}</strong></div>
      <div>Cantidad: <input type="number" min="0" value="${item.qty}" data-qty="${item.id}" style="width:70px"></div>
      <div>Subtotal: $${item.precio * item.qty}</div>
      <div><button class="btn small" data-remove="${item.id}">Eliminar</button></div>
    `;
    cartItemsEl.appendChild(row);
  });
  cartItemsEl.querySelectorAll('input[data-qty]').forEach(input => {
    input.addEventListener('change', (e) => updateQty(input.dataset.qty, Number(input.value)));
  });
  cartItemsEl.querySelectorAll('button[data-remove]').forEach(btn => {
    btn.addEventListener('click', (e) => { removeFromCart(btn.dataset.remove); });
  });
  const total = cart.reduce((s,i)=>s+i.qty*i.precio,0);
  cartTotalEl.textContent = 'Total: $' + total;
}

function toggleCart(){ cartModal.classList.toggle('hidden'); }
function hideCart(){ cartModal.classList.add('hidden'); }


async function submitCartToMockapi(){
  if(!CART_ENDPOINT){
    alert('No configuraste MOCKAPI_BASE_URL. En README está explicado cómo. Se imprimirá el pedido en consola.');
    console.log('Pedido a enviar:', cart);
    return;
  }
  try{
    const res = await fetch(CART_ENDPOINT, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ items: cart, createdAt: new Date().toISOString() })
    });
    if(!res.ok) throw new Error('Error en envío');
    const data = await res.json();
    alert('Pedido enviado. ID: ' + data.id);
    cart = []; saveCart();
    hideCart();
  }catch(err){
    alert('Error al enviar el pedido: ' + err.message);
  }
}


function renderAlta(){
  app.innerHTML = `
    <section>
      <h1>Alta de Producto</h1>
      <form id="alta-form" novalidate>
        <div class="form-row">
          <div class="form-group" style="flex:1">
            <label>Nombre</label>
            <input name="nombre" type="text" required />
            <div class="error-msg">Requerido</div>
          </div>
          <div class="form-group" style="width:160px">
            <label>Precio</label>
            <input name="precio" type="number" min="0" required />
            <div class="error-msg">Debe ser mayor o igual a 0</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" style="width:160px">
            <label>Stock</label>
            <input name="stock" type="number" min="0" required />
            <div class="error-msg">Requerido</div>
          </div>
          <div class="form-group" style="flex:1">
            <label>Marca</label>
            <input name="marca" type="text" required />
            <div class="error-msg">Requerido</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" style="flex:1">
            <label>Categoría</label>
            <input name="categoria" type="text" required />
            <div class="error-msg">Requerido</div>
          </div>
          <div class="form-group" style="flex:1">
            <label>Foto (URL)</label>
            <input name="foto" type="text" />
            <div class="error-msg">URL inválida</div>
          </div>
        </div>

        <div class="form-group">
          <label>Descripción corta</label>
          <input name="descCorta" type="text" />
        </div>

        <div class="form-group">
          <label>Descripción larga</label>
          <textarea name="descLarga" rows="4"></textarea>
        </div>

        <div class="form-row">
          <button class="btn" type="submit">Guardar</button>
          <button class="btn secondary" type="button" id="reset-alta">Limpiar</button>
        </div>
      </form>

      <h2>Productos dados de alta</h2>
      <div id="productos-alta"></div>
    </section>
  `;
  const form = document.getElementById('alta-form');
  initValidation(form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!validateForm(form)) return;
    const data = Object.fromEntries(new FormData(form));
    data.precio = Number(data.precio);
    data.stock = Number(data.stock);
    
    if(PRODUCTS_ENDPOINT){
      try{
        const res = await fetch(PRODUCTS_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
        if(!res.ok) throw new Error('Error al subir producto');
        alert('Producto creado en mockapi');
        form.reset();
        renderHome(); 
        return;
      }catch(err){ alert('Fallo al enviar a mockapi, guardando local. ' + err.message); }
    }
    
    data.id = Date.now().toString();
    products.push(data);
    renderProductsAlta();
    form.reset();
  });
  document.getElementById('reset-alta').addEventListener('click', () => form.reset());
  renderProductsAlta();
}

function renderProductsAlta(){
  const wrap = document.getElementById('productos-alta');
  wrap.innerHTML = '';
  if(!products.length) wrap.innerHTML = '<p>No hay productos</p>';
  products.forEach(p => {
    const row = document.createElement('div');
    row.className = 'card';
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.innerHTML = `<div style="flex:1"><strong>${p.nombre}</strong><div class="small">Precio: $${p.precio} · Stock: ${p.stock}</div></div>
      <div><button class="btn small" data-edit="${p.id}">Editar</button> <button class="btn small danger" data-del="${p.id}">Eliminar</button></div>`;
    wrap.appendChild(row);
  });
  wrap.querySelectorAll('button[data-del]').forEach(b => {
    b.addEventListener('click', () => {
      if(confirm('Eliminar producto?')) {
        products = products.filter(x => x.id != b.dataset.del);
        renderProductsAlta();
      }
    });
  });
  
}


function renderContacto(){
  app.innerHTML = `
    <section>
      <h1>Contacto</h1>
      <form id="contact-form" novalidate>
        <div class="form-group">
          <label>Nombre</label>
          <input name="nombre" type="text" required />
          <div class="error-msg">Requerido</div>
        </div>
        <div class="form-group">
          <label>Email</label>
          <input name="email" type="email" required />
          <div class="error-msg">Email inválido</div>
        </div>
        <div class="form-group">
          <label>Comentarios</label>
          <textarea name="comentarios" rows="5" required></textarea>
          <div class="error-msg">Requerido</div>
        </div>
        <div class="form-row">
          <button class="btn" type="submit">Enviar</button>
        </div>
      </form>
    </section>
  `;
  const form = document.getElementById('contact-form');
  initValidation(form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if(!validateForm(form)) return;
    const payload = Object.fromEntries(new FormData(form));
    alert('Formulario enviado (simulado). Revisá consola para ver payload.');
    console.log('Contacto:', payload);
    form.reset();
  });
}


function initValidation(form){
  form.querySelectorAll('input, textarea, select').forEach(field => {
    field.addEventListener('blur', () => validateField(field));
  });
}
function validateField(field){
  const val = field.value.trim();
  const msgEl = field.parentElement.querySelector('.error-msg');
  let ok = true;
  if(field.hasAttribute('required') && !val) ok = false;
  if(field.type === 'email' && val){
    ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  }
  if(field.name === 'precio' && val){
    ok = Number(val) >= 0;
  }
  if(!ok){
    field.classList.add('error');
    if(msgEl) msgEl.style.display = 'block';
  } else {
    field.classList.remove('error');
    if(msgEl) msgEl.style.display = 'none';
  }
  return ok;
}
function validateForm(form){
  let ok = true;
  form.querySelectorAll('input, textarea, select').forEach(f => {
    const valid = validateField(f);
    if(!valid) ok = false;
  });
  if(!ok) alert('Hay errores en el formulario. Corrige antes de enviar.');
  return ok;
}


function showToast(msg){
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.position = 'fixed'; t.style.right='16px'; t.style.bottom='16px';
  t.style.background='rgba(0,0,0,0.8)'; t.style.color='white'; t.style.padding='8px 12px'; t.style.borderRadius='8px';
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 1800);
}
