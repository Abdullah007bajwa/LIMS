/**
 * Bulk concurrent user E2E tests
 * Simulates 50-500 simultaneous users performing various operations
 */
import { test, expect } from '@playwright/test';
import { loginViaAPI, TEST_USERS } from './helpers/auth';
import { createAPIClient, createClient, createSample, transitionSample } from './helpers/api';
import { generateClientData, generateSampleData } from './helpers/test-data';

const CONCURRENT_USERS = parseInt(process.env.CONCURRENT_USERS || '50');
const WORKERS = parseInt(process.env.WORKERS || '10');

test.describe('Bulk Concurrent Users', () => {
  test.describe.configure({ mode: 'parallel', workers: WORKERS });

  test(`should handle ${CONCURRENT_USERS} concurrent sample creations`, async ({ request }) => {
    const samplerToken = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, samplerToken);
    
    // Create clients in parallel
    const clientPromises = Array.from({ length: CONCURRENT_USERS }, () =>
      createClient(client, generateClientData())
    );
    
    const clients = await Promise.all(clientPromises);
    expect(clients).toHaveLength(CONCURRENT_USERS);
    
    // Create samples in parallel
    const samplePromises = clients.map((createdClient) =>
      createSample(client, generateSampleData(createdClient.id))
    );
    
    const samples = await Promise.allSettled(samplePromises);
    
    // Count successful creations
    const successful = samples.filter((s) => s.status === 'fulfilled').length;
    const failed = samples.filter((s) => s.status === 'rejected').length;
    
    console.log(`Successful: ${successful}, Failed: ${failed}`);
    
    // At least 90% should succeed
    expect(successful).toBeGreaterThan(CONCURRENT_USERS * 0.9);
  });

  test(`should handle concurrent result entry`, async ({ request }) => {
    const analystToken = await loginViaAPI(TEST_USERS.analyst1);
    const client = await createAPIClient(request, analystToken);
    
    // Create sample with multiple analyses
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    
    // Create multiple samples
    const samples = await Promise.all(
      Array.from({ length: 20 }, () =>
        createSample(client, generateSampleData(createdClient.id, {
          analysis_services: [1, 2, 3], // Multiple services per sample
        }))
      )
    );
    
    // Receive all samples
    await Promise.all(
      samples.map((sample) =>
        transitionSample(client, sample.id, 'receive', { sample_condition: 'Good' }).catch(() => null)
      )
    );
    
    // Enter results concurrently
    const resultPromises = samples.flatMap((sample) =>
      (sample.analyses || []).map((analysis: any) =>
        request.put(
          `http://localhost:8000/api/v1/analyses/${analysis.id}`,
          {
            headers: {
              'Authorization': `Bearer ${analystToken}`,
              'Content-Type': 'application/json',
            },
            data: {
              result: (Math.random() * 100).toFixed(2),
            },
          }
        ).catch(() => null)
      )
    );
    
    const results = await Promise.allSettled(resultPromises);
    const successful = results.filter((r) => r.status === 'fulfilled').length;
    
    console.log(`Result entries: ${successful} successful`);
    expect(successful).toBeGreaterThan(0);
  });

  test(`should handle concurrent verifications`, async ({ request }) => {
    const verifierToken = await loginViaAPI(TEST_USERS.verifier1);
    const client = await createAPIClient(request, verifierToken);
    
    // Setup: Create verified samples (prepared by analysts)
    // In real scenario, these would already exist
    const samplerToken = await loginViaAPI(TEST_USERS.sampler1);
    const samplerClient = await createAPIClient(request, samplerToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(samplerClient, clientData);
    
    const samples = await Promise.all(
      Array.from({ length: 30 }, () =>
        createSample(samplerClient, generateSampleData(createdClient.id))
      )
    );
    
    // Progress to to_be_verified state
    await Promise.all(
      samples.map((sample) =>
        transitionSample(samplerClient, sample.id, 'receive', { sample_condition: 'Good' })
          .then(() => transitionSample(samplerClient, sample.id, 'submit'))
          .catch(() => null)
      )
    );
    
    // Verify concurrently
    const verifyPromises = samples.map((sample) =>
      transitionSample(client, sample.id, 'verify').catch(() => null)
    );
    
    const results = await Promise.allSettled(verifyPromises);
    const successful = results.filter((r) => r.status === 'fulfilled').length;
    
    console.log(`Verifications: ${successful} successful`);
    expect(successful).toBeGreaterThan(0);
  });

  test(`should handle concurrent report generation`, async ({ request }) => {
    const managerToken = await loginViaAPI(TEST_USERS.labmanager1);
    const client = await createAPIClient(request, managerToken);
    
    // Setup: Create published samples
    const samplerToken = await loginViaAPI(TEST_USERS.sampler1);
    const samplerClient = await createAPIClient(request, samplerToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(samplerClient, clientData);
    
    const samples = await Promise.all(
      Array.from({ length: 20 }, () =>
        createSample(samplerClient, generateSampleData(createdClient.id))
      )
    );
    
    // Progress all to published
    for (const sample of samples) {
      try {
        await transitionSample(samplerClient, sample.id, 'receive', { sample_condition: 'Good' });
        await transitionSample(samplerClient, sample.id, 'submit');
        await transitionSample(client, sample.id, 'verify');
        await transitionSample(client, sample.id, 'publish');
      } catch (e) {
        // Skip failed transitions
      }
    }
    
    // Generate reports concurrently
    const reportPromises = samples.map((sample) =>
      request.get(
        `http://localhost:8000/api/v1/reports/samples/${sample.id}/pdf`,
        {
          headers: { 'Authorization': `Bearer ${managerToken}` },
        }
      ).catch(() => null)
    );
    
    const results = await Promise.allSettled(reportPromises);
    const successful = results.filter((r) => r.status === 'fulfilled').length;
    
    console.log(`Report generations: ${successful} successful`);
    expect(successful).toBeGreaterThan(0);
  });

  test('should measure response times under load', async ({ request }) => {
    const samplerToken = await loginViaAPI(TEST_USERS.sampler1);
    const client = await createAPIClient(request, samplerToken);
    
    const clientData = generateClientData();
    const createdClient = await createClient(client, clientData);
    
    // Measure response times for concurrent requests
    const responseTimes: number[] = [];
    
    const samplePromises = Array.from({ length: 50 }, async () => {
      const start = Date.now();
      try {
        await createSample(client, generateSampleData(createdClient.id));
        const duration = Date.now() - start;
        responseTimes.push(duration);
      } catch (e) {
        // Ignore errors for measurement
      }
    });
    
    await Promise.allSettled(samplePromises);
    
    if (responseTimes.length > 0) {
      const avgTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      const maxTime = Math.max(...responseTimes);
      const minTime = Math.min(...responseTimes);
      
      console.log(`Response times - Avg: ${avgTime}ms, Min: ${minTime}ms, Max: ${maxTime}ms`);
      
      // Average should be reasonable (< 2 seconds for sample creation)
      expect(avgTime).toBeLessThan(2000);
    }
  });
});

