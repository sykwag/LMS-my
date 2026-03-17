'use strict';

const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');

const usersRouter = require('./routes/users');
const coursesRouter = require('./routes/courses');
const enrollmentsRouter = require('./routes/enrollments');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});

function createApp() {
  const app = express();

  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use('/api', apiLimiter);
  app.use('/api/users', usersRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/enrollments', enrollmentsRouter);

  // Error handler
  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
