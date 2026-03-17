'use strict';

const path = require('path');
const os = require('os');
const request = require('supertest');

// Use a temp DB for tests
process.env.DB_PATH = path.join(os.tmpdir(), `lms-test-${Date.now()}.db`);

const { createApp } = require('../src/app');
const { closeDb } = require('../src/db');

let app;

beforeAll(() => {
  app = createApp();
});

afterAll(() => {
  closeDb();
});

// ---- USER TESTS ----
describe('Users API', () => {
  let userId;

  test('GET /api/users returns empty array initially', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('POST /api/users creates a user', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Alice Smith', email: 'alice@example.com', password: 'secret', role: 'student' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Alice Smith', email: 'alice@example.com', role: 'student' });
    expect(res.body.password).toBeUndefined();
    userId = res.body.id;
  });

  test('POST /api/users defaults role to student when role is omitted', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Bob Jones', email: 'bob@example.com', password: 'pass' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('student');
  });

  test('POST /api/users returns 400 when required fields missing', async () => {
    const res = await request(app).post('/api/users').send({ name: 'No Email' });
    expect(res.status).toBe(400);
  });

  test('POST /api/users returns 409 on duplicate email', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Dup', email: 'alice@example.com', password: 'pass' });
    expect(res.status).toBe(409);
  });

  test('GET /api/users/:id returns the user', async () => {
    const res = await request(app).get(`/api/users/${userId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(userId);
  });

  test('GET /api/users/:id returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/users/99999');
    expect(res.status).toBe(404);
  });

  test('PUT /api/users/:id updates the user', async () => {
    const res = await request(app)
      .put(`/api/users/${userId}`)
      .send({ name: 'Alice Updated', role: 'instructor' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Alice Updated');
    expect(res.body.role).toBe('instructor');
  });

  test('PUT /api/users/:id returns 404 for unknown id', async () => {
    const res = await request(app).put('/api/users/99999').send({ name: 'Ghost' });
    expect(res.status).toBe(404);
  });

  test('DELETE /api/users/:id deletes the user', async () => {
    const res = await request(app).delete(`/api/users/${userId}`);
    expect(res.status).toBe(204);
    const getRes = await request(app).get(`/api/users/${userId}`);
    expect(getRes.status).toBe(404);
  });

  test('DELETE /api/users/:id returns 404 for unknown id', async () => {
    const res = await request(app).delete('/api/users/99999');
    expect(res.status).toBe(404);
  });
});

// ---- COURSES TESTS ----
describe('Courses API', () => {
  let instructorId, courseId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Prof. Carol', email: 'carol@example.com', password: 'pass', role: 'instructor' });
    instructorId = res.body.id;
  });

  test('GET /api/courses returns empty array initially', async () => {
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('POST /api/courses creates a course', async () => {
    const res = await request(app)
      .post('/api/courses')
      .send({ title: 'Intro to Node.js', description: 'Learn Node', instructor_id: instructorId });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Intro to Node.js');
    expect(res.body.instructor_name).toBe('Prof. Carol');
    courseId = res.body.id;
  });

  test('POST /api/courses returns 400 when title missing', async () => {
    const res = await request(app).post('/api/courses').send({ description: 'No title' });
    expect(res.status).toBe(400);
  });

  test('GET /api/courses/:id returns the course', async () => {
    const res = await request(app).get(`/api/courses/${courseId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(courseId);
  });

  test('PUT /api/courses/:id updates the course', async () => {
    const res = await request(app)
      .put(`/api/courses/${courseId}`)
      .send({ title: 'Advanced Node.js' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Advanced Node.js');
  });

  test('DELETE /api/courses/:id deletes the course', async () => {
    const res = await request(app).delete(`/api/courses/${courseId}`);
    expect(res.status).toBe(204);
    const getRes = await request(app).get(`/api/courses/${courseId}`);
    expect(getRes.status).toBe(404);
  });
});

// ---- ENROLLMENT TESTS ----
describe('Enrollments API', () => {
  let studentId, courseId;

  beforeAll(async () => {
    const uRes = await request(app)
      .post('/api/users')
      .send({ name: 'Dave Student', email: 'dave@example.com', password: 'pass', role: 'student' });
    studentId = uRes.body.id;

    const cRes = await request(app)
      .post('/api/courses')
      .send({ title: 'Math 101' });
    courseId = cRes.body.id;
  });

  test('POST /api/enrollments enrolls a user', async () => {
    const res = await request(app)
      .post('/api/enrollments')
      .send({ user_id: studentId, course_id: courseId });
    expect(res.status).toBe(201);
    expect(res.body.user_id).toBe(studentId);
    expect(res.body.course_id).toBe(courseId);
  });

  test('POST /api/enrollments returns 409 on duplicate enrollment', async () => {
    const res = await request(app)
      .post('/api/enrollments')
      .send({ user_id: studentId, course_id: courseId });
    expect(res.status).toBe(409);
  });

  test('POST /api/enrollments returns 400 when fields missing', async () => {
    const res = await request(app).post('/api/enrollments').send({ user_id: studentId });
    expect(res.status).toBe(400);
  });

  test('GET /api/users/:id/enrollments lists enrolled courses', async () => {
    const res = await request(app).get(`/api/users/${studentId}/enrollments`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].id).toBe(courseId);
  });

  test('GET /api/courses/:id/enrollments lists enrolled students', async () => {
    const res = await request(app).get(`/api/courses/${courseId}/enrollments`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].id).toBe(studentId);
  });

  test('DELETE /api/enrollments unenrolls a user', async () => {
    const res = await request(app)
      .delete('/api/enrollments')
      .send({ user_id: studentId, course_id: courseId });
    expect(res.status).toBe(204);
    const listRes = await request(app).get(`/api/users/${studentId}/enrollments`);
    expect(listRes.body.length).toBe(0);
  });

  test('DELETE /api/enrollments returns 404 for non-existent enrollment', async () => {
    const res = await request(app)
      .delete('/api/enrollments')
      .send({ user_id: studentId, course_id: courseId });
    expect(res.status).toBe(404);
  });
});
