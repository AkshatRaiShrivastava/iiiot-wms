/**
 * API Service for Java Spring Boot & JSON Server REST Backend Integration
 * Primary Endpoint: http://localhost:8088/api/v1 (Java Spring Boot 3 + H2/PostgreSQL)
 * Secondary Endpoint: http://localhost:3000 (Local JSON Server)
 * Gracefully falls back to local seed memory if server is unreachable.
 */

const API_SPRING_BOOT_URL = 'http://localhost:8082/api/v1';
const API_JSON_SERVER_URL = 'http://localhost:3000';

export async function fetchApiData<T>(endpoint: string, fallbackData: T): Promise<T> {
  try {
    // Try Java Spring Boot REST Backend first
    const springResponse = await fetch(`${API_SPRING_BOOT_URL}/${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (springResponse.ok) {
      const result = await springResponse.json();
      return (result.data !== undefined ? result.data : result) as T;
    }
    // Fallback to JSON Server
    const jsonResponse = await fetch(`${API_JSON_SERVER_URL}/${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (jsonResponse.ok) {
      const data = await jsonResponse.json();
      return data as T;
    }
    throw new Error('API server returned error');
  } catch (error) {
    console.warn(`REST Backend unreachable at ${endpoint}. Using seed memory state.`, error);
    return fallbackData;
  }
}

export async function createApiRecord<T>(endpoint: string, payload: any): Promise<T | null> {
  try {
    const response = await fetch(`${API_SPRING_BOOT_URL}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('POST failed');
    const result = await response.json();
    return (result.data !== undefined ? result.data : result) as T;
  } catch (error) {
    console.warn(`POST to ${API_SPRING_BOOT_URL}/${endpoint} failed. Updated in memory.`, error);
    return null;
  }
}

export async function updateApiRecord<T>(endpoint: string, id: string | number, payload: any): Promise<T | null> {
  try {
    const response = await fetch(`${API_SPRING_BOOT_URL}/${endpoint}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('PUT failed');
    const result = await response.json();
    return (result.data !== undefined ? result.data : result) as T;
  } catch (error) {
    console.warn(`PUT to ${API_SPRING_BOOT_URL}/${endpoint}/${id} failed. Updated in memory.`, error);
    return null;
  }
}

export async function deleteApiRecord(endpoint: string, id: string | number): Promise<boolean> {
  try {
    const response = await fetch(`${API_SPRING_BOOT_URL}/${endpoint}/${id}`, {
      method: 'DELETE',
    });
    return response.ok;
  } catch (error) {
    console.warn(`DELETE to ${API_SPRING_BOOT_URL}/${endpoint}/${id} failed. Removed in memory.`, error);
    return false;
  }
}
