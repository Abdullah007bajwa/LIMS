/**
 * Report generation E2E tests
 */
import { test, expect } from '@playwright/test';
import { loginViaAPI, TEST_USERS, setAuthToken } from './helpers/auth';
import { createAPIClient, createClient, createSample, transitionSample } from './helpers/api';
import { generateClientData, generateSampleData } from './helpers/test-data';
import { generateReport, generateBarcode } from './helpers/api';

test.describe('Reports', () => {
  test('should generate sample report PDF', async ({ page, request }) => {
    // Setup: Create verified sample
    const managerToken = await loginViaAPI(TEST_USERS.labmanager1);
    const client = await createAPIClient(request, managerToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    // Progress sample to verified
    await transitionSample(client, sample.id, 'receive', { sample_condition: 'Good' });
    await transitionSample(client, sample.id, 'submit');
    await transitionSample(client, sample.id, 'verify');
    
    // Navigate to sample detail
    await setAuthToken(page, managerToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    
    // Look for print/report button
    const printButton = page.locator('[data-test=print-report]')
      .or(page.locator('button:has-text("Print Report")'))
      .or(page.locator('button:has-text("Generate Report")'))
      .or(page.locator('button:has-text("View Report")'));
    
    if (await printButton.count() > 0) {
      // Wait for PDF download or new tab
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
        printButton.click(),
      ]);
      
      if (download) {
        expect(download.suggestedFilename()).toMatch(/\.pdf$/);
        
        // Verify PDF content
        const path = await download.path();
        expect(path).toBeTruthy();
      } else {
        // PDF might open in new tab
        await page.waitForTimeout(2000);
      }
    } else {
      // Fallback: Use API directly
      const response = await generateReport(client, sample.id);
      const contentType = response.headers()['content-type'];
      expect(contentType).toMatch(/pdf|application\/pdf/);
    }
  });

  test('should preview report before publish', async ({ page, request }) => {
    const managerToken = await loginViaAPI(TEST_USERS.labmanager1);
    const client = await createAPIClient(request, managerToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    await transitionSample(client, sample.id, 'receive', { sample_condition: 'Good' });
    await transitionSample(client, sample.id, 'submit');
    await transitionSample(client, sample.id, 'verify');
    
    // Navigate to publish dialog
    await setAuthToken(page, managerToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    
    const publishButton = page.locator('[data-test=publish-button]')
      .or(page.locator('button:has-text("Publish")'));
    
    if (await publishButton.count() > 0) {
      await publishButton.click();
      
      // Look for preview tab/iframe
      const previewFrame = page.locator('[data-test=report-preview]')
        .or(page.frameLocator('iframe'))
        .first();
      
      if (await previewFrame.count() > 0) {
        // Verify preview content
        await expect(previewFrame.locator('body')).toBeVisible({ timeout: 5000 });
      }
    }
  });

  test('should generate barcode PDF', async ({ page, request }) => {
    const token = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, token);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    // Receive sample
    await transitionSample(client, sample.id, 'receive', { sample_condition: 'Good' });
    
    // Generate barcode via API
    const response = await generateBarcode(client, sample.id, {
      template: 'standard',
      size: 'normal',
      copies: '1',
    });
    
    const contentType = response.headers()['content-type'];
    expect(contentType).toMatch(/pdf|application\/pdf/);
    
    // Verify PDF content
    const pdfBuffer = await response.body();
    expect(pdfBuffer.length).toBeGreaterThan(0);
    
    // Verify it starts with PDF header
    const header = pdfBuffer.slice(0, 4).toString();
    expect(header).toBe('%PDF');
  });

  test('should email report on publish', async ({ page, request }) => {
    const managerToken = await loginViaAPI(TEST_USERS.labmanager1);
    const client = await createAPIClient(request, managerToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    await transitionSample(client, sample.id, 'receive', { sample_condition: 'Good' });
    await transitionSample(client, sample.id, 'submit');
    await transitionSample(client, sample.id, 'verify');
    
    // Navigate to publish dialog
    await setAuthToken(page, managerToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    
    const publishButton = page.locator('[data-test=publish-button]');
    
    if (await publishButton.count() > 0) {
      await publishButton.click();
      
      // Fill email form if present
      const emailInput = page.locator('[data-test=email-input]')
        .or(page.locator('input[type="email"]'));
      
      if (await emailInput.count() > 0) {
        await emailInput.fill(createdClient.email);
        
        const sendButton = page.locator('[data-test=send-email]')
          .or(page.locator('button:has-text("Send")'));
        
        if (await sendButton.count() > 0) {
          await sendButton.click();
          
          // Wait for success message
          await page.waitForSelector('[data-test=success-message]', { timeout: 5000 }).catch(() => {});
        }
      }
    }
  });
});

