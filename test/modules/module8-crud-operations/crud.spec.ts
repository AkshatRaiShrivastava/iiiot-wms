import { test, expect } from '../../fixtures/session';

const apiBase = (process.env.WMS_API_URL || 'http://localhost:8082/api/v1').replace(/\/$/, '');

test.describe('isolated transaction-reason records', () => {
  test.use({ requireSession: true });

  test('create, read, update and delete an isolated QA record', async ({ request }, info) => {
    const id = `qa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const reasonCode = `QA_E2E_${Date.now()}`;
    const endpoint = `${apiBase}/reasons`;
    let created = false;
    try {
      const create = await request.post(endpoint, { data: {
        id, reasonCode, description: 'Playwright isolated CRUD record', reasonType: 'CYCLE_COUNT',
        systemAction: 'NONE', targetMaterialStatus: null, isMobileEnabled: false, isActive: true,
      }});
      expect(create.status(), `POST ${endpoint}`).toBe(201);
      created = true;
      expect((await create.json()).data.reasonCode).toBe(reasonCode);

      const read = await request.get(`${endpoint}/${id}`);
      expect(read.status(), `GET ${endpoint}/${id}`).toBe(200);
      expect((await read.json()).data.description).toBe('Playwright isolated CRUD record');

      const update = await request.put(`${endpoint}/${id}`, { data: {
        id, reasonCode, description: 'Playwright isolated CRUD record updated', reasonType: 'CYCLE_COUNT',
        systemAction: 'TRIGGER_CYCLE_COUNT', targetMaterialStatus: null, isMobileEnabled: true, isActive: true,
      }});
      expect(update.status(), `PUT ${endpoint}/${id}`).toBe(200);
      expect((await update.json()).data.description).toContain('updated');

      const remove = await request.delete(`${endpoint}/${id}`);
      expect(remove.status(), `DELETE ${endpoint}/${id}`).toBe(200);
      created = false;
      expect((await request.get(`${endpoint}/${id}`)).status()).toBe(404);
    } catch (error) {
      info.annotations.push({ type: 'issue-url', description: `${endpoint}/${id}` });
      throw error;
    } finally {
      if (created) await request.delete(`${endpoint}/${id}`);
    }
  });

  test('create rejects a record without mandatory ReasonCode', async ({ request }, info) => {
    const endpoint = `${apiBase}/reasons`;
    const response = await request.post(endpoint, { data: { description: 'Invalid QA record' } });
    if (response.status() !== 400) info.annotations.push({ type: 'issue-url', description: endpoint });
    expect(response.status()).toBe(400);
    expect(await response.text()).toMatch(/ReasonCode|mandatory/i);
  });

  test('read of an unknown record returns 404 without changing data', async ({ request }, info) => {
    const url = `${apiBase}/reasons/QA-NOT-FOUND-${Date.now()}`;
    const response = await request.get(url);
    if (response.status() !== 404) info.annotations.push({ type: 'issue-url', description: url });
    expect(response.status()).toBe(404);
  });
});
