const fastify = require('fastify')();

fastify.get('/', async () => {
  return { message: 'Server is running' };
});

fastify.get('/health', async () => {
  return {
    status: 'ok',
    uptime: process.uptime()  // время работы процесса в секундах
  };
});

fastify.get('/time', async () => {
  const now = new Date();
  return {
    iso: now.toISOString(),
    unix: now.getTime()
  };
});

const shutdown = async () => {
  console.log('Shutting down...');
  await fastify.close();
  console.log('Server closed');
  process.exit(0);
};

process.on('SIGINT', shutdown);  // Ctrl+C
process.on('SIGTERM', shutdown); // kill

//Запуск сервера
fastify.listen({ port: 3000 }, (err, address) => {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
  console.log(`Server running at ${address}`);
});

// curl http://localhost:3000/ → {"message":"Server is running"}

// curl http://localhost:3000/health → {"status":"ok","uptime":1.23}

// curl http://localhost:3000/time → {"iso":"2026-05-11T...","unix":1765459200000}