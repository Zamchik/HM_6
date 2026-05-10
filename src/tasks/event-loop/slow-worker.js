const { parentPort, workerData } = require('worker_threads');

function computeSum(limit) {
  let sum = 0;
  for (let i = 1; i <= limit; i++) {
    sum += i;
  }
  return sum;
}

const result = computeSum(workerData.limit);

parentPort.postMessage(result);