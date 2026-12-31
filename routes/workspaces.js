const express = require('express');
const router = express.Router();
const WorkspaceDAO = require('../dao/workspaceDAO');

// GET all workspaces
router.get('/', async (req, res) => {
  try {
    const workspaces = await WorkspaceDAO.getAllWorkspaces(req.user.id);
    res.json(workspaces);
  } catch (error) {
    console.error('Error fetching workspaces:', error);
    res.status(500).json({ error: 'Failed to fetch workspaces' });
  }
});

// POST create new workspace
router.post('/', async (req, res) => {
  try {
    const { name, color } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Workspace name is required' });
    }

    const workspaceData = {
      name: name.trim(),
      color: color
    };

    const workspace = await WorkspaceDAO.createWorkspace(workspaceData, req.user.id);
    res.status(201).json(workspace);
  } catch (error) {
    console.error('Error creating workspace:', error);
    res.status(500).json({ error: 'Failed to create workspace' });
  }
});

// PUT update workspace
router.put('/:id', async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Workspace name is required' });
    }

    const workspace = await WorkspaceDAO.updateWorkspace(req.params.id, { name: name.trim() }, req.user.id);
    if (workspace) {
      res.json(workspace);
    } else {
      res.status(404).json({ error: 'Workspace not found' });
    }
  } catch (error) {
    console.error('Error updating workspace:', error);
    res.status(500).json({ error: 'Failed to update workspace' });
  }
});

// DELETE workspace
router.delete('/:id', async (req, res) => {
  try {
    const success = await WorkspaceDAO.deleteWorkspace(req.params.id, req.user.id);
    if (success) {
      res.status(204).send();
    } else {
      res.status(404).json({ error: 'Workspace not found' });
    }
  } catch (error) {
    console.error('Error deleting workspace:', error);
    res.status(500).json({ error: 'Failed to delete workspace' });
  }
});

module.exports = router;