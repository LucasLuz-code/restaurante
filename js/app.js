/* ==========================================================================
   Braseiro — Núcleo do painel (navegação, estado, modais, utilidades)
   ========================================================================== */

/* -------------------------- Sessão / autenticação ------------------------ */

const session = DB.getSession();
if (!session) {
  window.location.href = 'index.html';
}

/* -------------------------------- Estado --------------------------------- */

const state = {
  products: DB.getProducts(),
  tables: DB.getTables(),
  orders: DB.getOrders(),
  history: DB.getHistory(),
  currentView: 'dashboard',
  search: { cardapio: '', pedidos: '', historico: '' },
  filters: { cardapio: 'Todas', pedidos: 'todos', historico: 'todos' },
};

const ORDER_STATUS = {
  recebido: { label: 'Recebido', next: 'preparo', nextLabel: 'Iniciar preparo' },
  preparo: { label: 'Em preparo', next: 'pronto', nextLabel: 'Marcar como pronto' },
  pronto: { label: 'Pronto', next: 'entregue', nextLabel: 'Marcar como entregue' },
  entregue: { label: 'Entregue', next: null, nextLabel: null },
};

const PAYMENT_METHODS = ['Pix', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro'];

function persist(entity) {
  if (entity === 'products') DB.saveProducts(state.products);
  if (entity === 'tables') DB.saveTables(state.tables);
  if (entity === 'orders') DB.saveOrders(state.orders);
  if (entity === 'history') DB.saveHistory(state.history);
}

/* -------------------------------- Formatação ------------------------------ */

const currencyFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
function money(value) { return currencyFmt.format(value || 0); }

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function elapsedLabel(iso) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'agora mesmo';
  if (min < 60) return min + ' min atrás';
  const h = Math.floor(min / 60), m = min % 60;
  return h + 'h ' + String(m).padStart(2, '0') + 'min atrás';
}

function formatDuration(iso) {
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function formatDateTime(iso) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function initials(name) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

/* Ícones SVG reutilizados em views/modais */
const ICONS = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>',
  revenue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/><path d="M14 2v5h5M8 13h8M8 17h5"/></svg>',
  tables: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="9" width="16" height="6" rx="1.5"/><path d="M2 9v6M22 9v6M7 15v4M17 15v4"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4v-1Z"/><path d="M9 8v10"/></svg>',
  empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/></svg>',
};

/* ==========================================================================
   Navegação
   ========================================================================== */

const VIEW_META = {
  dashboard: { title: 'Dashboard', subtitle: 'Visão geral da operação' },
  cardapio: { title: 'Cardápio', subtitle: 'Gerencie os itens disponíveis no menu' },
  mesas: { title: 'Mesas', subtitle: 'Controle a ocupação do salão em tempo real' },
  pedidos: { title: 'Pedidos', subtitle: 'Acompanhe e gerencie os pedidos em andamento' },
  cozinha: { title: 'Painel da Cozinha', subtitle: 'Fluxo de preparo organizado por status' },
  caixa: { title: 'Caixa', subtitle: 'Finalize pagamentos e libere mesas' },
  historico: { title: 'Histórico', subtitle: 'Pedidos finalizados e formas de pagamento' },
};

const renderers = {
  dashboard: renderDashboard,
  cardapio: renderCardapio,
  mesas: renderMesas,
  pedidos: renderPedidos,
  cozinha: renderCozinha,
  caixa: renderCaixa,
  historico: renderHistorico,
};

function goToView(view) {
  state.currentView = view;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    const active = btn.dataset.view === view;
    btn.toggleAttribute('aria-current', active);
    if (active) btn.setAttribute('aria-current', 'page');
  });

  document.querySelectorAll('.view').forEach((section) => {
    section.hidden = section.dataset.view !== view;
  });

  document.getElementById('view-title').textContent = VIEW_META[view].title;
  document.getElementById('view-subtitle').textContent = VIEW_META[view].subtitle;

  renderers[view]();
  closeSidebarMobile();
}

document.getElementById('sidebar-nav').addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-item');
  if (!btn) return;
  goToView(btn.dataset.view);
});

document.getElementById('logout-btn').addEventListener('click', () => {
  DB.clearSession();
  window.location.href = 'index.html';
});

/* Sidebar mobile */
const sidebarEl = document.getElementById('sidebar');
const overlayEl = document.getElementById('sidebar-overlay');

function openSidebarMobile() {
  sidebarEl.classList.add('open');
  overlayEl.classList.add('show');
}
function closeSidebarMobile() {
  sidebarEl.classList.remove('open');
  overlayEl.classList.remove('show');
}
document.getElementById('menu-toggle').addEventListener('click', openSidebarMobile);
overlayEl.addEventListener('click', closeSidebarMobile);

/* Usuário logado */
document.getElementById('user-name').textContent = session.name;
document.getElementById('user-role').textContent = session.role;
document.getElementById('user-avatar').textContent = initials(session.name);

/* Relógio */
function tickClock() {
  const now = new Date();
  const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).format(now);
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
  document.getElementById('topbar-clock').textContent = date.replace('.', '') + ' · ' + time;
}
tickClock();
setInterval(tickClock, 1000);

/* ==========================================================================
   Modais
   ========================================================================== */

const modalLayer = document.getElementById('modal-layer');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalBox = document.getElementById('modal-box');

function openModal(html, opts) {
  opts = opts || {};
  modalBox.innerHTML = html;
  modalBox.classList.toggle('wide', !!opts.wide);
  modalLayer.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalLayer.hidden = true;
  modalBox.innerHTML = '';
  document.body.style.overflow = '';
}

modalBackdrop.addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalLayer.hidden) closeModal();
});
modalBox.addEventListener('click', (e) => {
  if (e.target.closest('[data-close-modal]')) { closeModal(); return; }
  handleModalClick(e);
});
modalBox.addEventListener('change', (e) => handleModalChange(e));

