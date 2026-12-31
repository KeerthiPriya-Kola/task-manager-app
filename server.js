const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const tasksRouter = require('./routes/tasks');
const workspacesRouter = require('./routes/workspaces');
const { sequelize, User, Task, Workspace } = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// FIXED: Better authentication middleware that works with both GET and POST
const authenticateUser = async (req, res, next) => {
  try {
    // Try to get userId from body (POST requests) or query (GET requests)
    const userId = req.body.userId || req.query.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(401).json({ error: 'Invalid user' });
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authentication failed' });
  }
};

// FIXED: Auth routes with consistent error response format
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Username and password are required' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false,
        error: 'Password must be at least 6 characters' 
      });
    }

    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) {
      return res.status(409).json({ 
        success: false,
        error: 'Username already exists' 
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      password: hashedPassword
    });

    res.status(201).json({ 
      success: true,
      userId: user.id,
      username: user.username
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Registration failed' 
    });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Username and password are required' 
      });
    }

    const user = await User.findOne({ where: { username } });
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid username or password' 
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid username or password' 
      });
    }

    res.json({ 
      success: true,
      userId: user.id,
      username: user.username
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed' 
    });
  }
});

app.post('/api/delete-account', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;

    // Delete all user's tasks and workspaces
    await Task.destroy({ where: { userId } });
    await Workspace.destroy({ where: { userId } });
    await User.destroy({ where: { id: userId } });

    res.json({ 
      success: true,
      message: 'Account deleted successfully' 
    });
  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Account deletion failed' 
    });
  }
});

// FIXED: Protected routes with proper authentication
app.use('/api/tasks', (req, res, next) => {
  // For GET requests, we need to handle userId differently
  if (req.method === 'GET') {
    req.body = req.body || {};
    req.body.userId = req.query.userId;
  }
  authenticateUser(req, res, next);
}, tasksRouter);

app.use('/api/workspaces', (req, res, next) => {
  if (req.method === 'GET') {
    req.body = req.body || {};
    req.body.userId = req.query.userId;
  }
  authenticateUser(req, res, next);
}, workspacesRouter);

// Serve frontend for all other routes (SPA support)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    success: false,
    error: 'Internal server error' 
  });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'API endpoint not found' 
  });
});

// Start server
async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected successfully');
    
    await sequelize.sync({ force: false });
    console.log('✅ Database synchronized');
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`🔐 Authentication endpoints: /api/login, /api/register`);
      console.log(`📊 Task Manager API available at:`);
      console.log(`   GET/POST/PUT/DELETE /api/tasks`);
      console.log(`   GET/POST/DELETE /api/workspaces`);
    });
  } catch (error) {
    console.error('❌ Unable to start server:', error);
    process.exit(1);
  }
}

startServer();