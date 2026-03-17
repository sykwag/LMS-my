'use strict';

const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// GET /api/courses - list all courses
router.get('/', (req, res) => {
  const db = getDb();
  const courses = db.prepare(`
    SELECT c.id, c.title, c.description, c.created_at,
           u.id AS instructor_id, u.name AS instructor_name
    FROM courses c
    LEFT JOIN users u ON c.instructor_id = u.id
    ORDER BY c.id
  `).all();
  res.json(courses);
});

// GET /api/courses/:id - get single course
router.get('/:id', (req, res) => {
  const db = getDb();
  const course = db.prepare(`
    SELECT c.id, c.title, c.description, c.created_at,
           u.id AS instructor_id, u.name AS instructor_name
    FROM courses c
    LEFT JOIN users u ON c.instructor_id = u.id
    WHERE c.id = ?
  `).get(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(course);
});

// POST /api/courses - create course
router.post('/', (req, res) => {
  const { title, description, instructor_id } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });

  const db = getDb();
  if (instructor_id) {
    const instructor = db.prepare('SELECT id FROM users WHERE id = ?').get(instructor_id);
    if (!instructor) return res.status(404).json({ error: 'Instructor not found' });
  }

  const result = db.prepare(
    'INSERT INTO courses (title, description, instructor_id) VALUES (?, ?, ?)'
  ).run(title, description || null, instructor_id || null);

  const created = db.prepare(`
    SELECT c.id, c.title, c.description, c.created_at,
           u.id AS instructor_id, u.name AS instructor_name
    FROM courses c
    LEFT JOIN users u ON c.instructor_id = u.id
    WHERE c.id = ?
  `).get(result.lastInsertRowid);
  res.status(201).json(created);
});

// PUT /api/courses/:id - update course
router.put('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });

  const { title, description, instructor_id } = req.body;
  const updatedTitle = title !== undefined ? title : existing.title;
  const updatedDesc = description !== undefined ? description : existing.description;
  const updatedInstructor = instructor_id !== undefined ? instructor_id : existing.instructor_id;

  if (updatedInstructor) {
    const instructor = db.prepare('SELECT id FROM users WHERE id = ?').get(updatedInstructor);
    if (!instructor) return res.status(404).json({ error: 'Instructor not found' });
  }

  db.prepare(
    'UPDATE courses SET title = ?, description = ?, instructor_id = ? WHERE id = ?'
  ).run(updatedTitle, updatedDesc, updatedInstructor || null, req.params.id);

  const updated = db.prepare(`
    SELECT c.id, c.title, c.description, c.created_at,
           u.id AS instructor_id, u.name AS instructor_name
    FROM courses c
    LEFT JOIN users u ON c.instructor_id = u.id
    WHERE c.id = ?
  `).get(req.params.id);
  res.json(updated);
});

// DELETE /api/courses/:id - delete course
router.delete('/:id', (req, res) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Course not found' });
  res.status(204).send();
});

// GET /api/courses/:id/enrollments - list enrolled users
router.get('/:id/enrollments', (req, res) => {
  const db = getDb();
  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });

  const students = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, e.enrolled_at
    FROM enrollments e
    JOIN users u ON e.user_id = u.id
    WHERE e.course_id = ?
    ORDER BY e.enrolled_at
  `).all(req.params.id);
  res.json(students);
});

module.exports = router;
