
import { add } from './math.mjs';

console.log(add(2, 3)); // 5

// 1. Можно ли в .mjs файле использовать require?
// Ответ: Нет, в ESM глобального require не существует.
// Если попытаться вызвать require(), будет ошибка ReferenceError: require is not defined.
// Причина — модульная система ESM не создаёт такую глобальную функцию.
// Для загрузки CommonJS-модулей используется createRequire (см. комментарий в demo.cjs).
//
// 2. Можно ли в .cjs файле использовать import?
// Ответ: Статический import — нет (синтаксическая ошибка).
// Динамический import() — да, работает в CommonJS, возвращает Promise.
// Подробнее в demo.cjs.
//
// 3. Влияние "type": "module" в package.json:
// Ответ: Без этого поля файлы .js считаются CommonJS. Чтобы demo.mjs был обработан как ESM,
// расширение .mjs обязательно. Если бы стояло "type": "module", можно было бы 
// переименовать файл в demo.js и использовать import/export без .mjs.