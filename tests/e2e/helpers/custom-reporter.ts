/**
 * Custom Playwright reporter that logs all test results to a single file
 */
import type { FullConfig, Suite, TestCase, TestResult, FullResult, Reporter } from '@playwright/test/reporter';
import logger from './logger';

export default class CustomReporter implements Reporter {
  private config: FullConfig | undefined;
  private startTime: number = 0;
  private testResults: Array<{
    title: string;
    status: string;
    duration: number;
    error?: string;
    project?: string;
  }> = [];

  onBegin(config: FullConfig, suite: Suite) {
    this.config = config;
    this.startTime = Date.now();
    logger.info('Test execution started', {
      totalTests: suite.allTests().length,
      projects: config.projects.map(p => p.name),
      workers: config.workers,
    });
  }

  onTestBegin(test: TestCase) {
    logger.info(`Test started: ${test.title}`, {
      project: test.titlePath()[0],
      file: test.location.file,
      line: test.location.line,
    });
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const testInfo = {
      title: test.title,
      status: result.status,
      duration: result.duration,
      project: test.titlePath()[0],
      error: undefined as string | undefined,
    };

    if (result.status === 'failed') {
      const errorMessages: string[] = [];
      
      for (const attachment of result.attachments) {
        if (attachment.name === 'stderr') {
          errorMessages.push(`STDERR: ${attachment.body}`);
        }
      }

      if (result.error) {
        errorMessages.push(`Error: ${result.error.message}`);
        if (result.error.stack) {
          errorMessages.push(`Stack: ${result.error.stack}`);
        }
      }

      // Log all failures
      for (const failure of result.errors) {
        if (failure.message) {
          errorMessages.push(`Failure: ${failure.message}`);
        }
        if (failure.stack) {
          errorMessages.push(`Stack: ${failure.stack}`);
        }
      }

      testInfo.error = errorMessages.join('\n');
      
      logger.error(`Test failed: ${test.title}`, {
        project: testInfo.project,
        status: result.status,
        duration: result.duration,
        error: testInfo.error,
        retryCount: result.retry,
      });
    } else if (result.status === 'passed') {
      logger.info(`Test passed: ${test.title}`, {
        project: testInfo.project,
        duration: result.duration,
      });
    } else if (result.status === 'skipped') {
      logger.warn(`Test skipped: ${test.title}`, {
        project: testInfo.project,
        reason: result.error?.message,
      });
    } else if (result.status === 'timedOut') {
      logger.error(`Test timed out: ${test.title}`, {
        project: testInfo.project,
        duration: result.duration,
        timeout: test.timeout,
      });
    }

    this.testResults.push(testInfo);
  }

  onEnd(result: FullResult) {
    const duration = Date.now() - this.startTime;
    const passed = this.testResults.filter(t => t.status === 'passed').length;
    const failed = this.testResults.filter(t => t.status === 'failed').length;
    const skipped = this.testResults.filter(t => t.status === 'skipped').length;
    const timedOut = this.testResults.filter(t => t.status === 'timedOut').length;

    // Write summary
    let summary = `\n${'='.repeat(80)}\n`;
    summary += `TEST EXECUTION SUMMARY\n`;
    summary += `${'='.repeat(80)}\n\n`;
    summary += `Total Tests: ${this.testResults.length}\n`;
    summary += `  ✅ Passed: ${passed}\n`;
    summary += `  ❌ Failed: ${failed}\n`;
    summary += `  ⏭️  Skipped: ${skipped}\n`;
    summary += `  ⏱️  Timed Out: ${timedOut}\n`;
    summary += `Duration: ${(duration / 1000).toFixed(2)}s\n`;
    summary += `Status: ${result.status}\n\n`;

    logger.info('Test execution completed', {
      totalTests: this.testResults.length,
      passed,
      failed,
      skipped,
      timedOut,
      duration: `${(duration / 1000).toFixed(2)}s`,
      status: result.status,
    });

    // Log all failures at the end
    const failures = this.testResults.filter(t => t.status === 'failed');
    if (failures.length > 0) {
      logger.error(`Total failures: ${failures.length}`, {
        failures: failures.map(f => ({
          title: f.title,
          project: f.project,
          error: f.error,
        })),
      });

      // Write detailed failure summary
      let failureSummary = `\n${'='.repeat(80)}\n`;
      failureSummary += `FAILED TESTS SUMMARY\n`;
      failureSummary += `${'='.repeat(80)}\n\n`;

      failures.forEach((failure, index) => {
        failureSummary += `${index + 1}. ${failure.title}\n`;
        failureSummary += `   Project: ${failure.project || 'unknown'}\n`;
        failureSummary += `   Duration: ${(failure.duration / 1000).toFixed(2)}s\n`;
        if (failure.error) {
          failureSummary += `   Error:\n`;
          failure.error.split('\n').forEach(line => {
            failureSummary += `     ${line}\n`;
          });
        }
        failureSummary += '\n';
      });

      failureSummary += `${'='.repeat(80)}\n`;
      logger.info('Failure summary written to log file');
    }
  }

  onError(error: Error) {
    logger.error('Reporter error', {
      error: error.message,
      stack: error.stack,
    });
  }
}

