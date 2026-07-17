/**
 * API helper functions for E2E tests
 */
import { APIRequestContext } from '@playwright/test';
import logger from './logger';

// Get API base URL from environment or use default
declare const process: { env?: { API_URL?: string } } | undefined;
const API_BASE_URL = (process?.env?.API_URL) || 'http://localhost:8000/api/v1';

export interface APIClient {
  request: APIRequestContext;
  token: string;
}

/**
 * Create an authenticated API client
 */
export async function createAPIClient(request: APIRequestContext, token: string): Promise<APIClient> {
  return { request, token };
}

/**
 * Make an authenticated API request
 */
async function apiRequest(
  client: APIClient,
  method: string,
  endpoint: string,
  data?: any
): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const options: any = {
    method,
    headers: {
      'Authorization': `Bearer ${client.token}`,
      'Content-Type': 'application/json',
    },
  };
  
  if (data) {
    options.data = data;
  }
  
  const response = await client.request.fetch(url, options);
  
  if (!response.ok()) {
    const errorText = await response.text().catch(() => 'Could not read error response');
    logger.error(`API Request failed: ${method} ${url}`, {
      status: response.status(),
      error: errorText,
      requestData: data,
    });
    throw new Error(`API request failed: ${method} ${url} - ${response.status()}: ${errorText}`);
  }
  
  const contentType = response.headers()['content-type'] || '';
  if (contentType.includes('application/json')) {
    const json = await response.json();
    logger.apiRequest(method, url, response.status(), data, json);
    return json;
  } else {
    // For PDF or other binary content, return the response
    logger.apiRequest(method, url, response.status(), data);
    return response;
  }
}

/**
 * Create a client
 */
export async function createClient(client: APIClient, clientData: any): Promise<any> {
  return apiRequest(client, 'POST', '/clients/', clientData);
}

/**
 * Get a client by ID
 */
export async function getClient(client: APIClient, clientId: number): Promise<any> {
  return apiRequest(client, 'GET', `/clients/${clientId}`);
}

/**
 * Create a sample
 */
export async function createSample(client: APIClient, sampleData: any): Promise<any> {
  return apiRequest(client, 'POST', '/samples/', sampleData);
}

/**
 * Get a sample by ID
 */
export async function getSample(client: APIClient, sampleId: number): Promise<any> {
  return apiRequest(client, 'GET', `/samples/${sampleId}`);
}

/**
 * Update a sample
 */
export async function updateSample(client: APIClient, sampleId: number, sampleData: any): Promise<any> {
  return apiRequest(client, 'PUT', `/samples/${sampleId}`, sampleData);
}

/**
 * Transition sample workflow state
 */
export async function transitionSample(
  client: APIClient,
  sampleId: number,
  transition: string,
  data?: any
): Promise<any> {
  const endpoint = `/samples/${sampleId}/transitions/${transition}`;
  // Only send body if data is provided, otherwise send undefined (no body)
  // This ensures required fields like sample_condition are properly validated
  return apiRequest(client, 'POST', endpoint, data);
}

/**
 * Create an analysis
 */
export async function createAnalysis(client: APIClient, analysisData: any): Promise<any> {
  return apiRequest(client, 'POST', '/analyses/', analysisData);
}

/**
 * Get an analysis by ID
 */
export async function getAnalysis(client: APIClient, analysisId: number): Promise<any> {
  return apiRequest(client, 'GET', `/analyses/${analysisId}`);
}

/**
 * Update analysis result
 */
export async function updateAnalysisResult(
  client: APIClient,
  analysisId: number,
  result: string | number,
  options?: {
    unit?: string;
    uncertainty?: string;
    detection_limit?: string;
    interim_fields?: Record<string, any>;
  }
): Promise<any> {
  const updateData: any = {
    result: String(result),
  };
  
  if (options) {
    if (options.unit) updateData.unit = options.unit;
    if (options.uncertainty) updateData.uncertainty = options.uncertainty;
    if (options.detection_limit) updateData.detection_limit = options.detection_limit;
    if (options.interim_fields) updateData.interim_fields = options.interim_fields;
  }
  
  return apiRequest(client, 'PUT', `/analyses/${analysisId}`, updateData);
}

