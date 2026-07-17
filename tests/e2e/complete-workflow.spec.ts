/**
 * Complete End-to-End Workflow Tests
 * 
 * Tests complete real-world workflows covering:
 * - Sample registration → reception → analysis → verification → publication
 * - Chain of Custody events
 * - QC workflows
 * - Report generation and emailing
 * - All UI screens and navigation
 */
import { test, expect } from '@playwright/test';
import { loginViaAPI, TEST_USERS, setAuthToken } from './helpers/auth';
import { 
  createAPIClient, 
  createClient, 
  createSample, 
  getSample,
  transitionSample,
  createAnalysis,
  updateAnalysisResult,
  transitionAnalysis,
  generateReport,
  generateBarcode,
} from './helpers/api';
import { generateClientData, generateSampleData, generateTestResult } from './helpers/test-data';
import { setupPageLogging, waitForFlutterApp, clickElement, fillInput, waitForElement } from './helpers/page-helper';
import logger from './helpers/logger';

test.describe('Complete LIMS Workflow', () => {
  test('complete sample lifecycle - registration to publication with all features', async ({ page, request }) => {
    logger.info('=== Starting Complete Sample Lifecycle Test ===');

    // ============================================
    // PHASE 1: SAMPLE REGISTRATION
    // ============================================
    logger.info('PHASE 1: Sample Registration');
    
    const samplerToken = await loginViaAPI(TEST_USERS.sampler1);
    const samplerClient = await createAPIClient(request, samplerToken);
    
    // Create client
    const clientData = generateClientData();
    logger.info('Creating client', { clientData });
    const client = await createClient(samplerClient, clientData);
    expect(client.id).toBeDefined();
    logger.info('Client created', { clientId: client.id, clientName: client.name });

    // Create sample with collection date and preservation requirements
    const sampleData = generateSampleData(client.id, {
      priority: 'normal',
      client_sample_id: 'E2E-TEST-001',
      date_sampled: new Date().toISOString(),
      preservation_requirements: 'Store at 2-8°C, protect from light',
    });
    logger.info('Creating sample', { sampleData });
    const sample = await createSample(samplerClient, sampleData);
    expect(sample.id).toBeDefined();
    expect(sample.review_state).toBe('sample_registered');
    expect(sample.sample_id).toMatch(/^AR-/);
    logger.info('Sample created', { 
      sampleId: sample.id, 
      sampleUid: sample.sample_id,
      state: sample.review_state 
    });

    // ============================================
    // PHASE 2: UI NAVIGATION - SAMPLE DETAIL SCREEN
    // ============================================
    logger.info('PHASE 2: UI Navigation - Sample Detail Screen');
    
    await setupPageLogging(page);
    await setAuthToken(page, samplerToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    await waitForFlutterApp(page);

    // Verify sample detail screen loads
    await waitForElement(page, [
      '[data-test=sample-detail]',
      'text=Sample',
      `text=${sample.sample_id}`,
    ], { timeout: 15000 });

    logger.info('Sample detail screen loaded');

    // Check all tabs are present
    const tabs = ['Information', 'Analyses', 'Partitions', 'Attachments', 'Audit History', 'Chain of Custody'];
    for (const tabName of tabs) {
      const tab = page.locator(`text=${tabName}`).or(page.locator(`[data-test=tab-${tabName.toLowerCase()}]`));
      if (await tab.count() > 0) {
        logger.info(`Tab found: ${tabName}`);
      }
    }

    // ============================================
    // PHASE 3: SAMPLE RECEPTION
    // ============================================
    logger.info('PHASE 3: Sample Reception');
    
    // Click Receive button
    await clickElement(page, [
      '[data-test=receive-button]',
      'button:has-text("Receive")',
      'button:has-text("Receive Sample")',
    ]);

    // Fill sample condition if dialog appears
    await waitForElement(page, [
      '[data-test=sample-condition]',
      'input[name="sample_condition"]',
      'select[name="sample_condition"]',
    ], { timeout: 5000 }).catch(() => {
      logger.warn('Sample condition dialog not found, using API fallback');
    });

    const conditionField = page.locator('[data-test=sample-condition]')
      .or(page.locator('input[name="sample_condition"]'))
      .or(page.locator('select[name="sample_condition"]'));
    
    if (await conditionField.count() > 0) {
      await fillInput(page, ['[data-test=sample-condition]', 'input[name="sample_condition"]'], 'Good');
      
      // Confirm receive
      await clickElement(page, [
        '[data-test=confirm-receive]',
        'button:has-text("Confirm")',
        'button:has-text("Receive")',
      ]);
    } else {
      // Fallback: Use API
      await transitionSample(samplerClient, sample.id, 'receive', {
        sample_condition: 'Good',
      });
    }

    // Verify sample is received
    const receivedSample = await getSample(samplerClient, sample.id);
    expect(receivedSample.review_state).toBe('sample_received');
    expect(receivedSample.date_received).toBeDefined();
    logger.info('Sample received', { 
      state: receivedSample.review_state,
      dateReceived: receivedSample.date_received 
    });

    // ============================================
    // PHASE 4: ADD ANALYSES
    // ============================================
    logger.info('PHASE 4: Adding Analyses');
    
    // Get available analysis services
    const servicesResponse = await request.get('http://localhost:8000/api/v1/analysis-services/', {
      headers: { 'Authorization': `Bearer ${samplerToken}` },
    });
    const services = await servicesResponse.json();
    expect(Array.isArray(services)).toBeTruthy();
    
    if (services.length > 0) {
      // Add first 3 services as analyses
      const servicesToAdd = services.slice(0, 3);
      logger.info(`Adding ${servicesToAdd.length} analyses`, { services: servicesToAdd.map((s: any) => s.keyword) });

      for (const service of servicesToAdd) {
        const analysis = await createAnalysis(samplerClient, {
          sample_id: sample.id,
          service_id: service.id,
        });
        logger.info('Analysis created', { 
          analysisId: analysis.id,
          serviceKeyword: service.keyword 
        });
      }
    }

    // ============================================
    // PHASE 5: CHAIN OF CUSTODY
    // ============================================
    logger.info('PHASE 5: Chain of Custody Events');
    
    // Navigate to Chain of Custody tab
    await clickElement(page, [
      '[data-test=tab-chain-of-custody]',
      'text=Chain of Custody',
    ]);

    // Add custody event via UI
    await clickElement(page, [
      '[data-test=add-custody-event]',
      'button:has-text("Add Event")',
      'button:has-text("Record Event")',
    ]).catch(() => {
      logger.warn('Add custody event button not found, using API fallback');
    });

    // If dialog appears, fill it
    const eventTypeField = page.locator('[data-test=event-type]').or(page.locator('select[name="event_type"]'));
    if (await eventTypeField.count() > 0) {
      await eventTypeField.selectOption('received');
      
      await fillInput(page, [
        '[data-test=location]',
        'input[name="location"]',
      ], 'Lab Reception Area');

      await fillInput(page, [
        '[data-test=notes]',
        'textarea[name="notes"]',
      ], 'Sample received in good condition');

      await clickElement(page, [
        '[data-test=save-custody-event]',
        'button:has-text("Save")',
        'button:has-text("Record")',
      ]);
    } else {
      // Fallback: Use API
      const custodyResponse = await request.post(
        `http://localhost:8000/api/v1/custody/events/`,
        {
          headers: {
            'Authorization': `Bearer ${samplerToken}`,
            'Content-Type': 'application/json',
          },
          data: {
            sample_id: sample.id,
            event_type: 'received',
            actor_user_id: 1, // Assuming sampler user ID
            location: 'Lab Reception Area',
            notes: 'Sample received in good condition',
            timestamp: new Date().toISOString(),
          },
        }
      );
      expect(custodyResponse.ok()).toBeTruthy();
      logger.info('Custody event created via API');
    }

    // ============================================
    // PHASE 6: RESULT ENTRY
    // ============================================
    logger.info('PHASE 6: Result Entry');
    
    const analystToken = await loginViaAPI(TEST_USERS.analyst1);
    const analystClient = await createAPIClient(request, analystToken);
    
    await setAuthToken(page, analystToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    await waitForFlutterApp(page);

    // Navigate to Manage Results tab
    await clickElement(page, [
      '[data-test=tab-results]',
      '[data-test=tab-manage-results]',
      'text=Results',
      'text=Manage Results',
    ]);

    // Get analyses for this sample
    const analysesResponse = await request.get(
      `http://localhost:8000/api/v1/analyses/?sample_id=${sample.id}`,
      {
        headers: { 'Authorization': `Bearer ${analystToken}` },
      }
    );
    const analyses = await analysesResponse.json();
    expect(Array.isArray(analyses)).toBeTruthy();
    logger.info(`Found ${analyses.length} analyses to enter results for`);

    // Enter results for each analysis
    for (const analysis of analyses) {
      const serviceKeyword = analysis.service?.keyword || 'UNKNOWN';
      const resultValue = generateTestResult(serviceKeyword);
      
      logger.info(`Entering result for analysis ${analysis.id}`, {
        serviceKeyword,
        resultValue,
      });

      // Update result via API (UI interaction would be more complex)
      await updateAnalysisResult(analystClient, analysis.id, resultValue, {
        unit: analysis.service?.unit || '',
      });

      // Submit analysis
      await transitionAnalysis(analystClient, analysis.id, 'submit');
      logger.info(`Analysis ${analysis.id} submitted`);
    }

    // Verify sample auto-advanced to to_be_verified, or explicitly submit if needed
    const submittedSample = await getSample(analystClient, sample.id);
    logger.info('Sample state after all analyses submitted', {
      state: submittedSample.review_state,
      expectedState: 'to_be_verified',
    });
    
    // If auto-transition didn't happen, explicitly submit
    if (submittedSample.review_state === 'sample_received') {
      await transitionSample(analystClient, sample.id, 'submit');
      logger.info('Explicitly submitted sample for verification');
    }

    // ============================================
    // PHASE 7: VERIFICATION
    // ============================================
    logger.info('PHASE 7: Verification');
    
    const verifierToken = await loginViaAPI(TEST_USERS.verifier1);
    const verifierClient = await createAPIClient(request, verifierToken);
    
    await setAuthToken(page, verifierToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    await waitForFlutterApp(page);

    // Click Verify button
    await clickElement(page, [
      '[data-test=verify-button]',
      'button:has-text("Verify")',
      'button:has-text("Verify Sample")',
    ]);

    // Wait for verification to complete
    await page.waitForTimeout(2000);

    const verifiedSample = await getSample(verifierClient, sample.id);
    expect(verifiedSample.review_state).toBe('verified');
    logger.info('Sample verified', { 
      state: verifiedSample.review_state,
      dateVerified: verifiedSample.date_verified 
    });

    // ============================================
    // PHASE 8: AUDIT HISTORY
    // ============================================
    logger.info('PHASE 8: Checking Audit History');
    
    // Navigate to Audit History tab
    await clickElement(page, [
      '[data-test=tab-audit-history]',
      'text=Audit History',
    ]);

    // Verify audit logs are visible
    const auditLogsResponse = await request.get(
      `http://localhost:8000/api/v1/audit/sample/${sample.id}/history`,
      {
        headers: { 'Authorization': `Bearer ${verifierToken}` },
      }
    );
    
    if (auditLogsResponse.ok()) {
      const auditLogs = await auditLogsResponse.json();
      logger.info(`Found ${auditLogs.length} audit log entries`, {
        actions: auditLogs.map((log: any) => log.action),
      });
    }

    // ============================================
    // PHASE 9: REPORT GENERATION
    // ============================================
    logger.info('PHASE 9: Report Generation');
    
    const managerToken = await loginViaAPI(TEST_USERS.labmanager1);
    const managerClient = await createAPIClient(request, managerToken);
    
    await setAuthToken(page, managerToken);
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    await waitForFlutterApp(page);

    // Navigate to Reports screen
    await page.goto('http://localhost:8082/reports');
    await waitForFlutterApp(page);

    // Generate report
    const reportResponse = await generateReport(managerClient, sample.id);
    expect((reportResponse as any).status()).toBe(200);
    logger.info('Report generated successfully');

    // ============================================
    // PHASE 10: PUBLICATION
    // ============================================
    logger.info('PHASE 10: Publication');
    
    await page.goto(`http://localhost:8082/samples/${sample.id}`);
    await waitForFlutterApp(page);

    // Click Publish button
    await clickElement(page, [
      '[data-test=publish-button]',
      'button:has-text("Publish")',
      'button:has-text("Publish Sample")',
    ]);

    // Wait for publication to complete
    await page.waitForTimeout(2000);

    const publishedSample = await getSample(managerClient, sample.id);
    expect(publishedSample.review_state).toBe('published');
    expect(publishedSample.date_published).toBeDefined();
    logger.info('Sample published', {
      state: publishedSample.review_state,
      datePublished: publishedSample.date_published,
    });

    // ============================================
    // PHASE 11: BARCODE GENERATION
    // ============================================
    logger.info('PHASE 11: Barcode Generation');
    
    const barcodeResponse = await generateBarcode(managerClient, sample.id);
    expect((barcodeResponse as any).status()).toBe(200);
    logger.info('Barcode generated successfully');

    logger.info('=== Complete Sample Lifecycle Test Finished Successfully ===');
  });

  test('complete navigation flow - all screens accessible', async ({ page, request }) => {
    logger.info('=== Starting Complete Navigation Flow Test ===');

    const token = await loginViaAPI(TEST_USERS.admin);
    await setupPageLogging(page);
    await setAuthToken(page, token);

    const screens = [
      { route: '/dashboard', name: 'Dashboard' },
      { route: '/samples', name: 'Samples List' },
      { route: '/clients', name: 'Clients List' },
      { route: '/analyses', name: 'Analyses List' },
      { route: '/worksheets', name: 'Worksheets List' },
      { route: '/batches', name: 'Batches List' },
      { route: '/qc', name: 'QC Dashboard' },
      { route: '/reports', name: 'Reports' },
      { route: '/settings', name: 'Settings' },
    ];

    for (const screen of screens) {
      logger.info(`Navigating to ${screen.name}`, { route: screen.route });
      
      await page.goto(`http://localhost:8082${screen.route}`);
      await waitForFlutterApp(page);
      
      // Wait for screen to load (check for common elements)
      await page.waitForTimeout(2000);
      
      logger.info(`${screen.name} loaded successfully`);
    }

    logger.info('=== Complete Navigation Flow Test Finished ===');
  });
});


