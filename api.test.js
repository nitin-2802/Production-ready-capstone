import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DB_PATH = ':memory:';
process.env.APPLY_RATE_LIMIT = '20';

const { default: app } = await import('../src/app.js');
const { seedDatabase } = await import('../seed.js');

describe('Capstone Regression, Integration & Security Suite', () => {
  before(() => {
    seedDatabase();
  });

  it('GET /health returns 200 with DB connectivity and X-Request-Id header', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'connected');
    assert.ok(res.headers['x-request-id'], 'X-Request-Id header should be present');
  });

  it('GET /api/internships returns paginated records and Helmet security headers', async () => {
    const res = await request(app).get('/api/internships?page=1&limit=3');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    assert.equal(res.body.data.length, 3);
    assert.equal(res.body.pagination.page, 1);
    assert.ok(res.headers['x-content-type-options'], 'Helmet header should be present');
  });

  it('GET /api/internships supports search and domain filtering', async () => {
    const res = await request(app).get(
      '/api/internships?search=Node.js&domain=Full%20Stack%20Development'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].id, 'INT-102');
  });

  it('CRUD regression: POST -> GET -> PATCH -> DELETE /api/internships', async () => {
    const createRes = await request(app).post('/api/internships').send({
      id: 'INT-201',
      title: 'Cloud Infrastructure Intern',
      domain: 'Cloud Engineering',
      mode: 'Remote',
      location: 'Chennai',
      duration_weeks: 8,
      skills: ['Linux', 'Docker', 'AWS'],
      openings: 2,
      applications_open: true,
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.id, 'INT-201');

    const getRes = await request(app).get('/api/internships/INT-201');
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.title, 'Cloud Infrastructure Intern');

    const patchRes = await request(app)
      .patch('/api/internships/INT-201')
      .send({ openings: 4, applications_open: false });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.openings, 4);
    assert.equal(patchRes.body.data.applications_open, false);

    const delRes = await request(app).delete('/api/internships/INT-201');
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.data.deleted, true);

    const afterDel = await request(app).get('/api/internships/INT-201');
    assert.equal(afterDel.status, 404);
  });

  it('POST /api/applications accepts a valid submission (201)', async () => {
    const res = await request(app).post('/api/applications').send({
      internshipId: 'INT-101',
      name: 'Nitin Narayan',
      email: 'student.valid@example.com',
      portfolioUrl: 'https://github.com/example',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.internshipId, 'INT-101');
  });

  it('POST /api/applications rejects invalid email, short name, and unsafe URL (400)', async () => {
    const res = await request(app).post('/api/applications').send({
      internshipId: 'INT-101',
      name: 'A',
      email: 'not-an-email',
      portfolioUrl: 'javascript:alert(1)',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.error.details));
    assert.ok(res.body.error.details.length >= 3);
  });

  it('POST /api/applications blocks duplicate submissions (409)', async () => {
    const payload = {
      internshipId: 'INT-102',
      name: 'Duplicate Tester',
      email: 'dup.tester@example.com',
    };

    const first = await request(app).post('/api/applications').send(payload);
    assert.equal(first.status, 201);

    const second = await request(app).post('/api/applications').send(payload);
    assert.equal(second.status, 409);
    assert.equal(second.body.error.code, 'DUPLICATE_APPLICATION');
  });

  it('POST /api/applications rejects closed internships (400)', async () => {
    const res = await request(app).post('/api/applications').send({
      internshipId: 'INT-004',
      name: 'Closed Tester',
      email: 'closed.tester@example.com',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'APPLICATIONS_CLOSED');
  });

  it('POST /api/applications rejects unknown internship IDs (404)', async () => {
    const res = await request(app).post('/api/applications').send({
      internshipId: 'INT-999',
      name: 'Missing Tester',
      email: 'missing.tester@example.com',
    });
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  it('Rejects malformed JSON payloads cleanly (400)', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"badJson":');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_JSON');
  });
});
