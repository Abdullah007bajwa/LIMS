/**
 * Quick script to check if servers are running
 * Run: npx ts-node check-servers.ts
 */
const API_URL = process.env.API_URL || 'http://localhost:8000/api/v1';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8082';

async function checkServer(name: string, url: string): Promise<boolean> {
  try {
    console.log(`Checking ${name} at ${url}...`);
    const response = await fetch(url, { 
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    
    if (response.ok || response.status === 404) {
      console.log(`✅ ${name} is running (status: ${response.status})`);
      return true;
    } else {
      console.log(`⚠️  ${name} responded with status: ${response.status}`);
      return false;
    }
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.log(`❌ ${name} timeout (not responding)`);
    } else if (error.code === 'ECONNREFUSED') {
      console.log(`❌ ${name} connection refused (not running)`);
    } else {
      console.log(`❌ ${name} error: ${error.message}`);
    }
    return false;
  }
}

async function checkAuth() {
  try {
    console.log(`\nTesting authentication at ${API_URL}/auth/token...`);
    const response = await fetch(`${API_URL}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin',
        password: 'password123',
      }),
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Authentication works! Token received.`);
      return true;
    } else {
      const error = await response.text();
      console.log(`❌ Authentication failed: ${response.status} - ${error}`);
      return false;
    }
  } catch (error: any) {
    console.log(`❌ Authentication error: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('=' .repeat(60));
  console.log('Server Health Check');
  console.log('=' .repeat(60));
  
  const backendOk = await checkServer('Backend', `${API_URL}/../health`);
  const frontendOk = await checkServer('Frontend', FRONTEND_URL);
  const authOk = backendOk ? await checkAuth() : false;
  
  console.log('\n' + '=' .repeat(60));
  console.log('Summary:');
  console.log(`  Backend:  ${backendOk ? '✅ Running' : '❌ Not Running'}`);
  console.log(`  Frontend: ${frontendOk ? '✅ Running' : '❌ Not Running'}`);
  console.log(`  Auth:     ${authOk ? '✅ Working' : '❌ Not Working'}`);
  console.log('=' .repeat(60));
  
  if (!backendOk) {
    console.log('\n⚠️  Backend not running! Start it with:');
    console.log('   cd windows-port && python -m app.main');
  }
  
  if (!frontendOk) {
    console.log('\n⚠️  Frontend not running! Start it with:');
    console.log('   cd ui && flutter run -d chrome --web-port 8082');
  }
  
  if (backendOk && !authOk) {
    console.log('\n⚠️  Backend is running but auth is failing!');
    console.log('   Make sure you ran: cd windows-port && python seed_test_users.py');
  }
}

main().catch(console.error);

