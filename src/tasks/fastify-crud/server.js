const fastify = require('fastify')({ logger: true });

// Хранилища в памяти
let categories = [];
let products = [];
let users = [];

// Генераторы ID
let nextCategoryId = 1;
let nextProductId = 1;
let nextUserId = 1;

// КАТЕГОРИИ
// Схема для валидации тела запроса
const categoryBodySchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 50 },
    description: { type: 'string', maxLength: 300 }
  }
};

// GET /api/categories
fastify.get('/api/categories', async () => categories);

// GET /api/categories/:id
fastify.get('/api/categories/:id', async (request, reply) => {
  const id = parseInt(request.params.id);
  const cat = categories.find(c => c.id === id);
  if (!cat) {
    reply.code(404).send({ error: 'Category not found' });
    return;
  }
  return cat;
});

// POST /api/categories
fastify.post('/api/categories', { schema: { body: categoryBodySchema } }, async (request, reply) => {
  const { name, description } = request.body;
  const newCategory = {
    id: nextCategoryId++,
    name,
    description: description || ''
  };
  categories.push(newCategory);
  reply.code(201);
  return newCategory;
});

// PUT /api/categories/:id
fastify.put('/api/categories/:id', { schema: { body: categoryBodySchema } }, async (request, reply) => {
  const id = parseInt(request.params.id);
  const index = categories.findIndex(c => c.id === id);
  if (index === -1) {
    reply.code(404).send({ error: 'Category not found' });
    return;
  }
  const { name, description } = request.body;
  categories[index] = { ...categories[index], name, description: description || categories[index].description };
  return categories[index];
});

// DELETE /api/categories/:id
fastify.delete('/api/categories/:id', async (request, reply) => {
  const id = parseInt(request.params.id);
  // Проверка, есть ли товары в этой категории
  const hasProducts = products.some(p => p.categoryId === id);
  if (hasProducts) {
    reply.code(400).send({ error: 'Category has products' });
    return;
  }
  const index = categories.findIndex(c => c.id === id);
  if (index === -1) {
    reply.code(404).send({ error: 'Category not found' });
    return;
  }
  categories.splice(index, 1);
  reply.code(204).send();
});

// ТОВАРЫ 
const productBodySchema = {
  type: 'object',
  required: ['name', 'price', 'categoryId'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    price: { type: 'number', minimum: 0.01 },
    categoryId: { type: 'integer', minimum: 1 },
    inStock: { type: 'boolean' }
  }
};

// GET /api/products (с фильтрацией)
fastify.get('/api/products', async (request) => {
  let result = [...products];

  const { categoryId, inStock } = request.query;
  if (categoryId) {
    const catId = parseInt(categoryId);
    result = result.filter(p => p.categoryId === catId);
  }
  if (inStock !== undefined) {
    // Ожидается строка true или false
    const inStockBool = inStock === 'true';
    result = result.filter(p => p.inStock === inStockBool);
  }
  return result;
});

// GET /api/products/:id
fastify.get('/api/products/:id', async (request, reply) => {
  const id = parseInt(request.params.id);
  const product = products.find(p => p.id === id);
  if (!product) {
    reply.code(404).send({ error: 'Product not found' });
    return;
  }
  return product;
});

// POST /api/products
fastify.post('/api/products', { schema: { body: productBodySchema } }, async (request, reply) => {
  const { name, price, categoryId, inStock = true } = request.body;

  // Проверка существования категории
  if (!categories.some(c => c.id === categoryId)) {
    reply.code(400).send({ error: 'Category not found' });
    return;
  }

  const newProduct = {
    id: nextProductId++,
    name,
    price,
    categoryId,
    inStock,
    createdAt: new Date().toISOString()
  };
  products.push(newProduct);
  reply.code(201);
  return newProduct;
});

// PUT /api/products/:id
fastify.put('/api/products/:id', { schema: { body: productBodySchema } }, async (request, reply) => {
  const id = parseInt(request.params.id);
  const index = products.findIndex(p => p.id === id);
  if (index === -1) {
    reply.code(404).send({ error: 'Product not found' });
    return;
  }

  const { name, price, categoryId, inStock } = request.body;
  // Проверка существования категории
  if (!categories.some(c => c.id === categoryId)) {
    reply.code(400).send({ error: 'Category not found' });
    return;
  }

  products[index] = {
    ...products[index],
    name,
    price,
    categoryId,
    inStock: inStock !== undefined ? inStock : products[index].inStock,
    // createdAt не меняем
  };
  return products[index];
});

// DELETE /api/products/:id
fastify.delete('/api/products/:id', async (request, reply) => {
  const id = parseInt(request.params.id);
  const index = products.findIndex(p => p.id === id);
  if (index === -1) {
    reply.code(404).send({ error: 'Product not found' });
    return;
  }
  products.splice(index, 1);
  reply.code(204).send();
});

// ПОЛЬЗОВАТЕЛИ
const userBodySchema = {
  type: 'object',
  required: ['name', 'email'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
    email: { type: 'string', format: 'email' },
    role: { type: 'string', enum: ['customer', 'admin'] }
  }
};

// GET /api/users (с фильтрацией по роли)
fastify.get('/api/users', async (request) => {
  const { role } = request.query;
  if (role) {
    return users.filter(u => u.role === role);
  }
  return users;
});

// GET /api/users/:id
fastify.get('/api/users/:id', async (request, reply) => {
  const id = parseInt(request.params.id);
  const user = users.find(u => u.id === id);
  if (!user) {
    reply.code(404).send({ error: 'User not found' });
    return;
  }
  return user;
});

// POST /api/users
fastify.post('/api/users', { schema: { body: userBodySchema } }, async (request, reply) => {
  const { name, email, role = 'customer' } = request.body;

  // Проверка уникальности email
  if (users.some(u => u.email === email)) {
    reply.code(409).send({ error: 'Email already exists' });
    return;
  }

  const newUser = {
    id: nextUserId++,
    name,
    email,
    role,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  reply.code(201);
  return newUser;
});

// PUT /api/users/:id
fastify.put('/api/users/:id', { schema: { body: userBodySchema } }, async (request, reply) => {
  const id = parseInt(request.params.id);
  const index = users.findIndex(u => u.id === id);
  if (index === -1) {
    reply.code(404).send({ error: 'User not found' });
    return;
  }

  const { name, email, role } = request.body;
  // Проверка уникальности email (исключая текущего пользователя)
  if (users.some(u => u.email === email && u.id !== id)) {
    reply.code(409).send({ error: 'Email already exists' });
    return;
  }

  users[index] = {
    ...users[index],
    name,
    email,
    role: role || users[index].role,
    // createdAt не меняем
  };
  return users[index];
});

// DELETE /api/users/:id
fastify.delete('/api/users/:id', async (request, reply) => {
  const id = parseInt(request.params.id);
  const index = users.findIndex(u => u.id === id);
  if (index === -1) {
    reply.code(404).send({ error: 'User not found' });
    return;
  }
  users.splice(index, 1);
  reply.code(204).send();
});

//Запуск сервера
const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Server running on http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();