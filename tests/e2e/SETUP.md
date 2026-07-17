# E2E Test Setup Guide

## Quick Setup

### 1. Install Node.js (if not installed)
Download from: https://nodejs.org/ (v18 or higher)

### 2. Install Dependencies

```bash
cd tests/e2e
npm install
```

This will install:
- `@playwright/test` - Playwright testing framework
- `@faker-js/faker` - Test data generation
- `@types/node` - TypeScript types for Node.js
- `typescript` - TypeScript compiler

### 3. Install Playwright Browsers

```bash
npx playwright install
```

This installs Chromium, Firefox, and WebKit browsers.

### 4. Verify Setup

```bash
# Check if everything is installed
npm list @playwright/test
npx playwright --version
```

## Configuration

### Ports

The tests are configured for:
- **Backend:** `http://localhost:8000`
- **Frontend:** `http://localhost:8082`

If your ports are different, set environment variables:

```bash
# Windows PowerShell
$env:API_URL="http://localhost:8000/api/v1"
$env:FRONTEND_URL="http://localhost:8082"

# Linux/Mac
export API_URL="http://localhost:8000/api/v1"
export FRONTEND_URL="http://localhost:8082"
```

### Test Database

The backend should use a test database. Set environment variable:

```bash
$env:TEST_DATABASE_URL="sqlite:///./test_lims.db"
```

Or create a `.env` file in `windows-port/`:

```
DATABASE_URL=sqlite:///./test_lims.db
```

## Common Issues

### Error: Cannot find module '@playwright/test'

**Solution:**
```bash
cd tests/e2e
npm install
```

### Error: Cannot find type definition file for 'node'

**Solution:**
```bash
cd tests/e2e
npm install --save-dev @types/node
```

### Error: Playwright browsers not installed

**Solution:**
```bash
npx playwright install
```

### Port Already in Use

If port 8082 is already in use:
1. Change frontend port: `flutter run -d chrome --web-port 8083`
2. Update `FRONTEND_URL` environment variable

### TypeScript Errors

If you see TypeScript errors in your IDE:
1. Make sure `tests/e2e/tsconfig.json` exists
2. Restart your IDE/editor
3. Run: `cd tests/e2e && npx tsc --noEmit` to check for errors

## Running Tests

After setup, run tests:

```bash
cd tests/e2e
npm test
```

