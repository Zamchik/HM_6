// Исправленный сервер с чанкированием через setImmediate

const fastify = require('fastify')();

function sumRangeSync(start, end) {
  let partial = 0;
  for (let i = start; i < end; i++) {
    partial += i;
  }
  return partial;
}

async function chunkedSum(totalIterations, chunkSize = 100_000_000) {
  let total = 0;
  let current = 1;

  while (current <= totalIterations) {
    const end = Math.min(current + chunkSize - 1, totalIterations);
    // Синхронный расчёт одного чанка
    total += sumRangeSync(current, end + 1);

    current = end + 1;

    // Даём Event Loop обработать другие задачи (fast запросы, таймеры и т.д.)
    if (current <= totalIterations) {
      await new Promise(resolve => setImmediate(resolve));
    }
  }
  return total;
}

// Маршрут /fast – отвечает мгновенно
fastify.get('/fast', async () => ({ message: 'I am fast' }));

// Маршрут /slow – выполняет тяжёлую задачу без блокировки Event Loop
fastify.get('/slow', async () => {
  const result = await chunkedSum(5_000_000_000);
  return { result };
});

// Для демонстрации блокировки можно раскомментировать этот маршрут и закомментировать исправленный /slow.
// fastify.get('/slow', async () => {
//   let sum = 0;
//   for (let i = 1; i <= 5_000_000_000; i++) {
//     sum += i;
//   }
//   return { result: sum };
// });

// Запуск сервера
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