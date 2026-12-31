const request = require('supertest');
const { sequelize, User, Task, Workspace } = require('../models');
const bcrypt = require('bcryptjs');

// Create a simple express app for testing
const express = require('express');
const tasksRouter = require('../routes/tasks');
const workspacesRouter = require('../routes/workspaces');

const app = express();
app.use(express.json());

// Mock authentication middleware for tests (updated to match new auth system)
app.use((req, res, next) => {
  // Simulate authenticated user
  req.user = { id: 'test-user-id' };
  next();
});

// Updated routes with proper authentication simulation
app.use('/api/tasks', (req, res, next) => {
  // Add userId to body for POST/PUT/DELETE requests
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    req.body = req.body || {};
    req.body.userId = 'test-user-id';
  }
  // For GET requests, add userId to query
  if (req.method === 'GET') {
    req.query.userId = 'test-user-id';
  }
  next();
}, tasksRouter);

app.use('/api/workspaces', (req, res, next) => {
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    req.body = req.body || {};
    req.body.userId = 'test-user-id';
  }
  if (req.method === 'GET') {
    req.query.userId = 'test-user-id';
  }
  next();
}, workspacesRouter);

// Auth routes for testing
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username, password: hashedPassword });
    res.status(201).json({ userId: user.id, username: user.username });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ where: { username } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json({ userId: user.id, username: user.username });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

describe('Task Manager API with Authentication', () => {
  let testUserId;
  let taskId;
  let workspaceId;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    console.log('Test database synchronized');
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('Authentication', () => {
    test('Register new user', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({ username: 'testuser', password: 'testpass123' });
      expect(res.statusCode).toBe(201);
      expect(res.body.userId).toBeDefined();
      expect(res.body.username).toBe('testuser');
      testUserId = res.body.userId;
    });

    test('Login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ username: 'testuser', password: 'testpass123' });
      expect(res.statusCode).toBe(200);
      expect(res.body.userId).toBe(testUserId);
    });

    test('Login with invalid credentials', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ username: 'testuser', password: 'wrongpass' });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('Workspace Operations', () => {
    test('Create a workspace', async () => {
      const res = await request(app)
        .post('/api/workspaces')
        .send({ name: 'Test Workspace', color: '#6366f1' });
      expect(res.statusCode).toBe(201);
      expect(res.body.name).toBe('Test Workspace');
      workspaceId = res.body.id;
    });

    test('Get all workspaces', async () => {
      const res = await request(app).get('/api/workspaces');
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
    });

    test('Update workspace name', async () => {
      const res = await request(app)
        .put(`/api/workspaces/${workspaceId}`)
        .send({ name: 'Updated Workspace' });
      expect(res.statusCode).toBe(200);
      expect(res.body.name).toBe('Updated Workspace');
    });

    test('Create workspace with empty name should fail', async () => {
      const res = await request(app)
        .post('/api/workspaces')
        .send({ name: '' });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('Task Operations', () => {
    test('Create a task without workspace', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({ title: 'Test Task without workspace' });
      expect(res.statusCode).toBe(201);
      expect(res.body.title).toBe('Test Task without workspace');
      expect(res.body.workspaceId).toBeNull();
      taskId = res.body.id;
    });

    test('Create a task with workspace', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({ 
          title: 'Test Task with workspace',
          workspaceId: workspaceId 
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.title).toBe('Test Task with workspace');
      expect(res.body.workspaceId).toBe(workspaceId);
    });

    test('Create a task with reminder', async () => {
      const reminderTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const res = await request(app)
        .post('/api/tasks')
        .send({ 
          title: 'Test Task with reminder',
          reminderTime: reminderTime
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.title).toBe('Test Task with reminder');
      expect(res.body.reminderTime).toBe(reminderTime);
    });

    test('Get all tasks', async () => {
      const res = await request(app).get('/api/tasks');
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(3);
    });

    test('Get task by ID', async () => {
      const res = await request(app).get(`/api/tasks/${taskId}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBe(taskId);
      expect(res.body.title).toBe('Test Task without workspace');
    });

    test('Update task title', async () => {
      const res = await request(app)
        .put(`/api/tasks/${taskId}`)
        .send({ title: 'Updated Task Title' });
      expect(res.statusCode).toBe(200);
      expect(res.body.title).toBe('Updated Task Title');
    });

    test('Mark task as completed', async () => {
      const res = await request(app)
        .put(`/api/tasks/${taskId}`)
        .send({ isCompleted: true });
      expect(res.statusCode).toBe(200);
      expect(res.body.isCompleted).toBe(true);
    });

    test('Update task workspace', async () => {
      const res = await request(app)
        .put(`/api/tasks/${taskId}`)
        .send({ workspaceId: workspaceId });
      expect(res.statusCode).toBe(200);
      expect(res.body.workspaceId).toBe(workspaceId);
    });

    test('Remove task reminder', async () => {
      const res = await request(app)
        .put(`/api/tasks/${taskId}`)
        .send({ reminderTime: null });
      expect(res.statusCode).toBe(200);
      expect(res.body.reminderTime).toBeNull();
    });

    test('Delete a task', async () => {
      const res = await request(app).delete(`/api/tasks/${taskId}`);
      expect(res.statusCode).toBe(204);
    });

    test('Return 404 for non-existent task', async () => {
      const res = await request(app).get('/api/tasks/non-existent-id');
      expect(res.statusCode).toBe(404);
    });

    test('Prevent creating task with empty title', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({ title: '' });
      expect(res.statusCode).toBe(400);
    });

    test('Prevent creating task without title', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({});
      expect(res.statusCode).toBe(400);
    });
  });

  describe('Workspace Deletion', () => {
    test('Delete workspace and verify tasks are orphaned', async () => {
      // First create a task in the workspace
      const taskRes = await request(app)
        .post('/api/tasks')
        .send({ 
          title: 'Task to be orphaned',
          workspaceId: workspaceId 
        });
      const orphanTaskId = taskRes.body.id;

      // Delete the workspace
      const deleteRes = await request(app).delete(`/api/workspaces/${workspaceId}`);
      expect(deleteRes.statusCode).toBe(204);

      // Verify the task still exists but has no workspace
      const taskCheckRes = await request(app).get(`/api/tasks/${orphanTaskId}`);
      expect(taskCheckRes.statusCode).toBe(200);
      expect(taskCheckRes.body.workspaceId).toBeNull();
    });

    test('Return 404 for non-existent workspace deletion', async () => {
      const res = await request(app).delete('/api/workspaces/non-existent-id');
      expect(res.statusCode).toBe(404);
    });
  });
});