import { FullConfig } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import logger from './logger';

async function globalSetup(config: FullConfig) {
  // Create ONE log file per test run (shared by all workers)
  const logDir = path.join(__dirname, '..', 'test-logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const logFile = path.join(logDir, `test-run-${timestamp}.log`);
  
  // Initialize logger with shared log file
  logger.initialize(logFile);
  
  logger.info('Starting E2E Test Suite', {
    projects: config.projects.map(p => p.name),
    workers: config.workers,
    logFile: logFile,
  });
}

export default globalSetup;

