import * as fs from 'fs';
import * as path from 'path';

const LOG_DIR = path.join(__dirname, '..', 'test-logs');

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'ERROR' | 'WARN' | 'DEBUG';
  message: string;
  data?: any;
}

class TestLogger {
  private logFile: string | null = null;
  private entries: LogEntry[] = [];
  private initialized: boolean = false;

  // Initialize logger with shared log file (called once per test run in globalSetup)
  initialize(logFile: string) {
    this.logFile = logFile;
    
    // Initialize log file with header (only write if file doesn't exist)
    // Use try-catch with existsSync check to handle race conditions between workers
    if (!fs.existsSync(logFile)) {
      try {
        // Create file and write header atomically
        const header = `\n${'='.repeat(80)}\nTest Run Started: ${new Date().toISOString()}\n${'='.repeat(80)}\n\n`;
        fs.writeFileSync(logFile, header, 'utf8');
      } catch (error: any) {
        // File might have been created by another worker, that's fine
        if (error.code !== 'EEXIST') {
          console.error('Failed to create log file:', error);
        }
      }
    }
    
    this.initialized = true;
  }

  // Get or create log file (for backward compatibility)
  private getLogFile(): string {
    if (!this.logFile) {
      // Fallback: create a log file if not initialized (shouldn't happen)
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      this.logFile = path.join(LOG_DIR, `test-run-${timestamp}.log`);
      if (!fs.existsSync(this.logFile)) {
        this.writeToFile(`\n${'='.repeat(80)}\n`);
        this.writeToFile(`Test Run Started: ${new Date().toISOString()}\n`);
        this.writeToFile(`${'='.repeat(80)}\n\n`);
      }
    }
    return this.logFile;
  }

  private writeToFile(message: string) {
    if (!this.initialized && !this.logFile) {
      // Not initialized yet, skip file write but allow console output
      return;
    }
    
    try {
      const logFile = this.getLogFile();
      // Use append mode so multiple workers can write safely
      fs.appendFileSync(logFile, message, 'utf8');
    } catch (error) {
      // Fallback to console if file write fails
      console.error('Failed to write to log file:', error);
    }
  }

  private formatEntry(entry: LogEntry): string {
    let output = `[${entry.timestamp}] [${entry.level}] ${entry.message}\n`;
    if (entry.data) {
      output += `  Data: ${JSON.stringify(entry.data, null, 2)}\n`;
    }
    return output;
  }

  info(message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      data,
    };
    this.entries.push(entry);
    this.writeToFile(this.formatEntry(entry));
    console.log(`[${entry.timestamp}] [INFO]`, message, data || '');
  }

  error(message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      message,
      data,
    };
    this.entries.push(entry);
    this.writeToFile(this.formatEntry(entry));
    console.error(`[${entry.timestamp}] [ERROR]`, message, data || '');
  }

  warn(message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'WARN',
      message,
      data,
    };
    this.entries.push(entry);
    this.writeToFile(this.formatEntry(entry));
    console.warn(`[${entry.timestamp}] [WARN]`, message, data || '');
  }

  debug(message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'DEBUG',
      message,
      data,
    };
    this.entries.push(entry);
    this.writeToFile(this.formatEntry(entry));
  }

  // Log API request/response
  apiRequest(method: string, url: string, status: number, requestData?: any, responseData?: any, error?: string) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: status >= 400 ? 'ERROR' : 'INFO',
      message: `${method} ${url} - ${status}`,
      data: {
        method,
        url,
        status,
        requestData,
        responseData,
        error,
      },
    };
    this.entries.push(entry);
    
    let output = `[${entry.timestamp}] [${entry.level}] API Request: ${method} ${url}\n`;
    output += `  Status: ${status}\n`;
    if (requestData) {
      output += `  Request Data: ${JSON.stringify(requestData, null, 2)}\n`;
    }
    if (responseData) {
      output += `  Response: ${JSON.stringify(responseData, null, 2)}\n`;
    }
    if (error) {
      output += `  Error: ${error}\n`;
    }
    output += '\n';
    
    this.writeToFile(output);
    
    if (status >= 400) {
      console.error(output);
    }
  }

  // Generate summary report
  generateSummary() {
    const errors = this.entries.filter(e => e.level === 'ERROR');
    const warnings = this.entries.filter(e => e.level === 'WARN');
    const info = this.entries.filter(e => e.level === 'INFO');

    let summary = `\n${'='.repeat(80)}\n`;
    summary += `Test Run Summary\n`;
    summary += `${'='.repeat(80)}\n\n`;
    summary += `Total Log Entries: ${this.entries.length}\n`;
    summary += `  - INFO: ${info.length}\n`;
    summary += `  - WARN: ${warnings.length}\n`;
    summary += `  - ERROR: ${errors.length}\n\n`;

    if (errors.length > 0) {
      summary += `Errors Summary:\n`;
      summary += `${'-'.repeat(80)}\n`;
      errors.forEach((error, index) => {
        summary += `${index + 1}. ${error.message}\n`;
        if (error.data) {
          summary += `   Data: ${JSON.stringify(error.data, null, 2)}\n`;
        }
      });
      summary += '\n';
    }

    summary += `${'='.repeat(80)}\n`;
    summary += `Test Run Completed: ${new Date().toISOString()}\n`;
    summary += `${'='.repeat(80)}\n\n`;

    this.writeToFile(summary);
    return summary;
  }

  getLogFilePath(): string {
    return this.getLogFile();
  }

  isInitialized(): boolean {
    return this.initialized && this.logFile !== null;
  }

  getAllEntries(): LogEntry[] {
    return this.entries;
  }
}

// Export singleton instance (initialized in globalSetup)
export const logger = new TestLogger();
export default logger;