/**
 * Transition analysis workflow state
 */
export async function transitionAnalysis(
  client: APIClient,
  analysisId: number,
  transition: string,
  comment?: string
): Promise<any> {
  const endpoint = `/analyses/${analysisId}/transitions/${transition}`;
  return apiRequest(client, 'POST', endpoint, comment ? { comment } : {});
}

/**
 * Generate sample report PDF
 */
export async function generateReport(
  client: APIClient,
  sampleId: number
): Promise<APIRequestContext> {
  const url = `${API_BASE_URL}/samples/${sampleId}/report`;
  const response = await client.request.fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${client.token}`,
    },
  });
  
  if (!response.ok()) {
    const errorText = await response.text().catch(() => 'Could not read error response');
    logger.error(`Report generation failed: GET ${url}`, {
      status: response.status(),
      error: errorText,
    });
    throw new Error(`Report generation failed: ${response.status()}: ${errorText}`);
  }
  
  logger.apiRequest('GET', url, response.status());
  return response as any;
}

/**
 * Generate barcode PDF
 */
export async function generateBarcode(
  client: APIClient,
  sampleId: number,
  options?: {
    template?: string;
    size?: string;
    copies?: number;
  }
): Promise<APIRequestContext> {
  const params: string[] = [];
  if (options?.template) params.push(`template=${encodeURIComponent(options.template)}`);
  if (options?.size) params.push(`size=${encodeURIComponent(options.size)}`);
  if (options?.copies) params.push(`copies=${options.copies}`);
  
  const queryString = params.length > 0 ? params.join('&') : '';
  const url = `${API_BASE_URL}/barcodes/samples/${sampleId}/barcode${queryString ? `?${queryString}` : ''}`;
  
  const response = await client.request.fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${client.token}`,
    },
  });
  
  if (!response.ok()) {
    const errorText = await response.text().catch(() => 'Could not read error response');
    logger.error(`Barcode generation failed: GET ${url}`, {
      status: response.status(),
      error: errorText,
    });
    throw new Error(`Barcode generation failed: ${response.status()}: ${errorText}`);
  }
  
  logger.apiRequest('GET', url, response.status());
  return response as any;
}

/**
 * Get dashboard stats
 */
export async function getDashboardStats(client: APIClient): Promise<any> {
  return apiRequest(client, 'GET', '/dashboard/stats');
}

/**
 * List samples with optional filters
 */
export async function listSamples(
  client: APIClient,
  options?: {
    skip?: number;
    limit?: number;
    client_id?: number;
    review_state?: string;
  }
): Promise<any[]> {
  const params: string[] = [];
  if (options?.skip) params.push(`skip=${options.skip}`);
  if (options?.limit) params.push(`limit=${options.limit}`);
  if (options?.client_id) params.push(`client_id=${options.client_id}`);
  if (options?.review_state) params.push(`review_state=${encodeURIComponent(options.review_state)}`);
  
  const queryString = params.length > 0 ? params.join('&') : '';
  const endpoint = `/samples/${queryString ? `?${queryString}` : ''}`;
  
  return apiRequest(client, 'GET', endpoint);
}

/**
 * Copy a sample
 */
export async function copySample(
  client: APIClient,
  sampleId: number,
  copyOptions?: {
    copy_analyses?: boolean;
    copy_partitions?: boolean;
    copy_attachments?: boolean;
    adapt_client?: boolean;
    adapt_sample_type?: boolean;
    adapt_dates?: boolean;
  }
): Promise<any> {
  const data = {
    copy_analyses: copyOptions?.copy_analyses !== false,
    copy_partitions: copyOptions?.copy_partitions || false,
    copy_attachments: copyOptions?.copy_attachments || false,
    adapt_client: copyOptions?.adapt_client || false,
    adapt_sample_type: copyOptions?.adapt_sample_type || false,
    adapt_dates: copyOptions?.adapt_dates !== false,
  };
  
  return apiRequest(client, 'POST', `/samples/${sampleId}/copy`, data);
}
