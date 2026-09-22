import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly apiUrl = 'http://localhost:8082/api/v1';

  async fetchApiData<T>(endpoint: string, fallbackData: T): Promise<T> {
    try {
      const response = await fetch(`${this.apiUrl}/${endpoint}`, {
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data !== undefined ? result.data : result) as T;
      }
      return fallbackData;
    } catch (error) {
      console.warn(`Backend API unreachable at ${endpoint}.`, error);
      return fallbackData;
    }
  }

  async createApiRecord<T>(endpoint: string, payload: any): Promise<T | null> {
    try {
      const response = await fetch(`${this.apiUrl}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('POST failed');
      const result = await response.json();
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      console.warn(`POST to ${this.apiUrl}/${endpoint} failed.`, error);
      return null;
    }
  }

  async updateApiRecord<T>(endpoint: string, id: string | number, payload: any): Promise<T | null> {
    try {
      const response = await fetch(`${this.apiUrl}/${endpoint}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('PUT failed');
      const result = await response.json();
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      console.warn(`PUT to ${this.apiUrl}/${endpoint}/${id} failed.`, error);
      return null;
    }
  }

  async deleteApiRecord(endpoint: string, id: string | number): Promise<boolean> {
    try {
      const response = await fetch(`${this.apiUrl}/${endpoint}/${id}`, {
        method: 'DELETE',
      });
      return response.ok;
    } catch (error) {
      console.warn(`DELETE to ${this.apiUrl}/${endpoint}/${id} failed.`, error);
      return false;
    }
  }
}
