const math = require('./math.cjs');

console.log(math.add(2, 3)); // 5

// 1. Можно ли в .cjs файле использовать import?
// Ответ: Нет, нельзя использовать статический синтаксис import без специальной настройки.
// Node.js по умолчанию обрабатывает .cjs файлы как CommonJS,
// где доступна только функция require(). Синтаксис import определён в ES-модулях,
// и в CommonJS-контексте он не распознаётся парсером, вызывая синтаксическую ошибку.
// Однако внутри CommonJS-модуля можно использовать динамический импорт:
//   import('./math.mjs').then(m => console.log(m.add(2,3)));
// Это разрешено, потому что import() возвращает Promise и допустим в любом модуле.
//
// 2. Можно ли в .mjs файле использовать require?
// Ответ: Нет, глобального require() в ES-модулях не существует.
// В ESM для доступа к функциональности CommonJS-модулей нужно использовать
// createRequire из модуля 'module':
//   import { createRequire } from 'module';
//   const require = createRequire(import.meta.url);
//   const math = require('./math.cjs');
// Без этого вызова напрямую require() недоступен.
//
// 3. Что такое "type": "module" в package.json?
// Ответт: Поле "type" в package.json определяет, как Node.js интерпретирует файлы .js
// и другие расширения, не имеющие явного указателя (.cjs/.mjs).
// - "type": "commonjs" (по умолчанию): .js файлы считаются CommonJS,
//   .cjs — гарантированно CommonJS, .mjs — гарантированно ESM.
// - "type": "module": .js файлы считаются ES-модулями,
//   .cjs по-прежнему CommonJS, .mjs — ESM.
// Это позволяет использовать синтаксис import/export в .js файлах без переименования.
// В нашем случае, чтобы .js работал как ESM, в корневом package.json
// должно быть { "type": "module" }. Тогда можно было бы назвать файлы .js.