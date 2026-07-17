import logger from './logger';

async function globalTeardown() {
  const summary = logger.generateSummary();
  console.log('\n' + summary);
  console.log(`\nFull test logs saved to: ${logger.getLogFilePath()}\n`);
}

export default globalTeardown;

