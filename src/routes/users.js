'use strict';

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { getDb } = require('../db');

// GET /api/users - list all users
router.get('/', (req, res) => {
  const db = getDb();
  const users = db.prepare(
    'SELECT id, name, email, role, created_at FROM users ORDER BY id'
  ).all();
  res.json(users);
});

// GET /api/users/:id - get single user
router.get('/:id', (req, res) => {
  const db = getDb();
  const user = db.prepare(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ?'
  ).get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// POST /api/users - create user
router.post('/', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  const allowedRoles = ['admin', 'instructor', 'student'];
  const userRole = role && allowedRoles.includes(role) ? role : 'student';

  const db = getDb();
  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
    ).run(name, email, hash, userRole);
    const created = db.prepare(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?'
    ).get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email already in use' });
    }
    throw err;
  }
});

// PUT /api/users/:id - update user
router.put('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'User not found' });

  const { name, email, password, role } = req.body;
  const allowedRoles = ['admin', 'instructor', 'student'];
  const updatedName = name !== undefined ? name : existing.name;
  const updatedEmail = email !== undefined ? email : existing.email;
  const updatedRole = role && allowedRoles.includes(role) ? role : existing.role;
  const updatedPassword = password ? bcrypt.hashSync(password, 10) : existing.password;

  try {
    db.prepare(
      'UPDATE users SET name = ?, email = ?, password = ?, role = ? WHERE id = ?'
    ).run(updatedName, updatedEmail, updatedPassword, updatedRole, req.params.id);
    const updated = db.prepare(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?'
    ).get(req.params.id);
    res.json(updated);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email already in use' });
    }
    throw err;
  }
});

// DELETE /api/users/:id - delete user
router.delete('/:id', (req, res) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.status(204).send();
});

// GET /api/users/:id/enrollments - list courses a user is enrolled in
router.get('/:id/enrollments', (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const courses = db.prepare(`
    SELECT c.id, c.title, c.description, e.enrolled_at
    FROM enrollments e
    JOIN courses c ON e.course_id = c.id
    WHERE e.user_id = ?
    ORDER BY e.enrolled_at
  `).all(req.params.id);
  res.json(courses);
});

module.exports = router;
