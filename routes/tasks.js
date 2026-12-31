const express = require('express');
const router = express.Router();
const TaskDAO = require('../dao/taskDAO');

// GET all tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await TaskDAO.getAllTasks(req.user.id);
    res.json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// GET task by ID
router.get('/:id', async (req, res) => {
  try {
    const task = await TaskDAO.getTaskById(req.params.id, req.user.id);
    if (task) {
      res.json(task);
    } else {
      res.status(404).json({ error: 'Task not found' });
    }
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// POST create new task
router.post('/', async (req, res) => {
  try {
    const { title, reminderTime, workspaceId } = req.body;
    
    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const taskData = {
      title: title.trim(),
      reminderTime: reminderTime ? new Date(reminderTime) : null,
      workspaceId: workspaceId || null
    };

    const task = await TaskDAO.createTask(taskData, req.user.id);
    res.status(201).json(task);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT update task
router.put('/:id', async (req, res) => {
  try {
    const { title, isCompleted, reminderTime, workspaceId } = req.body;
    
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (isCompleted !== undefined) updates.isCompleted = isCompleted;
    if (reminderTime !== undefined) {
      updates.reminderTime = reminderTime ? new Date(reminderTime) : null;
    }
    if (workspaceId !== undefined) updates.workspaceId = workspaceId;

    const task = await TaskDAO.updateTask(req.params.id, updates, req.user.id);
    if (task) {
      res.json(task);
    } else {
      res.status(404).json({ error: 'Task not found' });
    }
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE task
router.delete('/:id', async (req, res) => {
  try {
    const success = await TaskDAO.deleteTask(req.params.id, req.user.id);
    if (success) {
      res.status(204).send();
    } else {
      res.status(404).json({ error: 'Task not found' });
    }
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;