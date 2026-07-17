# Comprehensive E2E Test Suite

## Overview

This directory contains comprehensive end-to-end tests for the Neural Nest LIMS system. The tests cover all screens, functions, buttons, workflows, and error scenarios to ensure complete system validation.

## Test Structure

### Test Files

1. **`complete-workflow.spec.ts`** - Complete end-to-end workflows
   - Full sample lifecycle (registration → publication)
   - Navigation flows
   - All workflow stages

2. **`all-screens.spec.ts`** - All UI screens
   - Dashboard
   - Samples (List & Detail)
   - Clients (List & Detail)
   - Analyses (List & Detail)
   - Worksheets (List & Detail)
   - Batches (List & Detail)
   - QC Dashboard
   - Reports
   - Settings

3. **`sample-workflow.spec.ts`** - Sample workflow tests
   - Sample creation
   - Workflow transitions
   - Barcode generation
   - Sample copying

4. **`results-entry.spec.ts`** - Result entry tests
   - Entering results
   - Validation
   - Calculations
   - Submission for verification

5. **`reports.spec.ts`** - Report generation tests
   - PDF generation
   - Report preview
   - Barcode generation
   - Email reports

6. **`qc-workflow.spec.ts`** - Quality Control tests
   - QC sample creation
   - Reference analyses
   - QC validation
   - QC dashboard

7. **`chain-of-custody.spec.ts`** - Chain of Custody tests
   - Creating custody events
   - Timeline view
   - Digital signatures
   - Attachments

8. **`report-templates-schedules.spec.ts`** - Report management tests
   - Template CRUD
   - Schedule management
   - Email functionality

9. **`error-scenarios.spec.ts`** - Error handling tests
   - Invalid transitions
   - Missing fields
   - Permission errors
   - Network errors
   - Edge cases

10. **`bulk-concurrent.spec.ts`** - Performance tests
    - Bulk operations
    - Concurrent requests
    - Load testing

11. **`auth.spec.ts`** - Authentication tests
    - Login/logout
    - Token management
    - Session handling

## Test Coverage

### Screens Covered
- ✅ Dashboard
- ✅ Samples List
- ✅ Sample Detail (all tabs)
- ✅ Clients List
- ✅ Client Detail
- ✅ Analyses List
- ✅ Analysis Detail
- ✅ Worksheets List
- ✅ Worksheet Detail
- ✅ Batches List
- ✅ Batch Detail
- ✅ QC Dashboard
- ✅ Reports
- ✅ Report Templates
- ✅ Report Schedules
- ✅ Settings

### Workflows Covered
- ✅ Sample: Registration → Reception → Verification → Publication
- ✅ Analysis: Creation → Result Entry → Submission → Verification
- ✅ QC: Sample Creation → Analysis → Validation
- ✅ Chain of Custody: All event types
- ✅ Reports: Generation → Email → Templates → Schedules

### Functions Covered
- ✅ All buttons and actions
- ✅ All form inputs
- ✅ All navigation links
- ✅ All API endpoints
- ✅ All workflow transitions
- ✅ All validation rules
- ✅ All error scenarios

## Running Tests

### Prerequisites

1. **Backend Server**: FastAPI server running on `http://localhost:8000`
2. **Frontend Server**: Flutter app running on `http://localhost:8082`
3. **Database**: PostgreSQL or SQLite database initialized
4. **Test Users**: Seed users created (see `windows-port/seed_test_users.py`)

### Run All Tests

```bash
cd tests/e2e
npm install  # or pnpm install
npx playwright test
```

### Run Specific Test File

```bash
npx playwright test complete-workflow.spec.ts
```

### Run Tests in UI Mode

```bash
npx playwright test --ui
```

### Run Tests in Debug Mode

```bash
npx playwright test --debug
```

### Run Tests for Specific Browser

```bash
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit
```

## Test Configuration

### Environment Variables

- `FRONTEND_URL` - Frontend URL (default: `http://localhost:8082`)
- `API_URL` - Backend API URL (default: `http://localhost:8000/api/v1`)
- `TEST_DATABASE_URL` - Test database URL
- `PYTHON` - Python executable path

### Test Users

Test users are defined in `helpers/auth.ts`:
- `admin` - Lab Manager with full permissions
- `labmanager1` - Lab Manager
- `analyst1` - Analyst
- `analyst2` - Analyst
- `verifier1` - Verifier
- `client1` - Client (limited permissions)
- `sampler1` - Sampler

## Logging

### Log Files

All test runs generate a single log file in `test-logs/` directory:
- Format: `test-run-YYYY-MM-DDTHH-MM-SS-sssZ.log`
- Contains: Frontend errors, backend errors, API requests, test results

### Log Contents

- Test execution timeline
- All API requests and responses
- Frontend console errors
- Frontend page errors
- Frontend request failures
- Test pass/fail status
- Error details and stack traces
- Summary statistics

### Viewing Logs

```bash
# View latest log
cat test-logs/test-run-*.log | tail -100

# Search for errors
grep ERROR test-logs/test-run-*.log

# Search for specific test
grep "Complete Sample Lifecycle" test-logs/test-run-*.log
```

## Test Helpers

### `helpers/auth.ts`
- User authentication
- Token management
- Login/logout functions

### `helpers/api.ts`
- API client creation
- CRUD operations
- Workflow transitions
- Report generation

### `helpers/test-data.ts`
- Test data generators
- Faker integration
- Realistic test values

### `helpers/page-helper.ts`
- Page logging setup
- Element interaction
- Flutter app waiting
- Error capture

### `helpers/logger.ts`
- Centralized logging
- Log file management
- Error tracking
- Summary generation

## Continuous Integration

### GitHub Actions Example

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - uses: actions/setup-python@v4
      
      - name: Install dependencies
        run: |
          cd tests/e2e
          npm install
          cd ../../windows-port
          pip install -r requirements.txt
      
      - name: Start backend
        run: |
          cd windows-port
          python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 &
      
      - name: Start frontend
        run: |
          cd ui
          flutter run -d chrome --web-port 8082 &
      
      - name: Run tests
        run: |
          cd tests/e2e
          npx playwright test
      
      - name: Upload logs
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-logs
          path: tests/e2e/test-logs/
```

## Troubleshooting

### Tests Failing

1. **Check servers are running**
   ```bash
   curl http://localhost:8000/api/v1/health
   curl http://localhost:8082
   ```

2. **Check database is initialized**
   ```bash
   cd windows-port
   python init_db.py
   ```

3. **Check test users exist**
   ```bash
   cd windows-port
   python seed_test_users.py
   ```

4. **View detailed logs**
   ```bash
   cat tests/e2e/test-logs/test-run-*.log
   ```

### Common Issues

- **Timeout errors**: Increase timeout in `playwright.config.ts`
- **Element not found**: Check Flutter app is fully loaded
- **API errors**: Check backend logs and database connection
- **Authentication errors**: Verify test users exist and passwords are correct

## Best Practices

1. **Use helpers**: Always use helper functions instead of direct API calls
2. **Log everything**: Use logger for all important actions
3. **Wait for app**: Always wait for Flutter app to load
4. **Handle errors**: Use try-catch and fallbacks for optional features
5. **Clean up**: Clean up test data after tests
6. **Isolate tests**: Each test should be independent

## Contributing

When adding new tests:

1. Follow existing test structure
2. Use helper functions
3. Add comprehensive logging
4. Test both UI and API paths
5. Include error scenarios
6. Update this README

## Test Reports

After running tests, view HTML report:

```bash
npx playwright show-report
```

This opens an interactive HTML report with:
- Test results
- Screenshots
- Videos
- Traces
- Error details
