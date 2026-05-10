const fastify = require('fastify')();
const { Worker } = require('worker_threads');
const path = require('path');

// Маршрут /fast – мгновенный ответ
fastify.get('/fast', async () => ({ message: 'I am fast' }));

// Маршрут /slow – выполняется в отдельном потоке через worker_threads
fastify.get('/slow', async () => {
  let result;
  try {
    result = await new Promise((resolve, reject) => {
      const worker = new Worker(
        path.resolve(__dirname, './slow-worker.js'),
        {
          workerData: { limit: 5_000_000_000 },
        }
      );

      worker.on('message', resolve);
      worker.on('error', reject);
      worker.on('exit', (code) => {
        if (code !== 0)
          reject(new Error(`Worker stopped with exit code ${code}`));
      });
    });
  } catch (err) {
    return { error: err.message };
  }

  return { result };
});

// Запуск сервера
const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Worker-based server running on http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();