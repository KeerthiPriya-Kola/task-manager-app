const request = require('supertest');
const { sequelize, User } = require('../models');
const bcrypt = require('bcryptjs');

// Create a simple express app for testing
const express = require('express');
const app = express();
app.use(express.json());

// Auth routes (updated to match new server.js)
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      password: hashedPassword
    });

    res.status(201).json({ 
      message: 'User created successfully',
      userId: user.id,
      username: user.username
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = await User.findOne({ where: { username } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid username' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    res.json({ 
      message: 'Login successful',
      userId: user.id,
      username: user.username
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

describe('Authentication System', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
    console.log('Test database synchronized');
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('User Registration', () => {
    test('Register new user successfully', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({ username: 'newuser', password: 'password123' });
      
      expect(res.statusCode).toBe(201);
      expect(res.body.message).toBe('User created successfully');
      expect(res.body.userId).toBeDefined();
      expect(res.body.username).toBe('newuser');
    });

    test('Prevent duplicate username registration', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({ username: 'newuser', password: 'differentpassword' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Username already exists');
    });

    test('Prevent registration with missing username', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({ password: 'password123' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Username and password required');
    });

    test('Prevent registration with missing password', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({ username: 'anotheruser' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Username and password required');
    });

    test('Prevent registration with empty credentials', async () => {
      const res = await request(app)
        .post('/api/register')
        .send({ username: '', password: '' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Username and password required');
    });
  });

  describe('User Login', () => {
    test('Login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ username: 'newuser', password: 'password123' });
      
      expect(res.statusCode).toBe(200);
      expect(res.body.message).toBe('Login successful');
      expect(res.body.userId).toBeDefined();
      expect(res.body.username).toBe('newuser');
    });

    test('Prevent login with invalid username', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ username: 'nonexistent', password: 'password123' });
      
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe('Invalid username');
    });

    test('Prevent login with invalid password', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ username: 'newuser', password: 'wrongpassword' });
      
      expect(res.statusCode).toBe(401);
      expect(res.body.error).toBe('Invalid password');
    });

    test('Prevent login with missing username', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ password: 'password123' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Username and password required');
    });

    test('Prevent login with missing password', async () => {
      const res = await request(app)
        .post('/api/login')
        .send({ username: 'newuser' });
      
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Username and password required');
    });
  });

  describe('Password Security', () => {
    test('Passwords are hashed in database', async () => {
      const user = await User.findOne({ where: { username: 'newuser' } });
      expect(user.password).not.toBe('password123');
      expect(user.password.length).toBeGreaterThan(20); // bcrypt hash length
      
      // Verify we can still check the password
      const validPassword = await bcrypt.compare('password123', user.password);
      expect(validPassword).toBe(true);
    });
  });
});