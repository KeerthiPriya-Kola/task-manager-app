const { Task, Workspace } = require('../models');

class TaskDAO {
  static async getAllTasks(userId) {
    try {
      const tasks = await Task.findAll({ 
        where: { userId },
        include: [{ model: Workspace, as: 'workspace' }],
        order: [['createdAt', 'DESC']] 
      });
      return tasks.map(task => ({
        id: task.id,
        title: task.title,
        isCompleted: task.isCompleted,
        reminderTime: task.reminderTime,
        workspaceId: task.workspaceId,
        userId: task.userId,
        createdAt: task.createdAt,
        workspace: task.workspace ? {
          id: task.workspace.id,
          name: task.workspace.name,
          color: task.workspace.color
        } : null
      }));
    } catch (error) {
      throw new Error('Failed to fetch tasks: ' + error.message);
    }
  }

  static async getTaskById(id, userId) {
    try {
      const task = await Task.findOne({
        where: { id, userId },
        include: [{ model: Workspace, as: 'workspace' }]
      });
      if (!task) return null;
      
      return {
        id: task.id,
        title: task.title,
        isCompleted: task.isCompleted,
        reminderTime: task.reminderTime,
        workspaceId: task.workspaceId,
        userId: task.userId,
        createdAt: task.createdAt,
        workspace: task.workspace ? {
          id: task.workspace.id,
          name: task.workspace.name,
          color: task.workspace.color
        } : null
      };
    } catch (error) {
      throw new Error('Failed to fetch task: ' + error.message);
    }
  }

  static async createTask(taskData, userId) {
    try {
      const task = await Task.create({
        title: taskData.title,
        isCompleted: taskData.isCompleted || false,
        reminderTime: taskData.reminderTime,
        workspaceId: taskData.workspaceId,
        userId: userId,
        createdAt: new Date()
      });

      const createdTask = await this.getTaskById(task.id, userId);
      return createdTask;
    } catch (error) {
      throw new Error('Failed to create task: ' + error.message);
    }
  }

  static async updateTask(id, updates, userId) {
    try {
      const task = await Task.findOne({ where: { id, userId } });
      if (!task) return null;

      await task.update(updates);
      const updatedTask = await this.getTaskById(id, userId);
      return updatedTask;
    } catch (error) {
      throw new Error('Failed to update task: ' + error.message);
    }
  }

  static async deleteTask(id, userId) {
    try {
      const task = await Task.findOne({ where: { id, userId } });
      if (!task) return false;

      await task.destroy();
      return true;
    } catch (error) {
      throw new Error('Failed to delete task: ' + error.message);
    }
  }

  static async getTasksByWorkspace(workspaceId, userId) {
    try {
      const tasks = await Task.findAll({
        where: { workspaceId, userId },
        include: [{ model: Workspace, as: 'workspace' }],
        order: [['createdAt', 'DESC']]
      });
      
      return tasks.map(task => ({
        id: task.id,
        title: task.title,
        isCompleted: task.isCompleted,
        reminderTime: task.reminderTime,
        workspaceId: task.workspaceId,
        userId: task.userId,
        createdAt: task.createdAt,
        workspace: task.workspace ? {
          id: task.workspace.id,
          name: task.workspace.name,
          color: task.workspace.color
        } : null
      }));
    } catch (error) {
      throw new Error('Failed to fetch workspace tasks: ' + error.message);
    }
  }
}

module.exports = TaskDAO;