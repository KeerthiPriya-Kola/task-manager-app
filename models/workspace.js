const { DataTypes } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  const Workspace = sequelize.define('Workspace', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: { 
      type: DataTypes.STRING, 
      allowNull: false 
    },
    color: {
      type: DataTypes.STRING,
      defaultValue: '#6366f1'
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    }
  }, { 
    tableName: 'Workspaces', 
    timestamps: true 
  });

  return Workspace;
};