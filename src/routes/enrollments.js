'use strict';

const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// POST /api/enrollments - enroll a user in a course
router.post('/', (req, res) => {
  const { user_id, course_id } = req.body;
  if (!user_id || !course_id) {
    return res.status(400).json({ error: 'user_id and course_id are required' });
  }

  const db = getDb();
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(user_id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(course_id);
  if (!course) return res.status(404).json({ error: 'Course not found' });

  try {
    const result = db.prepare(
      'INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)'
    ).run(user_id, course_id);
    const enrollment = db.prepare(
      'SELECT * FROM enrollments WHERE id = ?'
    ).get(result.lastInsertRowid);
    res.status(201).json(enrollment);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'User is already enrolled in this course' });
    }
    throw err;
  }
});

// DELETE /api/enrollments - unenroll a user from a course
router.delete('/', (req, res) => {
  const { user_id, course_id } = req.body;
  if (!user_id || !course_id) {
    return res.status(400).json({ error: 'user_id and course_id are required' });
  }

  const db = getDb();
  const result = db.prepare(
    'DELETE FROM enrollments WHERE user_id = ? AND course_id = ?'
  ).run(user_id, course_id);
  if (result.changes === 0) return res.status(404).json({ error: 'Enrollment not found' });
  res.status(204).send();
});

module.exports = router;
