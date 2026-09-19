import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly springBootUrl = 'http://localhost:8082/api/v1';
  private readonly jsonServerUrl = 'http://localhost:3000';

  async fetchApiData<T>(endpoint: string, fallbackData: T): Promise<T> {
    try {
      const springResponse = await fetch(`${this.springBootUrl}/${endpoint}`, {
        headers: { 'Content-Type': 'application/json' },
      });
      if (springResponse.ok) {
        const result = await springResponse.json();
        return (result.data !== undefined ? result.data : result) as T;
      }
      const jsonResponse = await fetch(`${this.jsonServerUrl}/${endpoint}`, {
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

  async createApiRecord<T>(endpoint: string, payload: any): Promise<T | null> {
    try {
      const response = await fetch(`${this.springBootUrl}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('POST failed');
      const result = await response.json();
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      console.warn(`POST to ${this.springBootUrl}/${endpoint} failed. Updated in memory.`, error);
      return null;
    }
  }

  async updateApiRecord<T>(endpoint: string, id: string | number, payload: any): Promise<T | null> {
    try {
      const response = await fetch(`${this.springBootUrl}/${endpoint}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('PUT failed');
      const result = await response.json();
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      console.warn(`PUT to ${this.springBootUrl}/${endpoint}/${id} failed. Updated in memory.`, error);
      return null;
    }
  }

  async deleteApiRecord(endpoint: string, id: string | number): Promise<boolean> {
    try {
      const response = await fetch(`${this.springBootUrl}/${endpoint}/${id}`, {
        method: 'DELETE',
      });
      return response.ok;
    } catch (error) {
      console.warn(`DELETE to ${this.springBootUrl}/${endpoint}/${id} failed. Removed in memory.`, error);
      return false;
    }
  }
}
