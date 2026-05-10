const fs = require('fs').promises;
const path = require('path');

// Подготовка тестовых файлов 
async function ensureTestFiles(count = 10) {
  const dir = path.join(__dirname, 'test-files');
  await fs.mkdir(dir, { recursive: true });
  const createPromises = [];
  for (let i = 0; i < count; i++) {
    const filePath = path.join(dir, `file-${i}.txt`);
    createPromises.push(
      fs.writeFile(filePath, 'A'.repeat(1024), { flag: 'wx' }).catch(() => {})
    );
  }
  await Promise.all(createPromises);
  return Array.from({ length: count }, (_, i) => path.join(dir, `file-${i}.txt`));
}

// 1. CPU-интенсивная задача (блокирует Event Loop) 
function cpuBoundTask() {
  console.time('CPU-bound task');
  let sum = 0;
  for (let i = 1; i <= 1_000_000_000; i++) {
    sum += i;
  }
  console.timeEnd('CPU-bound task');
  return sum;
}

// 2. I/O-интенсивная задача (не блокирует Event Loop) ---
async function ioBoundTask(filePaths) {
  console.time('I/O-bound task');
  const results = await Promise.all(
    filePaths.map(p => fs.readFile(p, 'utf-8'))
  );
  console.timeEnd('I/O-bound task');
  return results.length;
}

// --- Демонстрация задержки setTimeout из-за CPU-задачи ---
async function demonstrateEventLoopBlocking() {
  console.log('\n=== Проверка блокировки Event Loop ===');

  const timerStart = Date.now();
  setTimeout(() => {
    const delay = Date.now() - timerStart;
    console.log(`setTimeout выполнился через ${delay} мс (ожидалось 100 мс)`);
    console.log('Вывод: таймер сильно задержан из-за синхронного CPU-блока.\n');
  }, 100);

  // Запускаем CPU-задачу — она займёт намного больше 100 мс.
  // Пока выполняется синхронный цикл, Event Loop не может обработать таймер.
  console.log('Запуск CPU-задачи сразу после установки таймера...');
  cpuBoundTask();
}

// Основной запуск
async function main() {
  const filePaths = await ensureTestFiles(10);

  // 1. Замер I/O-bound
  console.log('I/O-bound: чтение 10 файлов...');
  await ioBoundTask(filePaths);

  // 2. Замер CPU-bound и демонстрация задержки setTimeout
  await demonstrateEventLoopBlocking();

  // 3. Пояснение финальное
  console.log('Почему I/O-bound не блокирует Event Loop, а CPU-bound блокирует:');
  console.log('- Асинхронные I/O-операции выполняются ОС в фоне,');
  console.log('  а колбэки ставятся в очередь Event Loop без блокировки основного потока.');
  console.log('- Синхронные CPU-задачи (длинные циклы) исполняются прямо в главном потоке,');
  console.log('  полностью занимая его. Event Loop приостанавливается,');
  console.log('  все таймеры и колбэки откладываются до завершения синхронного кода.');
}

main().catch(console.error);