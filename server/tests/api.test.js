import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = 'http://localhost:5000';

async function apiRequest(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  return { response, body };
}

test('GET /api/health returns healthy server status', async () => {
  const { response, body } = await apiRequest('/api/health');

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.status, 'healthy');
});

test('conversion CRUD endpoints', async () => {
  await apiRequest('/api/conversions', { method: 'DELETE' });

  const createPayload = {
    type: 'digital_to_handwriting',
    title: 'API Test Conversion',
    text: '  Created through the Node API test.  ',
  };

  const created = await apiRequest('/api/conversions', {
    method: 'POST',
    body: JSON.stringify(createPayload),
  });

  assert.equal(created.response.status, 201);
  assert.equal(created.body.success, true);
  assert.equal(created.body.conversion.text, 'Created through the Node API test.');

  const id = created.body.conversion._id;
  assert.ok(id);

  const list = await apiRequest('/api/conversions');
  assert.equal(list.response.status, 200);
  assert.equal(list.body.success, true);
  assert.ok(list.body.conversions.some((conversion) => conversion._id === id));

  const fetched = await apiRequest(`/api/conversions/${id}`);
  assert.equal(fetched.response.status, 200);
  assert.equal(fetched.body.conversion.title, 'API Test Conversion');

  const updated = await apiRequest(`/api/conversions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      title: 'Updated API Test',
      text: 'Updated conversion text.',
      isPinned: true,
    }),
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.conversion.title, 'Updated API Test');
  assert.equal(updated.body.conversion.text, 'Updated conversion text.');
  assert.equal(updated.body.conversion.isPinned, true);

  const deleted = await apiRequest(`/api/conversions/${id}`, {
    method: 'DELETE',
  });
  assert.equal(deleted.response.status, 200);
  assert.equal(deleted.body.success, true);
  assert.equal(deleted.body.deletedId, id);

  const missing = await apiRequest(`/api/conversions/${id}`);
  assert.equal(missing.response.status, 404);
  assert.equal(missing.body.success, false);
});
