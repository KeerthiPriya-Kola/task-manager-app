const { DataTypes } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  const Task = sequelize.define('Task', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    title: { 
      type: DataTypes.STRING, 
      allowNull: false 
    },
    isCompleted: { 
      type: DataTypes.BOOLEAN, 
      defaultValue: false 
    },
    reminderTime: { 
      type: DataTypes.DATE, 
      allowNull: true 
    },
    workspaceId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Workspaces',
        key: 'id'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'Tasks',
    timestamps: true,
    updatedAt: false
  });

  return Task;
};