const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const env = process.env.NODE_ENV || 'development';
const config = require(path.join(__dirname, '..', 'config', 'config.json'))[env];

const sequelize = new Sequelize(config.database, config.username, config.password, {
  host: config.host,
  dialect: config.dialect,
  logging: config.logging || false,
  storage: config.storage,
  define: config.define
});

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Import models
db.User = require('./user')(sequelize, Sequelize);
db.Task = require('./task')(sequelize, Sequelize);
db.Workspace = require('./workspace')(sequelize, Sequelize);

// Define associations
db.User.hasMany(db.Task, { foreignKey: 'userId', onDelete: 'CASCADE', as: 'tasks' });
db.Task.belongsTo(db.User, { foreignKey: 'userId', as: 'user' });

db.User.hasMany(db.Workspace, { foreignKey: 'userId', onDelete: 'CASCADE', as: 'workspaces' });
db.Workspace.belongsTo(db.User, { foreignKey: 'userId', as: 'user' });

db.Workspace.hasMany(db.Task, { 
  foreignKey: 'workspaceId', 
  onDelete: 'SET NULL', 
  as: 'tasks' 
});

db.Task.belongsTo(db.Workspace, { 
  foreignKey: 'workspaceId', 
  as: 'workspace' 
});

module.exports = db;