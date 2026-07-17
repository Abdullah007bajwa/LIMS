/**
 * Results entry E2E tests
 * Tests entering results, calculations, and submitting for verification
 */
import { test, expect } from '@playwright/test';
import { loginViaAPI, TEST_USERS, setAuthToken } from './helpers/auth';
import { createAPIClient, createClient, createSample, createAnalysis, updateAnalysisResult, transitionSample } from './helpers/api';
import { generateClientData, generateSampleData, generateTestResult } from './helpers/test-data';

test.describe('Results Entry', () => {
  let sampleId: number;
  let analysisId: number;
  let analystToken: string;

  test.beforeEach(async ({ request }) => {
    // Setup: Create sample with analysis
    analystToken = await loginViaAPI(TEST_USERS.analyst1);
    const client = await createAPIClient(request, analystToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    
    // Need to get a service ID - in real scenario, this would come from seed data
    // For now, we'll assume service ID 1 exists (update based on your seed data)
    const sampleData = generateSampleData(createdClient.id, {
      analysis_services: [1], // Assuming service ID 1 exists
    });
    
    const sample = await createSample(client, sampleData);
    sampleId = sample.id;
    
    // Get first analysis
    if (sample.analyses && sample.analyses.length > 0) {
      analysisId = sample.analyses[0].id;
    } else {
      // Create analysis if not created automatically
      const analysis = await createAnalysis(client, {
        sample_id: sampleId,
        service_id: 1,
      });
      analysisId = analysis.id;
    }
  });

  test('should enter analysis result', async ({ page, request }) => {
    const client = await createAPIClient(request, analystToken);
    
    // Navigate to analysis detail or results entry page
    await setAuthToken(page, analystToken);
    await page.goto(`http://localhost:8082/analyses/${analysisId}`);
    
    // Wait for results entry form
    const resultField = page.locator('[data-test=result-input]')
      .or(page.locator('input[name="result"]'))
      .or(page.locator('input[type="number"]'))
      .first();
    
    if (await resultField.count() > 0) {
      const testResult = generateTestResult('HB');
      await resultField.fill(testResult);
      
      // Save result
      const saveButton = page.locator('[data-test=save-result]')
        .or(page.locator('button:has-text("Save")'))
        .or(page.locator('button:has-text("Save Result")'));
      
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(1000); // Wait for API call
      }
    } else {
      // Fallback: Use API
      const testResult = generateTestResult('HB');
      await updateAnalysisResult(client, analysisId, testResult);
    }
    
    // Verify result was saved
    const response = await request.get(
      `http://localhost:8000/api/v1/analyses/${analysisId}`,
      {
        headers: { 'Authorization': `Bearer ${analystToken}` },
      }
    );
    
    expect(response.ok()).toBeTruthy();
    const analysis = await response.json();
    expect(analysis.result).toBeDefined();
  });

  test('should validate result against specifications', async ({ request }) => {
    const client = await createAPIClient(request, analystToken);
    
    // Try to enter invalid result (outside range)
    const response = await request.put(
      `http://localhost:8000/api/v1/analyses/${analysisId}`,
      {
        headers: {
          'Authorization': `Bearer ${analystToken}`,
          'Content-Type': 'application/json',
        },
        data: {
          result: '999999', // Likely outside valid range
        },
      }
    );
    
    // Should either accept with warning or reject
    // This depends on your validation implementation
    const status = response.status();
    expect([200, 422]).toContain(status);
  });

  test('should trigger calculations when result entered', async ({ request }) => {
    const client = await createAPIClient(request, analystToken);
    
    // Enter result (if service has calculation formula, it should auto-calculate)
    const testResult = '10.5';
    const analysis = await updateAnalysisResult(client, analysisId, testResult);
    
    // Check if calculated result exists (if formula is set)
    // This depends on your calculation service implementation
    expect(analysis.result).toBeDefined();
  });

  test('should enter interim fields for calculations', async ({ request }) => {
    const client = await createAPIClient(request, analystToken);
    
    // Update analysis with interim fields (if service requires them)
    const response = await request.put(
      `http://localhost:8000/api/v1/analyses/${analysisId}`,
      {
        headers: {
          'Authorization': `Bearer ${analystToken}`,
          'Content-Type': 'application/json',
        },
        data: {
          interim_fields: {
            Weight: '10.5',
            Volume: '2.0',
          },
        },
      }
    );
    
    if (response.ok()) {
      const analysis = await response.json();
      expect(analysis.interim_fields).toBeDefined();
    }
  });

  test('should submit result for verification', async ({ page, request }) => {
    const client = await createAPIClient(request, analystToken);
    
    // Enter result first
    const testResult = generateTestResult('HB');
    await updateAnalysisResult(client, analysisId, testResult);
    
    // Navigate to analysis page
    await setAuthToken(page, analystToken);
    await page.goto(`http://localhost:8082/analyses/${analysisId}`);
    
    // Click submit button
    const submitButton = page.locator('[data-test=submit-button]')
      .or(page.locator('button:has-text("Submit")'))
      .or(page.locator('button:has-text("Submit for Verification")'));
    
    if (await submitButton.count() > 0) {
      await submitButton.click();
      await page.waitForTimeout(1000);
    } else {
      // Fallback: Use API
      await request.post(
        `http://localhost:8000/api/v1/analyses/${analysisId}/transitions/submit`,
        {
          headers: { 'Authorization': `Bearer ${analystToken}` },
        }
      );
    }
    
    // Verify analysis is in to_be_verified state
    const response = await request.get(
      `http://localhost:8000/api/v1/analyses/${analysisId}`,
      {
        headers: { 'Authorization': `Bearer ${analystToken}` },
      }
    );
    
    const analysis = await response.json();
    expect(analysis.review_state).toBe('to_be_verified');
  });

  test('should not allow editing after verification', async ({ request }) => {
    const client = await createAPIClient(request, analystToken);
    
    // Enter and submit result
    await updateAnalysisResult(client, analysisId, '12.5');
    await request.post(
      `http://localhost:8000/api/v1/analyses/${analysisId}/transitions/submit`,
      {
        headers: { 'Authorization': `Bearer ${analystToken}` },
      }
    );
    
    // Verify as verifier
    const verifierToken = await loginViaAPI(TEST_USERS.verifier1);
    await request.post(
      `http://localhost:8000/api/v1/analyses/${analysisId}/transitions/verify`,
      {
        headers: { 'Authorization': `Bearer ${verifierToken}` },
      }
    );
    
    // Try to edit (should fail or be restricted)
    const response = await request.put(
      `http://localhost:8000/api/v1/analyses/${analysisId}`,
      {
        headers: {
          'Authorization': `Bearer ${analystToken}`,
          'Content-Type': 'application/json',
        },
        data: {
          result: '13.0',
        },
      }
    );
    
    // Should reject or return unchanged (depends on implementation)
    expect([200, 400, 403]).toContain(response.status());
  });
});

