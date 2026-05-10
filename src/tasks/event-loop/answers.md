# Предсказанный порядок вывода (task1-order-prediction.js)

1. 1: sync start
2. 12: sync end
3. 6: nextTick
4. 4: promise.then 1
5. 5: promise.then 2
6. 2: setTimeout 0
7. 3: setImmediate
8. 7: readFile callback
9. 11: inner nextTick
10. 10: inner promise
11. 9: inner setImmediate
12. 8: inner setTimeout 0

# Объяснение порядка выполнения

Код содержит синхронные вызовы, макрозадачи (**setTimeout**, **setImmediate**, колбэк **fs.readFile**) и микрозадачи (**process.nextTick**, **Promise.then**).  
В основе лежит Event Loop, состоящий из фаз: **timers**, **pending callbacks**, **idle/prepare**, **poll**, **check**, **close callbacks**.  
После каждой фазы (и после завершения каждой макрозадачи) выполняются **все накопленные микрозадачи**, причём **process.nextTick** всегда приоритетнее **Promise.then**.

## Пошаговый разбор

1. **Синхронный код**  
   Выполняется сразу: `console.log("1: sync start")`, затем `console.log("12: sync end")`.  
   Макро‑ и микрозадачи только планируются, но не исполняются.

2. **Первая очистка микрозадач** (до входа в Event Loop)  
   После синхронного скрипта Node.js проверяет очередь микрозадач:  
   - Сначала все `process.nextTick`. Выводится **6: nextTick**.  
   - Затем все `Promise.then`. Выводятся **4: promise.then 1** и **5: promise.then 2**.  

3. **Фаза Timers**  
   Выполняется макрозадача `setTimeout(0)`. Если таймер уже истёк (задержка 0 мс), колбэк вызывается немедленно.  
   Выводится **2: setTimeout 0**.  
   Новых микрозадач нет.

4. **Фаза Poll и Check**  
   После timers идут pending callbacks, idle/prepare, и затем poll.  
   В poll‑фазе Event Loop ожидает новые I/O‑события. `fs.readFile` ещё не завершён, поэтому poll не блокируется и сразу переходит в check‑фазу, где исполняется колбэк `setImmediate`.  
   Выводится **3: setImmediate**.  
   Снова микрозадач нет.

5. **Возврат в Poll (колбэк readFile)**  
   Когда чтение файла заканчивается, его колбэк помещается в очередь poll.  
   При следующем обороте цикла он исполняется.  
   Синхронная часть колбэка: `console.log("7: readFile callback")` → **7: readFile callback**.  
   Внутри колбэка планируются новые вызовы:  
   - `setTimeout(0)` (macrotask, фаза timers)  
   - `setImmediate(...)` (macrotask, фаза check)  
   - `Promise.resolve().then(...)` (microtask)  
   - `process.nextTick(...)` (microtask с высшим приоритетом)

6. **Очистка микрозадач после poll‑колбэка**  
   Как только макрозадача (колбэк `readFile`) завершена, выполняются все накопившиеся микрозадачи.  
   Порядок: сначала **11: inner nextTick**, затем **10: inner promise**.  

7. **Check‑фаза (после микротасок)**  
   Выполняется `setImmediate`, запланированный внутри `readFile`.  
   Вывод **9: inner setImmediate**.

8. **Фаза Timers (снова)**  
   Оставшийся `setTimeout(0)` из колбэка `readFile` выполнятся в следующей фазе timers.  
   Вывод **8: inner setTimeout 0**.

## Почему именно такой порядок в общем потоке (2 перед 3)?

В основном коде `setTimeout(0)` и `setImmediate` конкурируют:  
- `setTimeout` попадает в фазу **timers** и, если задержка истекла, выполняется сразу.  
- `setImmediate` ждёт фазы **check**, которая наступает после poll.  

На практике при запуске без I/O‑колбэков таймер почти всегда срабатывает первым, но строгой гарантии нет. В данном примере из‑за отсутствия длительных операций `setTimeout 0` успевает выполниться раньше, чем Event Loop дойдёт до check. Поэтому порядок `2 → 3` наиболее типичен и предсказуем.