function modalCloseButton() {
  return '<button class="modal-close" data-close-modal aria-label="Fechar">' + ICONS.close + '</button>';
}

/* ---- Delegação de eventos para as views (ligada uma única vez) ---- */

const viewContainer = document.getElementById('view-container');
viewContainer.addEventListener('click', (e) => handleViewClick(e));
viewContainer.addEventListener('change', (e) => handleViewChange(e));
viewContainer.addEventListener('input', (e) => handleViewInput(e));

/* As funções handleViewClick/handleViewChange/handleViewInput e
   handleModalClick/handleModalChange são declaradas mais abaixo,
   junto de cada view — declarações de função sofrem hoisting. */

/* ==========================================================================
   Toasts
   ========================================================================== */

function showToast(message, type) {
  const stack = document.getElementById('toast-stack');
  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' error' : '');
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

/* ==========================================================================
   View: Dashboard
   ========================================================================== */

function ordersByDay(list, dateField, targetDate) {
  return list.filter((o) => isSameDay(new Date(o[dateField]), targetDate));
}

function renderDashboard() {
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);

  const historyToday = ordersByDay(state.history, 'closedAt', today);
  const historyYesterday = ordersByDay(state.history, 'closedAt', yesterday);
  const activeToday = ordersByDay(state.orders, 'createdAt', today);

  const ordersToday = historyToday.length + activeToday.length;
  const revenueToday = historyToday.reduce((s, o) => s + o.total, 0);
  const revenueYesterday = historyYesterday.reduce((s, o) => s + o.total, 0);
  const ticketMedio = historyToday.length ? revenueToday / historyToday.length : 0;

  const mesasOcupadas = state.tables.filter((t) => t.status === 'ocupada').length;

  let revenueTrend = null;
  if (revenueYesterday > 0) {
    revenueTrend = Math.round(((revenueToday - revenueYesterday) / revenueYesterday) * 100);
  }

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const total = ordersByDay(state.history, 'closedAt', d).reduce((s, o) => s + o.total, 0);
    days.push({ label: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d).replace('.', ''), revenue: total });
  }
  const maxRevenue = Math.max(1, ...days.map((d) => d.revenue));

  const recent = [...state.orders, ...state.history]
    .map((o) => ({ ...o, sortDate: o.closedAt || o.createdAt, isPaid: !!o.closedAt }))
    .sort((a, b) => new Date(b.sortDate) - new Date(a.sortDate))
    .slice(0, 6);

  const soldMap = new Map();
  state.history.forEach((o) => {
    o.items.forEach((it) => {
      soldMap.set(it.name, (soldMap.get(it.name) || 0) + it.qty);
    });
  });
  const topProducts = [...soldMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxSold = Math.max(1, ...topProducts.map((p) => p[1]));

  const html = `
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-top">
          <div class="stat-icon">${ICONS.orders}</div>
        </div>
        <div class="stat-value">${ordersToday}</div>
        <div class="stat-label">Pedidos hoje</div>
      </div>
      <div class="stat-card">
        <div class="stat-top">
          <div class="stat-icon">${ICONS.revenue}</div>
          ${revenueTrend !== null ? `<span class="stat-trend ${revenueTrend < 0 ? 'negative' : ''}">${revenueTrend >= 0 ? '+' : ''}${revenueTrend}%</span>` : ''}
        </div>
        <div class="stat-value">${money(revenueToday)}</div>
        <div class="stat-label">Faturamento hoje</div>
      </div>
      <div class="stat-card">
        <div class="stat-top">
          <div class="stat-icon">${ICONS.tables}</div>
        </div>
        <div class="stat-value">${mesasOcupadas}/${state.tables.length}</div>
        <div class="stat-label">Mesas ocupadas</div>
      </div>
      <div class="stat-card">
        <div class="stat-top">
          <div class="stat-icon">${ICONS.ticket}</div>
        </div>
        <div class="stat-value">${money(ticketMedio)}</div>
        <div class="stat-label">Ticket médio hoje</div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="panel">
        <div class="panel-head">
          <h3>Faturamento dos últimos 7 dias</h3>
          <span>Pedidos pagos</span>
        </div>
        <div class="bar-chart">
          ${days.map((d) => `
            <div class="bar-col">
              <div class="bar-fill" style="height:${(d.revenue / maxRevenue) * 100}%" title="${money(d.revenue)}"></div>
              <span>${d.label}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>Mais vendidos</h3>
          <span>Histórico total</span>
        </div>
        ${topProducts.length ? `
          <div class="mini-list">
            ${topProducts.map(([name, qty], i) => `
              <div class="rank-row">
                <div class="rank-num">${i + 1}</div>
                <div class="rank-info">
                  <strong>${name}</strong>
                  <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${(qty / maxSold) * 100}%"></div></div>
                </div>
                <span class="rank-count">${qty}x</span>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state"><p>Ainda não há vendas registradas.</p></div>`}
      </div>
    </div>

    <div class="panel" style="margin-top:16px;">
      <div class="panel-head">
        <h3>Atividade recente</h3>
        <span>Últimos pedidos</span>
      </div>
      ${recent.length ? `
        <div class="mini-list">
          ${recent.map((o) => `
            <div class="mini-row">
              <div class="mini-main">
                <strong>Mesa ${o.tableNumber}</strong>
                <small>${o.isPaid ? 'Pago · ' + o.paymentMethod : ORDER_STATUS[o.status].label} · ${elapsedLabel(o.sortDate)}</small>
              </div>
              <span class="mini-value">${money(o.total)}</span>
            </div>
          `).join('')}
        </div>
      ` : `<div class="empty-state"><p>Nenhum pedido registrado ainda.</p></div>`}
    </div>
  `;

  document.getElementById('view-dashboard').innerHTML = html;
}

/* ==========================================================================
   View: Cardápio
   ========================================================================== */

function renderCardapio() {
  const categories = ['Todas', ...new Set(state.products.map((p) => p.category))];
  const term = state.search.cardapio.trim().toLowerCase();
  const activeCat = state.filters.cardapio;

  const filtered = state.products.filter((p) => {
    const matchCat = activeCat === 'Todas' || p.category === activeCat;
    const matchTerm = !term || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term);
    return matchCat && matchTerm;
  });

  const html = `
    <div class="section-head">
      <h2>${filtered.length} ${filtered.length === 1 ? 'item' : 'itens'} no cardápio</h2>
      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input type="search" id="cardapio-search" placeholder="Buscar prato ou categoria" value="${state.search.cardapio}" />
        </div>
      </div>
    </div>

    <div class="chip-row" id="cardapio-chips" style="margin-bottom:20px;">
      ${categories.map((c) => `<button class="chip ${c === activeCat ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}
    </div>

    ${filtered.length ? `
      <div class="product-grid">
        ${filtered.map((p) => `
          <div class="product-card ${p.available ? '' : 'unavailable'}">
            <div class="product-thumb"></div>
            <span class="product-cat">${p.category}</span>
            <span class="product-name">${p.name}</span>
            <p class="product-desc">${p.description}</p>
            <div class="product-foot">
              <span class="product-price">${money(p.price)}</span>
              <label class="switch" title="${p.available ? 'Disponível' : 'Indisponível'}">
                <input type="checkbox" data-toggle-product="${p.id}" ${p.available ? 'checked' : ''} />
                <span class="switch-track"></span>
              </label>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="empty-state">
        ${ICONS.empty}
        <p>Nenhum item encontrado para essa busca.</p>
      </div>
    `}
  `;

  document.getElementById('view-cardapio').innerHTML = html;
}

function cardapio_onChipClick(chip) {
  state.filters.cardapio = chip.dataset.cat;
  renderCardapio();
}

function cardapio_onSearchInput(input) {
  state.search.cardapio = input.value;
  const caret = input.selectionStart;
  renderCardapio();
  const refreshed = document.getElementById('cardapio-search');
  refreshed.focus();
  refreshed.selectionStart = refreshed.selectionEnd = caret;
}

function cardapio_onToggleProduct(toggle) {
  const product = state.products.find((p) => p.id === toggle.dataset.toggleProduct);
  product.available = toggle.checked;
  persist('products');
  showToast(product.name + (product.available ? ' está disponível novamente.' : ' foi marcado como indisponível.'));
  renderCardapio();
}

/* ==========================================================================
   View: Mesas
   ========================================================================== */

function renderMesas() {
  const sorted = [...state.tables].sort((a, b) => a.number - b.number);

  const html = `
    <div class="legend">
      <div class="legend-item"><span class="legend-dot livre"></span>Livre</div>
      <div class="legend-item"><span class="legend-dot ocupada"></span>Ocupada</div>
      <div class="legend-item"><span class="legend-dot reservada"></span>Reservada</div>
    </div>

    <div class="table-grid">
      ${sorted.map((t) => `
        <div class="table-card ${t.status}" data-table-id="${t.id}">
          <span class="badge badge-${t.status}">${t.status.charAt(0).toUpperCase() + t.status.slice(1)}</span>
          <div class="table-num" style="margin-top:14px;">Mesa ${t.number}</div>
          <div class="table-cap">${t.capacity} lugares</div>
          ${t.status === 'ocupada' ? `<div class="table-meta">${money(findOrderById(t.orderId)?.total || 0)} em aberto</div>` : ''}
          ${t.status === 'reservada' ? `<div class="table-meta">${t.reservation.name} · ${t.reservation.time}</div>` : ''}
        </div>
      `).join('')}
    </div>
  `;

  document.getElementById('view-mesas').innerHTML = html;
}

function findOrderById(orderId) {
  return state.orders.find((o) => o.id === orderId);
}

function mesas_openTableModal(tableId) {
  const table = state.tables.find((t) => t.id === tableId);
  if (!table) return;

  let body = '';

  if (table.status === 'livre') {
    body = `
      <div id="reserve-form-wrap" hidden>
        <div class="field">
          <label for="reserve-name">Nome para reserva</label>
          <input type="text" id="reserve-name" placeholder="Nome do cliente" />
        </div>
        <div class="field">
          <label for="reserve-time">Horário</label>
          <input type="time" id="reserve-time" value="19:00" />
        </div>
        <button class="btn btn-primary btn-block" data-action="confirm-reserve" data-table-id="${table.id}">Confirmar reserva</button>
      </div>
      <div id="livre-actions-wrap">
        <p style="color:var(--text-secondary); font-size:13.5px; margin-bottom:18px;">Esta mesa está livre e pronta para receber novos clientes.</p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-primary btn-block" data-action="open-order-for-table" data-table-id="${table.id}">Abrir pedido</button>
          <button class="btn btn-secondary btn-block" data-action="show-reserve-form">Reservar mesa</button>
        </div>
      </div>
    `;
  } else if (table.status === 'reservada') {
    body = `
      <div class="summary-row"><span>Cliente</span><strong>${table.reservation.name}</strong></div>
      <div class="summary-row"><span>Horário</span><strong>${table.reservation.time}</strong></div>
      <div style="display:flex; flex-direction:column; gap:10px; margin-top:18px;">
        <button class="btn btn-primary btn-block" data-action="open-order-for-table" data-table-id="${table.id}">Check-in e abrir pedido</button>
        <button class="btn btn-danger btn-block" data-action="cancel-reservation" data-table-id="${table.id}">Cancelar reserva</button>
      </div>
    `;
  } else {
    const order = findOrderById(table.orderId);
    body = order ? `
      <div class="order-items-preview" style="margin-bottom:14px;">
        ${order.items.map((it) => `${it.qty}x ${it.name}`).join(', ')}
      </div>
      <div class="summary-row"><span>Status do pedido</span><strong>${ORDER_STATUS[order.status].label}</strong></div>
      <div class="summary-row total"><span>Total</span><span>${money(order.total)}</span></div>
      <div style="display:flex; flex-direction:column; gap:10px; margin-top:18px;">
        <button class="btn btn-primary btn-block" data-action="view-order" data-order-id="${order.id}">Ver pedido completo</button>
        <button class="btn btn-secondary btn-block" data-action="go-to-caixa">Ir para o caixa</button>
      </div>
    ` : `<p style="color:var(--text-secondary);">Nenhum pedido vinculado a esta mesa.</p>`;
  }

  openModal(`
    <div class="modal-head">
      <div>
        <h2>Mesa ${table.number}</h2>
        <p>${table.capacity} lugares · <span class="badge badge-${table.status}">${table.status.charAt(0).toUpperCase() + table.status.slice(1)}</span></p>
      </div>
      ${modalCloseButton()}
    </div>
    <div class="modal-body">${body}</div>
  `);
}

function mesas_confirmReserve(tableId) {
  const name = document.getElementById('reserve-name').value.trim();
  const time = document.getElementById('reserve-time').value;
  if (!name || !time) {
    showToast('Informe o nome e o horário da reserva.', 'error');
    return;
  }
  const table = state.tables.find((t) => t.id === tableId);
  table.status = 'reservada';
  table.reservation = { name, time };
  persist('tables');
  closeModal();
  showToast('Mesa ' + table.number + ' reservada para ' + name + '.');
  renderMesas();
}

function mesas_cancelReservation(tableId) {
  const table = state.tables.find((t) => t.id === tableId);
  table.status = 'livre';
  table.reservation = null;
  persist('tables');
  closeModal();
  showToast('Reserva da mesa ' + table.number + ' cancelada.');
  renderMesas();
}

/* ==========================================================================
   View: Pedidos
   ========================================================================== */

let pickerCart = new Map();
let pickerContext = null;

const STATUS_FILTERS = [
  { value: 'todos', label: 'Todos' },
  { value: 'recebido', label: 'Recebido' },
  { value: 'preparo', label: 'Em preparo' },
  { value: 'pronto', label: 'Pronto' },
  { value: 'entregue', label: 'Entregue' },
];

function renderPedidos() {
  const term = state.search.pedidos.trim().toLowerCase();
  const statusFilter = state.filters.pedidos;

  const filtered = state.orders
    .filter((o) => statusFilter === 'todos' || o.status === statusFilter)
    .filter((o) => !term || String(o.tableNumber).includes(term) || o.waiter.toLowerCase().includes(term))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const html = `
    <div class="section-head">
      <h2>${filtered.length} ${filtered.length === 1 ? 'pedido ativo' : 'pedidos ativos'}</h2>
      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input type="search" id="pedidos-search" placeholder="Buscar por mesa ou garçom" value="${state.search.pedidos}" />
        </div>
        <button class="btn btn-primary" data-action="new-order">${ICONS.plus}<span>Novo Pedido</span></button>
      </div>
    </div>

    <div class="chip-row" id="pedidos-chips" style="margin-bottom:20px;">
      ${STATUS_FILTERS.map((f) => `<button class="chip ${f.value === statusFilter ? 'active' : ''}" data-status="${f.value}">${f.label}</button>`).join('')}
    </div>

    ${filtered.length ? `
      <div class="order-grid">
        ${filtered.map((o) => `
          <div class="order-card" data-action="view-order" data-order-id="${o.id}">
            <div class="order-card-head">
              <span class="order-table-tag">Mesa ${o.tableNumber}</span>
              <span class="badge badge-${o.status}">${ORDER_STATUS[o.status].label}</span>
            </div>
            <span class="order-waiter">Atendido por ${o.waiter}</span>
            <div class="order-items-preview">
              ${o.items.slice(0, 3).map((it) => `${it.qty}x ${it.name}`).join(', ')}
              ${o.items.length > 3 ? `<span class="more"> +${o.items.length - 3} item(ns)</span>` : ''}
            </div>
            <div class="order-card-foot">
              <span class="order-total">${money(o.total)}</span>
              <span class="order-time">${elapsedLabel(o.createdAt)}</span>
            </div>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="empty-state">
        ${ICONS.empty}
        <p>Nenhum pedido encontrado.</p>
      </div>
    `}
  `;

  document.getElementById('view-pedidos').innerHTML = html;
}

function pedidos_onSearchInput(input) {
  state.search.pedidos = input.value;
  const caret = input.selectionStart;
  renderPedidos();
  const refreshed = document.getElementById('pedidos-search');
  refreshed.focus();
  refreshed.selectionStart = refreshed.selectionEnd = caret;
}

function pedidos_onChipClick(chip) {
  state.filters.pedidos = chip.dataset.status;
  renderPedidos();
}

/* ---- Seletor de produtos (usado para criar pedido e adicionar itens) ---- */

function renderPickerRows() {
  const categories = [...new Set(state.products.filter((p) => p.available).map((p) => p.category))];
  return categories.map((cat) => `
    <div class="picker-cat-label" style="font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; color:var(--text-muted); margin:14px 0 8px;">${cat}</div>
    ${state.products.filter((p) => p.available && p.category === cat).map((p) => `
      <div class="picker-row">
        <div class="picker-info">
          <strong>${p.name}</strong>
          <span>${money(p.price)}</span>
        </div>
        <div class="qty-stepper">
          <button type="button" data-action="picker-dec" data-product-id="${p.id}">${ICONS.minus}</button>
          <span class="picker-qty" data-product-id="${p.id}">${pickerCart.get(p.id) || 0}</span>
          <button type="button" data-action="picker-inc" data-product-id="${p.id}">${ICONS.plus}</button>
        </div>
      </div>
    `).join('')}
  `).join('');
}

function pickerTotals() {
  let items = 0, price = 0;
  pickerCart.forEach((qty, id) => {
    const p = state.products.find((pr) => pr.id === id);
    items += qty;
    price += p.price * qty;
  });
  return { items, price };
}

function refreshPickerFooter() {
  const { items, price } = pickerTotals();
  const totalEl = document.getElementById('picker-total');
  const confirmBtn = document.getElementById('picker-confirm-btn');
  if (totalEl) totalEl.textContent = money(price);
  if (confirmBtn) {
    const tableOk = pickerContext.mode !== 'create' || document.getElementById('new-order-table')?.value;
    confirmBtn.disabled = items === 0 || !tableOk;
  }
}

function pedidos_openNewOrderModal(prefTableId) {
  const freeTables = state.tables.filter((t) => t.status === 'livre').sort((a, b) => a.number - b.number);
  pickerCart = new Map();
  pickerContext = { mode: 'create' };

  const body = freeTables.length ? `
    <div class="field">
      <label for="new-order-table">Mesa</label>
      <select id="new-order-table">
        ${freeTables.map((t) => `<option value="${t.id}" ${t.id === prefTableId ? 'selected' : ''}>Mesa ${t.number} · ${t.capacity} lugares</option>`).join('')}
      </select>
    </div>
    <div class="picker-list">${renderPickerRows()}</div>
  ` : `<div class="empty-state"><p>Não há mesas livres no momento.</p></div>`;

  openModal(`
    <div class="modal-head">
      <div><h2>Novo Pedido</h2><p>Selecione a mesa e os itens desejados</p></div>
      ${modalCloseButton()}
    </div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot">
      <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
        <span style="font-size:11.5px; color:var(--text-muted);">Total</span>
        <strong id="picker-total" style="font-size:18px;">${money(0)}</strong>
      </div>
      <button class="btn btn-secondary" data-close-modal>Cancelar</button>
      <button class="btn btn-primary" id="picker-confirm-btn" data-action="confirm-new-order" disabled>Criar Pedido</button>
    </div>
  `, { wide: true });
}

function pedidos_confirmNewOrder() {
  const select = document.getElementById('new-order-table');
  const table = state.tables.find((t) => t.id === select.value);
  if (!table || pickerCart.size === 0) return;

  const items = [...pickerCart.entries()].map(([id, qty]) => {
    const p = state.products.find((pr) => pr.id === id);
    return { productId: p.id, name: p.name, price: p.price, qty };
  });
  const total = items.reduce((s, it) => s + it.price * it.qty, 0);

  const order = {
    id: uid('ped'),
    tableId: table.id,
    tableNumber: table.number,
    items,
    status: 'recebido',
    waiter: session.name,
    createdAt: new Date().toISOString(),
    total,
  };

  state.orders.push(order);
  table.status = 'ocupada';
  table.orderId = order.id;
  persist('orders');
  persist('tables');

  closeModal();
  showToast('Pedido criado para a mesa ' + table.number + '.');
  goToView('pedidos');
}

function pedidos_openAddItemsModal(orderId) {
  pickerCart = new Map();
  pickerContext = { mode: 'add', orderId };

  openModal(`
    <div class="modal-head">
      <div><h2>Adicionar produtos</h2><p>Os itens selecionados serão somados ao pedido</p></div>
      ${modalCloseButton()}
    </div>
    <div class="modal-body"><div class="picker-list">${renderPickerRows()}</div></div>
    <div class="modal-foot">
      <div style="flex:1; display:flex; flex-direction:column; justify-content:center;">
        <span style="font-size:11.5px; color:var(--text-muted);">Total a adicionar</span>
        <strong id="picker-total" style="font-size:18px;">${money(0)}</strong>
      </div>
      <button class="btn btn-secondary" data-close-modal>Cancelar</button>
      <button class="btn btn-primary" id="picker-confirm-btn" data-action="confirm-add-items" disabled>Adicionar ao pedido</button>
    </div>
  `, { wide: true });
}

function pedidos_confirmAddItems() {
  const order = state.orders.find((o) => o.id === pickerContext.orderId);
  if (!order || pickerCart.size === 0) return;

  pickerCart.forEach((qty, id) => {
    const p = state.products.find((pr) => pr.id === id);
    const existing = order.items.find((it) => it.productId === id);
    if (existing) existing.qty += qty;
    else order.items.push({ productId: p.id, name: p.name, price: p.price, qty });
  });
  order.total = order.items.reduce((s, it) => s + it.price * it.qty, 0);
  persist('orders');

  showToast('Itens adicionados ao pedido da mesa ' + order.tableNumber + '.');
  pedidos_openOrderDetailModal(order.id);
  renderPedidos();
}

function pedidos_openOrderDetailModal(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;

  openModal(`
    <div class="modal-head">
      <div><h2>Mesa ${order.tableNumber}</h2><p>Atendido por ${order.waiter} · ${elapsedLabel(order.createdAt)}</p></div>
      ${modalCloseButton()}
    </div>
    <div class="modal-body">
      <div class="status-steps" style="margin-bottom:22px;">
        ${Object.keys(ORDER_STATUS).map((s) => `<button data-action="set-order-status" data-order-id="${order.id}" data-status="${s}" class="${order.status === s ? 'active' : ''}">${ORDER_STATUS[s].label}</button>`).join('')}
      </div>

      <div id="order-lines">
        ${order.items.map((it) => `
          <div class="order-line">
            <div class="order-line-info">
              <strong>${it.name}</strong>
              <span>${money(it.price)} un.</span>
            </div>
            <div class="qty-stepper">
              <button type="button" data-action="orderitem-dec" data-order-id="${order.id}" data-product-id="${it.productId}">${ICONS.minus}</button>
              <span>${it.qty}</span>
              <button type="button" data-action="orderitem-inc" data-order-id="${order.id}" data-product-id="${it.productId}">${ICONS.plus}</button>
            </div>
            <span class="order-line-total">${money(it.price * it.qty)}</span>
          </div>
        `).join('')}
      </div>

      <button class="btn btn-secondary btn-block" style="margin-top:16px;" data-action="open-add-items" data-order-id="${order.id}">${ICONS.plus}<span>Adicionar produtos</span></button>

      <div class="summary-row total"><span>Total</span><span>${money(order.total)}</span></div>

      <button class="btn btn-danger btn-block" style="margin-top:18px;" data-action="cancel-order" data-order-id="${order.id}">Cancelar pedido</button>
    </div>
  `, { wide: true });
}

function pedidos_setStatus(orderId, status) {
  const order = state.orders.find((o) => o.id === orderId);
  order.status = status;
  persist('orders');
  pedidos_openOrderDetailModal(orderId);
  renderPedidos();
}

function pedidos_orderItemDelta(orderId, productId, delta) {
  const order = state.orders.find((o) => o.id === orderId);
  const item = order.items.find((it) => it.productId === productId);
  item.qty += delta;
  if (item.qty <= 0) {
    order.items = order.items.filter((it) => it.productId !== productId);
  }
  if (order.items.length === 0) {
    pedidos_cancelOrder(orderId, true);
    return;
  }
  order.total = order.items.reduce((s, it) => s + it.price * it.qty, 0);
  persist('orders');
  pedidos_openOrderDetailModal(orderId);
  renderPedidos();
}

function pedidos_cancelOrder(orderId, skipConfirm) {
  if (!skipConfirm && !confirm('Cancelar este pedido e liberar a mesa?')) return;
  const order = state.orders.find((o) => o.id === orderId);
  const table = state.tables.find((t) => t.id === order.tableId);
  state.orders = state.orders.filter((o) => o.id !== orderId);
  if (table) { table.status = 'livre'; table.orderId = null; }
  persist('orders');
  persist('tables');
  closeModal();
  showToast('Pedido da mesa ' + order.tableNumber + ' foi cancelado.');
  goToView('pedidos');
}

/* ==========================================================================
   View: Cozinha
   ========================================================================== */

const KITCHEN_COLUMNS = [
  { status: 'recebido', label: 'Recebido' },
  { status: 'preparo', label: 'Em Preparo' },
  { status: 'pronto', label: 'Pronto' },
];

function renderCozinha() {
  const html = `
    <div class="kanban">
      ${KITCHEN_COLUMNS.map((col) => {
        const orders = state.orders.filter((o) => o.status === col.status).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        return `
          <div class="kanban-col">
            <div class="kanban-col-head">
              <h3>${col.label}</h3>
              <span class="kanban-count">${orders.length}</span>
            </div>
            <div class="kanban-cards">
              ${orders.length ? orders.map((o) => `
                <div class="kitchen-card" data-created="${o.createdAt}">
                  <div class="kitchen-card-head">
                    <strong>Mesa ${o.tableNumber}</strong>
                    <span class="kitchen-timer">00:00</span>
                  </div>
                  <ul class="kitchen-items">
                    ${o.items.map((it) => `<li><span><b>${it.qty}x</b> ${it.name}</span></li>`).join('')}
                  </ul>
                  ${ORDER_STATUS[col.status].next ? `<button class="btn btn-primary btn-sm btn-block" data-action="advance-order" data-order-id="${o.id}" data-next-status="${ORDER_STATUS[col.status].next}">${ORDER_STATUS[col.status].nextLabel}</button>` : ''}
                </div>
              `).join('') : `<div class="empty-col">Nenhum pedido</div>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
  document.getElementById('view-cozinha').innerHTML = html;
  tickKitchenTimers();
}

function tickKitchenTimers() {
  if (state.currentView !== 'cozinha') return;
  document.querySelectorAll('.kitchen-card').forEach((card) => {
    const created = card.dataset.created;
    const elapsedSec = Math.floor((Date.now() - new Date(created).getTime()) / 1000);
    const timerEl = card.querySelector('.kitchen-timer');
    timerEl.textContent = formatDuration(created);
    timerEl.classList.toggle('urgent', elapsedSec > 900);
  });
}

function cozinha_advanceOrder(orderId, nextStatus) {
  const order = state.orders.find((o) => o.id === orderId);
  order.status = nextStatus;
  persist('orders');
  showToast('Mesa ' + order.tableNumber + ' agora está "' + ORDER_STATUS[nextStatus].label + '".');
  renderCozinha();
}

/* ==========================================================================
   View: Caixa
   ========================================================================== */

let checkoutState = null;

function renderCaixa() {
  const order = [...state.orders].sort((a, b) => {
    const priority = { pronto: 0, entregue: 1, preparo: 2, recebido: 3 };
    return priority[a.status] - priority[b.status];
  });

  const html = order.length ? `
    <div class="checkout-grid">
      ${order.map((o) => `
        <div class="checkout-card">
          <div class="checkout-card-head">
            <span class="order-table-tag">Mesa ${o.tableNumber}</span>
            <span class="badge badge-${o.status}">${ORDER_STATUS[o.status].label}</span>
          </div>
          <span style="font-size:12.5px; color:var(--text-muted);">${o.items.length} ${o.items.length === 1 ? 'item' : 'itens'} · ${o.waiter}</span>
          <span class="checkout-total">${money(o.total)}</span>
          <button class="btn btn-primary btn-block" data-action="open-checkout" data-order-id="${o.id}">Finalizar Pagamento</button>
        </div>
      `).join('')}
    </div>
  ` : `
    <div class="empty-state">
      ${ICONS.empty}
      <p>Nenhuma mesa aguardando pagamento no momento.</p>
    </div>
  `;

  document.getElementById('view-caixa').innerHTML = html;
}

function caixa_openCheckoutModal(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  checkoutState = { orderId, serviceFee: false, method: null };

  openModal(`
    <div class="modal-head">
      <div><h2>Fechar Mesa ${order.tableNumber}</h2><p>Confira os itens antes de confirmar o pagamento</p></div>
      ${modalCloseButton()}
    </div>
    <div class="modal-body">
      <div id="checkout-lines">
        ${order.items.map((it) => `
          <div class="order-line">
            <div class="order-line-info"><strong>${it.name}</strong><span>${it.qty}x ${money(it.price)}</span></div>
            <span class="order-line-total">${money(it.price * it.qty)}</span>
          </div>
        `).join('')}
      </div>

      <label style="display:flex; align-items:center; gap:10px; margin-top:16px; font-size:13.5px; cursor:pointer;">
        <input type="checkbox" id="service-fee-check" style="accent-color: var(--orange); width:16px; height:16px;" />
        Incluir taxa de serviço (10%)
      </label>

      <div style="margin-top:14px;">
        <div class="summary-row"><span>Subtotal</span><span>${money(order.total)}</span></div>
        <div class="summary-row" id="service-fee-row" hidden><span>Taxa de serviço</span><span id="service-fee-value">${money(0)}</span></div>
        <div class="summary-row total"><span>Total a pagar</span><span id="checkout-total-value">${money(order.total)}</span></div>
      </div>

      <div style="margin-top:20px;">
        <label style="display:block; font-size:13px; font-weight:600; color:var(--text-secondary); margin-bottom:10px;">Forma de pagamento</label>
        <div class="pay-methods">
          ${PAYMENT_METHODS.map((m) => `
            <label>
              <input type="radio" name="payment-method" value="${m}" />
              ${m}
            </label>
          `).join('')}
        </div>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-close-modal>Cancelar</button>
      <button class="btn btn-primary" id="confirm-payment-btn" data-action="confirm-payment" data-order-id="${order.id}" disabled>Confirmar Pagamento</button>
    </div>
  `, { wide: true });
}

function caixa_refreshCheckoutFooter() {
  const order = state.orders.find((o) => o.id === checkoutState.orderId);
  const serviceValue = checkoutState.serviceFee ? order.total * 0.1 : 0;
  const total = order.total + serviceValue;

  document.getElementById('service-fee-row').hidden = !checkoutState.serviceFee;
  document.getElementById('service-fee-value').textContent = money(serviceValue);
  document.getElementById('checkout-total-value').textContent = money(total);
  document.getElementById('confirm-payment-btn').disabled = !checkoutState.method;
}

function caixa_confirmPayment(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  const table = state.tables.find((t) => t.id === order.tableId);
  const serviceValue = checkoutState.serviceFee ? order.total * 0.1 : 0;

  state.history.push({
    id: uid('hist'),
    tableNumber: order.tableNumber,
    waiter: order.waiter,
    items: order.items,
    total: order.total + serviceValue,
    paymentMethod: checkoutState.method,
    closedAt: new Date().toISOString(),
  });

  state.orders = state.orders.filter((o) => o.id !== orderId);
  table.status = 'livre';
  table.orderId = null;

  persist('history');
  persist('orders');
  persist('tables');

  closeModal();
  showToast('Pagamento da mesa ' + order.tableNumber + ' confirmado.');
  checkoutState = null;
  renderCaixa();
}

/* ==========================================================================
   View: Histórico
   ========================================================================== */

const HISTORY_RANGE_FILTERS = [
  { value: 'todos', label: 'Todos' },
  { value: 'hoje', label: 'Hoje' },
  { value: '7dias', label: '7 dias' },
  { value: '30dias', label: '30 dias' },
];

function renderHistorico() {
  const term = state.search.historico.trim().toLowerCase();
  const range = state.filters.historico;
  const now = Date.now();

  const filtered = state.history
    .filter((h) => {
      if (range === 'todos') return true;
      const diffDays = (now - new Date(h.closedAt).getTime()) / 86400000;
      if (range === 'hoje') return isSameDay(new Date(h.closedAt), new Date());
      if (range === '7dias') return diffDays <= 7;
      if (range === '30dias') return diffDays <= 30;
      return true;
    })
    .filter((h) => !term || String(h.tableNumber).includes(term) || h.waiter.toLowerCase().includes(term) || h.paymentMethod.toLowerCase().includes(term))
    .sort((a, b) => new Date(b.closedAt) - new Date(a.closedAt));

  const html = `
    <div class="section-head">
      <h2>${filtered.length} ${filtered.length === 1 ? 'pedido finalizado' : 'pedidos finalizados'}</h2>
      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input type="search" id="historico-search" placeholder="Buscar por mesa, garçom ou pagamento" value="${state.search.historico}" />
        </div>
      </div>
    </div>

    <div class="chip-row" id="historico-chips" style="margin-bottom:20px;">
      ${HISTORY_RANGE_FILTERS.map((f) => `<button class="chip ${f.value === range ? 'active' : ''}" data-range="${f.value}">${f.label}</button>`).join('')}
    </div>

    ${filtered.length ? `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Mesa</th><th>Data / Hora</th><th>Garçom</th><th>Itens</th><th>Total</th><th>Pagamento</th></tr>
          </thead>
          <tbody>
            ${filtered.map((h) => `
              <tr class="clickable" data-action="view-history" data-history-id="${h.id}">
                <td><strong>Mesa ${h.tableNumber}</strong></td>
                <td>${formatDateTime(h.closedAt)}</td>
                <td>${h.waiter}</td>
                <td>${h.items.reduce((s, it) => s + it.qty, 0)} itens</td>
                <td><strong>${money(h.total)}</strong></td>
                <td>${h.paymentMethod}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : `
      <div class="empty-state">
        ${ICONS.empty}
        <p>Nenhum pedido encontrado para este filtro.</p>
      </div>
    `}
  `;

  document.getElementById('view-historico').innerHTML = html;
}

function historico_onSearchInput(input) {
  state.search.historico = input.value;
  const caret = input.selectionStart;
  renderHistorico();
  const refreshed = document.getElementById('historico-search');
  refreshed.focus();
  refreshed.selectionStart = refreshed.selectionEnd = caret;
}

function historico_onChipClick(chip) {
  state.filters.historico = chip.dataset.range;
  renderHistorico();
}

function historico_openDetailModal(historyId) {
  const h = state.history.find((x) => x.id === historyId);
  if (!h) return;

  openModal(`
    <div class="modal-head">
      <div><h2>Mesa ${h.tableNumber}</h2><p>${formatDateTime(h.closedAt)} · ${h.waiter}</p></div>
      ${modalCloseButton()}
    </div>
    <div class="modal-body">
      <div>
        ${h.items.map((it) => `
          <div class="order-line">
            <div class="order-line-info"><strong>${it.name}</strong><span>${it.qty}x ${money(it.price)}</span></div>
            <span class="order-line-total">${money(it.price * it.qty)}</span>
          </div>
        `).join('')}
      </div>
      <div class="summary-row"><span>Forma de pagamento</span><strong>${h.paymentMethod}</strong></div>
      <div class="summary-row total"><span>Total pago</span><span>${money(h.total)}</span></div>
    </div>
  `);
}

/* ==========================================================================
   Seletor de produtos — incrementos (compartilhado entre modais)
   ========================================================================== */

function picker_setQty(productId, qty) {
  pickerCart.set(productId, qty);
  if (qty <= 0) pickerCart.delete(productId);
  const span = document.querySelector('.picker-qty[data-product-id="' + productId + '"]');
  if (span) span.textContent = pickerCart.get(productId) || 0;
  refreshPickerFooter();
}

function picker_inc(productId) {
  picker_setQty(productId, (pickerCart.get(productId) || 0) + 1);
}

function picker_dec(productId) {
  picker_setQty(productId, (pickerCart.get(productId) || 0) - 1);
}

/* ==========================================================================
   Despacho central de eventos — Views
   ========================================================================== */

function handleViewClick(e) {
  const chip = e.target.closest('.chip');
  if (chip) {
    if (chip.dataset.cat !== undefined) return cardapio_onChipClick(chip);
    if (chip.dataset.status !== undefined) return pedidos_onChipClick(chip);
    if (chip.dataset.range !== undefined) return historico_onChipClick(chip);
  }

  const tableCard = e.target.closest('.table-card');
  if (tableCard) return mesas_openTableModal(tableCard.dataset.tableId);

  const historyRow = e.target.closest('[data-action="view-history"]');
  if (historyRow) return historico_openDetailModal(historyRow.dataset.historyId);

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;

  switch (action) {
    case 'new-order':
      return pedidos_openNewOrderModal(null);
    case 'view-order':
      return pedidos_openOrderDetailModal(actionEl.dataset.orderId);
    case 'advance-order':
      return cozinha_advanceOrder(actionEl.dataset.orderId, actionEl.dataset.nextStatus);
    case 'open-checkout':
      return caixa_openCheckoutModal(actionEl.dataset.orderId);
  }
}

function handleViewChange(e) {
  const toggle = e.target.closest('[data-toggle-product]');
  if (toggle) return cardapio_onToggleProduct(toggle);
}

function handleViewInput(e) {
  if (e.target.id === 'cardapio-search') return cardapio_onSearchInput(e.target);
  if (e.target.id === 'pedidos-search') return pedidos_onSearchInput(e.target);
  if (e.target.id === 'historico-search') return historico_onSearchInput(e.target);
}

/* ==========================================================================
   Despacho central de eventos — Modais
   ========================================================================== */

function handleModalClick(e) {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  const d = actionEl.dataset;

  switch (action) {
    case 'show-reserve-form':
      document.getElementById('livre-actions-wrap').hidden = true;
      document.getElementById('reserve-form-wrap').hidden = false;
      break;
    case 'confirm-reserve':
      mesas_confirmReserve(d.tableId);
      break;
    case 'cancel-reservation':
      mesas_cancelReservation(d.tableId);
      break;
    case 'open-order-for-table':
      closeModal();
      goToView('pedidos');
      pedidos_openNewOrderModal(d.tableId);
      break;
    case 'view-order':
      pedidos_openOrderDetailModal(d.orderId);
      break;
    case 'go-to-caixa':
      closeModal();
      goToView('caixa');
      break;
    case 'picker-inc':
      picker_inc(d.productId);
      break;
    case 'picker-dec':
      picker_dec(d.productId);
      break;
    case 'confirm-new-order':
      pedidos_confirmNewOrder();
      break;
    case 'confirm-add-items':
      pedidos_confirmAddItems();
      break;
    case 'open-add-items':
      pedidos_openAddItemsModal(d.orderId);
      break;
    case 'set-order-status':
      pedidos_setStatus(d.orderId, d.status);
      break;
    case 'orderitem-inc':
      pedidos_orderItemDelta(d.orderId, d.productId, 1);
      break;
    case 'orderitem-dec':
      pedidos_orderItemDelta(d.orderId, d.productId, -1);
      break;
    case 'cancel-order':
      pedidos_cancelOrder(d.orderId, false);
      break;
    case 'confirm-payment':
      if (!actionEl.disabled) caixa_confirmPayment(d.orderId);
      break;
  }
}

function handleModalChange(e) {
  if (e.target.id === 'new-order-table') {
    refreshPickerFooter();
    return;
  }
  if (e.target.id === 'service-fee-check') {
    checkoutState.serviceFee = e.target.checked;
    caixa_refreshCheckoutFooter();
    return;
  }
  if (e.target.name === 'payment-method') {
    checkoutState.method = e.target.value;
    caixa_refreshCheckoutFooter();
  }
}

/* ==========================================================================
   Inicialização
   ========================================================================== */

setInterval(tickKitchenTimers, 1000);

goToView('dashboard');
