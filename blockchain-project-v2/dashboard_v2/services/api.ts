/**
 * API Service for ChickChain
 */
const API_BASE = '/api';

/**
 * Enhanced apiCall to handle JSON and Multi-part Form Data
 */
export const apiCall = async (
  endpoint: string, 
  method: string = 'GET', 
  body?: any, 
  isFormData: boolean = false
) => {
  const headers: Record<string, string> = {};

  // Normalize endpoint to ensure it starts with /
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  // AbortController allows us to cancel the request if it takes too long
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout for BC transactions

  const options: RequestInit = {
    method: method.toUpperCase(),
    headers,
    credentials: 'include',
    signal: controller.signal
  };

  if (body && method.toUpperCase() !== 'GET') {
    options.body = isFormData ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE}${path}`, options);
    clearTimeout(timeoutId); // Request finished, clear the timeout
    
    const text = await response.text();
    let result;
    
    try {
      result = text ? JSON.parse(text) : {};
    } catch (e) {
      result = { message: text || 'No response body' };
    }

    if (!response.ok) {
      // Extract specific Fabric error messages if they exist
      throw new Error(result.error || result.message || `HTTP Error ${response.status}`);
    }

    // Ensure we always have a success flag for the UI to check
    if (result.success === undefined) {
      result.success = response.ok;
    }

    return result;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new Error('Transaction timed out. The Ledger might still be processing; please refresh in a moment.');
    }
    console.error(`[ChickChain API Error] ${endpoint}:`, error);
    throw error;
  }
};