const { Workspace, Task } = require('../models');

class WorkspaceDAO {
  static async getAllWorkspaces(userId) {
    try {
      const workspaces = await Workspace.findAll({
        where: { userId },
        order: [['createdAt', 'DESC']]
      });
      
      return workspaces.map(ws => ({
        id: ws.id,
        name: ws.name,
        color: ws.color,
        userId: ws.userId,
        createdAt: ws.createdAt
      }));
    } catch (error) {
      throw new Error('Failed to fetch workspaces: ' + error.message);
    }
  }

  static async getWorkspaceById(id, userId) {
    try {
      const workspace = await Workspace.findOne({
        where: { id, userId },
        include: [{ model: Task, as: 'tasks' }]
      });
      if (!workspace) return null;

      return {
        id: workspace.id,
        name: workspace.name,
        color: workspace.color,
        userId: workspace.userId,
        createdAt: workspace.createdAt,
        tasks: workspace.tasks.map(task => ({
          id: task.id,
          title: task.title,
          isCompleted: task.isCompleted,
          reminderTime: task.reminderTime,
          createdAt: task.createdAt
        }))
      };
    } catch (error) {
      throw new Error('Failed to fetch workspace: ' + error.message);
    }
  }

  static async createWorkspace(workspaceData, userId) {
    try {
      const workspace = await Workspace.create({
        name: workspaceData.name,
        color: workspaceData.color || `#${Math.floor(Math.random()*16777215).toString(16)}`,
        userId: userId
      });

      return {
        id: workspace.id,
        name: workspace.name,
        color: workspace.color,
        userId: workspace.userId,
        createdAt: workspace.createdAt
      };
    } catch (error) {
      throw new Error('Failed to create workspace: ' + error.message);
    }
  }

  static async deleteWorkspace(id, userId) {
    try {
      const workspace = await Workspace.findOne({ where: { id, userId } });
      if (!workspace) return false;

      // Set workspaceId to null for all tasks in this workspace
      await Task.update({ workspaceId: null }, { 
        where: { workspaceId: id, userId } 
      });

      await workspace.destroy();
      return true;
    } catch (error) {
      throw new Error('Failed to delete workspace: ' + error.message);
    }
  }

  static async updateWorkspace(id, updates, userId) {
    try {
      const workspace = await Workspace.findOne({ where: { id, userId } });
      if (!workspace) return null;

      await workspace.update(updates);
      const updatedWorkspace = await this.getWorkspaceById(id, userId);
      return updatedWorkspace;
    } catch (error) {
      throw new Error('Failed to update workspace: ' + error.message);
    }
  }
}

module.exports = WorkspaceDAO;