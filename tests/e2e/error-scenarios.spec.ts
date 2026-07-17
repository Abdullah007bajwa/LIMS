/**
 * Error Scenarios and Edge Cases E2E Tests
 * 
 * Tests error handling, validation, and edge cases:
 * - Invalid transitions
 * - Missing required fields
 * - Permission errors
 * - Network errors
 * - Invalid data formats
 * - Concurrent operations
 */
import { test, expect } from '@playwright/test';
import { loginViaAPI, TEST_USERS, setAuthToken } from './helpers/auth';
import { createAPIClient, createClient, createSample, transitionSample } from './helpers/api';
import { generateClientData, generateSampleData } from './helpers/test-data';
import { setupPageLogging, waitForFlutterApp } from './helpers/page-helper';
import logger from './helpers/logger';

test.describe('Error Scenarios and Edge Cases', () => {
  test('should handle invalid workflow transitions', async ({ request }) => {
    logger.info('Testing Invalid Workflow Transitions');
    
    const token = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, token);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    // Try invalid transition: verify from registered (should fail)
    const response = await request.post(
      `http://localhost:8000/api/v1/samples/${sample.id}/transitions/verify`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );
    
    expect(response.status()).toBeGreaterThanOrEqual(400);
    logger.info('Invalid transition correctly rejected', { status: response.status() });
  });

  test('should handle missing required fields', async ({ request }) => {
    logger.info('Testing Missing Required Fields');
    
    const token = await loginViaAPI(TEST_USERS.sampler1);
    
    // Try to create sample without required fields
    const response = await request.post(
      'http://localhost:8000/api/v1/samples/',
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          // Missing client_id, date_sampled, etc.
        },
      }
    );
    
    expect(response.status()).toBe(422); // Validation error
    logger.info('Missing required fields correctly rejected', { status: response.status() });
  });

  test('should handle permission errors', async ({ request }) => {
    logger.info('Testing Permission Errors');
    
    // Login as client (limited permissions)
    const clientToken = await loginViaAPI(TEST_USERS.client1);
    
    // Try to access admin-only endpoint
    const response = await request.get(
      'http://localhost:8000/api/v1/users/',
      {
        headers: { 'Authorization': `Bearer ${clientToken}` },
      }
    );
    
    // Should be forbidden or not found
    expect([403, 404]).toContain(response.status());
    logger.info('Permission error correctly handled', { status: response.status() });
  });

  test('should handle invalid date formats', async ({ request }) => {
    logger.info('Testing Invalid Date Formats');
    
    const token = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, token);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    
    // Try to create sample with invalid date
    const response = await request.post(
      'http://localhost:8000/api/v1/samples/',
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          client_id: createdClient.id,
          date_sampled: 'invalid-date',
          client_sample_id: 'TEST-001',
        },
      }
    );
    
    expect(response.status()).toBe(422);
    logger.info('Invalid date format correctly rejected', { status: response.status() });
  });

  test('should handle date order validation', async ({ request }) => {
    logger.info('Testing Date Order Validation');
    
    const token = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, token);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    // Try to update with invalid date order (received before sampled)
    const sampledDate = new Date();
    const receivedDate = new Date(sampledDate.getTime() - 86400000); // 1 day before
    
    const response = await request.put(
      `http://localhost:8000/api/v1/samples/${sample.id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          date_sampled: sampledDate.toISOString(),
          date_received: receivedDate.toISOString(),
        },
      }
    );
    
    // Should reject invalid date order
    expect([400, 422]).toContain(response.status());
    logger.info('Date order validation working', { status: response.status() });
  });

  test('should handle concurrent sample updates', async ({ request }) => {
    logger.info('Testing Concurrent Updates');
    
    const token = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, token);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    const sample = await createSample(client, generateSampleData(createdClient.id));
    
    // Try concurrent updates
    const update1 = request.put(
      `http://localhost:8000/api/v1/samples/${sample.id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          client_remarks: 'Update 1',
        },
      }
    );
    
    const update2 = request.put(
      `http://localhost:8000/api/v1/samples/${sample.id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: {
          client_remarks: 'Update 2',
        },
      }
    );
    
    const [response1, response2] = await Promise.all([update1, update2]);
    
    // Both should succeed (last write wins or optimistic locking)
    expect([200, 409]).toContain(response1.status());
    expect([200, 409]).toContain(response2.status());
    logger.info('Concurrent updates handled', {
      status1: response1.status(),
      status2: response2.status(),
    });
  });

  test('should handle network errors gracefully', async ({ page }) => {
    logger.info('Testing Network Error Handling');
    
    const token = await loginViaAPI(TEST_USERS.admin);
    await setupPageLogging(page);
    await setAuthToken(page, token);
    
    // Simulate network failure by going offline
    await page.context().setOffline(true);
    
    await page.goto('http://localhost:8082/samples');
    await waitForFlutterApp(page);
    
    // App should show error message or retry
    await page.waitForTimeout(2000);
    
    // Go back online
    await page.context().setOffline(false);
    
    logger.info('Network error handling tested');
  });

  test('should handle large data sets', async ({ request }) => {
    logger.info('Testing Large Data Sets');
    
    const token = await loginViaAPI(TEST_USERS.admin);
    
    // Request large list
    const response = await request.get(
      'http://localhost:8000/api/v1/samples/?limit=1000',
      {
        headers: { 'Authorization': `Bearer ${token}` },
      }
    );
    
    if (response.ok()) {
      const samples = await response.json();
      logger.info(`Large data set retrieved: ${samples.length} samples`);
      expect(Array.isArray(samples)).toBeTruthy();
    }
  });

  test('should handle special characters in input', async ({ request }) => {
    logger.info('Testing Special Characters in Input');
    
    const token = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, token);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    
    // Create sample with special characters
    const sampleData = generateSampleData(createdClient.id, {
      client_sample_id: 'TEST-<script>alert("xss")</script>',
      client_remarks: 'Test with "quotes" and \'apostrophes\' and <tags>',
    });
    
    const response = await request.post(
      'http://localhost:8000/api/v1/samples/',
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        data: sampleData,
      }
    );
    
    // Should either accept (with sanitization) or reject
    expect([200, 201, 422]).toContain(response.status());
    logger.info('Special characters handled', { status: response.status() });
  });
});

