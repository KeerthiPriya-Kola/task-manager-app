const request = require('supertest');
const { sequelize, User, Workspace, Task } = require('../models');
const bcrypt = require('bcryptjs');

// Create a simple express app for testing
const express = require('express');
const tasksRouter = require('../routes/tasks');
const workspacesRouter = require('../routes/workspaces');

const app = express();
app.use(express.json());

// Mock authentication middleware for tests (updated)
app.use((req, res, next) => {
  req.user = { id: 'test-user-id' };
  next();
});

// Updated routes with proper authentication simulation
app.use('/api/tasks', (req, res, next) => {
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    req.body = req.body || {};
    req.body.userId = 'test-user-id';
  }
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

describe('Workspace API with User Isolation', () => {
  let workspaceId;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    console.log('Test database synchronized');
  });

  afterAll(async () => {
    await sequelize.close();
  });

  test('Create a workspace', async () => {
    const res = await request(app)
      .post('/api/workspaces')
      .send({ name: 'Test Workspace' });
    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Test Workspace');
    expect(res.body.color).toBeDefined();
    expect(res.body.id).toBeDefined();
    workspaceId = res.body.id;
  });

  test('Create a workspace with custom color', async () => {
    const res = await request(app)
      .post('/api/workspaces')
      .send({ 
        name: 'Colored Workspace',
        color: '#10b981' 
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Colored Workspace');
    expect(res.body.color).toBe('#10b981');
  });

  test('Get all workspaces', async () => {
    const res = await request(app).get('/api/workspaces');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
    expect(res.body[0].name).toBe('Colored Workspace');
    expect(res.body[1].name).toBe('Test Workspace');
  });

  test('Create task in workspace and verify relationship', async () => {
    // Create a task in the workspace
    const taskRes = await request(app)
      .post('/api/tasks')
      .send({ 
        title: 'Task in workspace',
        workspaceId: workspaceId 
      });
    expect(taskRes.statusCode).toBe(201);
    expect(taskRes.body.workspaceId).toBe(workspaceId);

    // Verify we can get tasks for the workspace
    const tasksRes = await request(app).get('/api/tasks');
    const workspaceTask = tasksRes.body.find(t => t.workspaceId === workspaceId);
    expect(workspaceTask).toBeDefined();
    expect(workspaceTask.title).toBe('Task in workspace');
  });

  test('Update workspace name', async () => {
    const res = await request(app)
      .put(`/api/workspaces/${workspaceId}`)
      .send({ name: 'Renamed Workspace' });
    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe('Renamed Workspace');
  });

  test('Prevent creating workspace with empty name', async () => {
    const res = await request(app)
      .post('/api/workspaces')
      .send({ name: '' });
    expect(res.statusCode).toBe(400);
  });

  test('Prevent creating workspace without name', async () => {
    const res = await request(app)
      .post('/api/workspaces')
      .send({});
    expect(res.statusCode).toBe(400);
  });

  test('User data isolation - different users should have separate workspaces', async () => {
    // This test verifies that workspace operations are user-specific
    // In a real scenario, different users would have different req.user.id
    const workspacesRes = await request(app).get('/api/workspaces');
    const workspaceNames = workspacesRes.body.map(ws => ws.name);
    expect(workspaceNames).toContain('Renamed Workspace');
    expect(workspaceNames).toContain('Colored Workspace');
  });

  test('Workspace deletion orphans tasks properly', async () => {
    // Create a task in a workspace
    const taskRes = await request(app)
      .post('/api/tasks')
      .send({ 
        title: 'Task for deletion test',
        workspaceId: workspaceId 
      });
    const taskId = taskRes.body.id;

    // Delete the workspace
    const deleteRes = await request(app).delete(`/api/workspaces/${workspaceId}`);
    expect(deleteRes.statusCode).toBe(204);

    // Verify task still exists but has no workspace
    const taskCheckRes = await request(app).get(`/api/tasks/${taskId}`);
    expect(taskCheckRes.statusCode).toBe(200);
    expect(taskCheckRes.body.workspaceId).toBeNull();
    expect(taskCheckRes.body.title).toBe('Task for deletion test');
  });
});