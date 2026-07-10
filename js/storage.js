/* ==========================================================================
   Camada de dados — persistência via localStorage e massa inicial (seed)
   ========================================================================== */

const DB_PREFIX = 'braseiro_';

const DB_KEYS = {
  users: DB_PREFIX + 'users',
  session: DB_PREFIX + 'session',
  products: DB_PREFIX + 'products',
  tables: DB_PREFIX + 'tables',
  orders: DB_PREFIX + 'orders',
  history: DB_PREFIX + 'history',
  seeded: DB_PREFIX + 'seeded_v1',
};

function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function readDB(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error('Falha ao ler ' + key, err);
    return fallback;
  }
}

function writeDB(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------------------------- Massa inicial ---------------------------- */

function buildSeedProducts() {
  return [
    { id: 'p01', name: 'Bruschetta de Tomate Confit', category: 'Entradas', price: 24.9, description: 'Pão italiano tostado, tomate confit e manjericão fresco.', available: true },
    { id: 'p02', name: 'Carpaccio de Filé', category: 'Entradas', price: 32.0, description: 'Fatias finas de filé mignon, alcaparras e lascas de parmesão.', available: true },
    { id: 'p03', name: 'Bolinho de Bacalhau (6 un.)', category: 'Entradas', price: 38.0, description: 'Receita tradicional portuguesa, servido com limão siciliano.', available: true },
    { id: 'p04', name: 'Tábua de Frios', category: 'Entradas', price: 45.0, description: 'Seleção de queijos e embutidos com geleia artesanal.', available: false },
    { id: 'p05', name: 'Picanha na Brasa', category: 'Pratos Principais', price: 79.9, description: 'Picanha grelhada no ponto, farofa e vinagrete.', available: true },
    { id: 'p06', name: 'Filé ao Molho Madeira', category: 'Pratos Principais', price: 68.9, description: 'Filé mignon ao molho madeira com purê de batatas.', available: true },
    { id: 'p07', name: 'Risoto de Camarão', category: 'Pratos Principais', price: 72.0, description: 'Arbóreo cremoso, camarões salteados e toque de limão.', available: true },
    { id: 'p08', name: 'Salmão Grelhado', category: 'Pratos Principais', price: 65.0, description: 'Salmão grelhado, aspargos e molho de maracujá.', available: true },
    { id: 'p09', name: 'Frango à Parmegiana', category: 'Pratos Principais', price: 52.0, description: 'Filé de frango empanado, molho de tomate e queijo gratinado.', available: true },
    { id: 'p10', name: 'Fettuccine Alfredo', category: 'Massas', price: 46.0, description: 'Massa fresca ao molho branco e parmesão.', available: true },
    { id: 'p11', name: 'Nhoque ao Sugo', category: 'Massas', price: 42.0, description: 'Nhoque de batata artesanal ao molho de tomate.', available: true },
    { id: 'p12', name: 'Ravioli de Queijo', category: 'Massas', price: 48.0, description: 'Recheio de queijos finos e molho de manteiga e sálvia.', available: true },
    { id: 'p13', name: 'Água Mineral', category: 'Bebidas', price: 6.0, description: 'Com ou sem gás, 500ml.', available: true },
    { id: 'p14', name: 'Refrigerante Lata', category: 'Bebidas', price: 7.5, description: '350ml, diversos sabores.', available: true },
    { id: 'p15', name: 'Suco Natural', category: 'Bebidas', price: 12.0, description: 'Frutas da estação, feito na hora.', available: true },
    { id: 'p16', name: 'Vinho Tinto (Taça)', category: 'Bebidas', price: 22.0, description: 'Seleção da casa, 150ml.', available: true },
    { id: 'p17', name: 'Caipirinha', category: 'Bebidas', price: 18.0, description: 'Cachaça artesanal, limão e açúcar.', available: true },
    { id: 'p18', name: 'Petit Gateau', category: 'Sobremesas', price: 26.0, description: 'Bolo de chocolate com recheio cremoso e sorvete.', available: true },
    { id: 'p19', name: 'Tiramisù', category: 'Sobremesas', price: 24.0, description: 'Clássico italiano com café e mascarpone.', available: true },
    { id: 'p20', name: 'Cheesecake de Frutas Vermelhas', category: 'Sobremesas', price: 22.0, description: 'Base amanteigada, calda artesanal.', available: true },
  ];
}

function buildSeedTables() {
  const layout = [
    { number: 1, capacity: 2 }, { number: 2, capacity: 2 }, { number: 3, capacity: 4 },
    { number: 4, capacity: 4 }, { number: 5, capacity: 4 }, { number: 6, capacity: 6 },
    { number: 7, capacity: 2 }, { number: 8, capacity: 4 }, { number: 9, capacity: 8 },
    { number: 10, capacity: 4 }, { number: 11, capacity: 2 }, { number: 12, capacity: 6 },
  ];
  return layout.map((t, i) => ({
    id: 't' + (i + 1),
    number: t.number,
    capacity: t.capacity,
    status: 'livre',
    orderId: null,
    reservation: null,
  }));
}

function buildSeedOrders(tables, products) {
  const byId = (id) => products.find((p) => p.id === id);
  const now = Date.now();

  const mk = (tableIndex, status, items, minutesAgo, waiter) => {
    const table = tables[tableIndex];
    const orderItems = items.map(([pid, qty]) => {
      const p = byId(pid);
      return { productId: p.id, name: p.name, price: p.price, qty };
    });
    const total = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
    const order = {
      id: uid('ped'),
      tableId: table.id,
      tableNumber: table.number,
      items: orderItems,
      status,
      waiter: waiter,
      createdAt: new Date(now - minutesAgo * 60000).toISOString(),
      total,
    };
    table.status = 'ocupada';
    table.orderId = order.id;
    return order;
  };

  const orders = [
    mk(2, 'recebido', [['p05', 2], ['p17', 2]], 6, 'João Pedro'),
    mk(4, 'preparo', [['p07', 1], ['p16', 2], ['p13', 1]], 18, 'Camila Souza'),
    mk(5, 'pronto', [['p09', 1], ['p11', 1], ['p14', 2]], 27, 'João Pedro'),
    mk(8, 'entregue', [['p06', 1], ['p18', 1], ['p15', 1]], 42, 'Camila Souza'),
  ];

  tables[10].status = 'reservada';
  tables[10].reservation = { name: 'Fernanda Lima', time: '20:30' };

  return orders;
}

function buildSeedHistory(products) {
  const byId = (id) => products.find((p) => p.id === id);
  const methods = ['Pix', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro'];
  const entries = [
    { table: 3, waiter: 'João Pedro', daysAgo: 0, hour: 12, items: [['p02', 1], ['p05', 1], ['p16', 2]] },
    { table: 6, waiter: 'Camila Souza', daysAgo: 0, hour: 13, items: [['p07', 2], ['p13', 2], ['p19', 2]] },
    { table: 1, waiter: 'João Pedro', daysAgo: 1, hour: 20, items: [['p03', 1], ['p09', 1], ['p14', 1]] },
    { table: 9, waiter: 'Camila Souza', daysAgo: 1, hour: 21, items: [['p05', 4], ['p17', 4], ['p20', 2]] },
    { table: 4, waiter: 'João Pedro', daysAgo: 2, hour: 19, items: [['p06', 1], ['p10', 1], ['p15', 2]] },
    { table: 7, waiter: 'Camila Souza', daysAgo: 3, hour: 12, items: [['p01', 2], ['p08', 1], ['p18', 1]] },
    { table: 2, waiter: 'João Pedro', daysAgo: 4, hour: 20, items: [['p12', 1], ['p16', 1], ['p13', 1]] },
    { table: 10, waiter: 'Camila Souza', daysAgo: 5, hour: 21, items: [['p05', 1], ['p07', 1], ['p19', 1]] },
  ];

  return entries.map((e, i) => {
    const items = e.items.map(([pid, qty]) => {
      const p = byId(pid);
      return { productId: p.id, name: p.name, price: p.price, qty };
    });
    const total = items.reduce((s, it) => s + it.price * it.qty, 0);
    const closedAt = new Date();
    closedAt.setDate(closedAt.getDate() - e.daysAgo);
    closedAt.setHours(e.hour, 10 + i, 0, 0);
    return {
      id: uid('hist'),
      tableNumber: e.table,
      waiter: e.waiter,
      items,
      total,
      paymentMethod: methods[i % methods.length],
      closedAt: closedAt.toISOString(),
    };
  });
}

function seedDatabase() {
  if (localStorage.getItem(DB_KEYS.seeded)) return;

  const users = [
    { username: 'admin', password: 'admin123', name: 'Rafael Nogueira', role: 'Gerente' },
    { username: 'garcom', password: '123456', name: 'João Pedro', role: 'Garçom' },
  ];
  const products = buildSeedProducts();
  const tables = buildSeedTables();
  const orders = buildSeedOrders(tables, products);
  const history = buildSeedHistory(products);

  writeDB(DB_KEYS.users, users);
  writeDB(DB_KEYS.products, products);
  writeDB(DB_KEYS.tables, tables);
  writeDB(DB_KEYS.orders, orders);
  writeDB(DB_KEYS.history, history);
  localStorage.setItem(DB_KEYS.seeded, '1');
}

/* ------------------------------ Acessores ------------------------------ */

const DB = {
  getUsers: () => readDB(DB_KEYS.users, []),

  getSession: () => readDB(DB_KEYS.session, null),
  setSession: (session) => writeDB(DB_KEYS.session, session),
  clearSession: () => localStorage.removeItem(DB_KEYS.session),

  getProducts: () => readDB(DB_KEYS.products, []),
  saveProducts: (products) => writeDB(DB_KEYS.products, products),

  getTables: () => readDB(DB_KEYS.tables, []),
  saveTables: (tables) => writeDB(DB_KEYS.tables, tables),

  getOrders: () => readDB(DB_KEYS.orders, []),
  saveOrders: (orders) => writeDB(DB_KEYS.orders, orders),

  getHistory: () => readDB(DB_KEYS.history, []),
  saveHistory: (history) => writeDB(DB_KEYS.history, history),
};

seedDatabase();
