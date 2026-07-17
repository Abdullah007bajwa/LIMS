/**
 * Test data generators for E2E tests
 */
import { faker } from '@faker-js/faker';

export function generateClientData() {
  // Generate unique client_id (required field in your API)
  const clientId = `CLI-${faker.string.alphanumeric(6).toUpperCase()}`;
  
  return {
    client_id: clientId,
    name: faker.company.name(),
    email: faker.internet.email(),
    phone: faker.phone.number(),
    address: faker.location.streetAddress(),
    city: faker.location.city(),
    state: faker.location.state(),
    zip_code: faker.location.zipCode(),
    country: faker.location.country(),
  };
}

export function generateSampleData(clientId: number, options?: any) {
  return {
    client_id: clientId,
    client_sample_id: options?.client_sample_id || `CLI-${faker.string.alphanumeric(6).toUpperCase()}`,
    client_reference: options?.client_reference || faker.string.alphanumeric(8),
    priority: options?.priority || 'normal',
    sample_type_id: options?.sample_type_id || null,
    date_sampled: options?.date_sampled || new Date().toISOString(),
    sampler: options?.sampler || faker.person.fullName(),
    client_remarks: options?.client_remarks || faker.lorem.sentence(),
    analysis_services: options?.analysis_services || [],
  };
}

export function generateAnalysisData(sampleId: number, serviceId: number) {
  return {
    sample_id: sampleId,
    service_id: serviceId,
  };
}

export function generateTestResult(serviceKeyword: string): string {
  // Generate realistic test results based on test type
  const results: Record<string, () => string> = {
    'HB': () => (10 + Math.random() * 5).toFixed(1), // Hemoglobin: 10-15 g/dL
    'WBC': () => (4 + Math.random() * 6).toFixed(2), // WBC: 4-10 x10^9/L
    'RBC': () => (4 + Math.random() * 2).toFixed(2), // RBC: 4-6 x10^12/L
    'PLT': () => (150 + Math.random() * 250).toFixed(0), // Platelets: 150-400 x10^9/L
    'GLUCOSE': () => (70 + Math.random() * 30).toFixed(0), // Glucose: 70-100 mg/dL
    'CREATININE': () => (0.5 + Math.random() * 0.5).toFixed(2), // Creatinine: 0.5-1.0 mg/dL
    'UREA': () => (10 + Math.random() * 20).toFixed(0), // Urea: 10-30 mg/dL
    'CHOLESTEROL': () => (150 + Math.random() * 50).toFixed(0), // Cholesterol: 150-200 mg/dL
    'HDL': () => (40 + Math.random() * 20).toFixed(0), // HDL: 40-60 mg/dL
    'LDL': () => (100 + Math.random() * 30).toFixed(0), // LDL: 100-130 mg/dL
    'TRIGLYCERIDES': () => (50 + Math.random() * 100).toFixed(0), // Triglycerides: 50-150 mg/dL
  };

  const generator = results[serviceKeyword.toUpperCase()];
  if (generator) {
    return generator();
  }

  // Default: random numeric value
  return (Math.random() * 100).toFixed(2);
}

export function generatePatientData() {
  return {
    name: faker.person.fullName(),
    gender: faker.helpers.arrayElement(['Male', 'Female', 'Other']),
    age: faker.number.int({ min: 1, max: 100 }),
    dob: faker.date.birthdate({ min: 100, max: 1, mode: 'age' }).toISOString().split('T')[0],
    phone: faker.phone.number(),
    email: faker.internet.email(),
    address: faker.location.streetAddress(),
    cnic: faker.string.numeric(13), // Pakistani CNIC format
    passport: faker.string.alphanumeric(9).toUpperCase(),
  };
}

