const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');

const EconomyUser = sequelize.define('EconomyUser', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    guildId: { type: DataTypes.STRING(64), allowNull: false },
    coins: { type: DataTypes.INTEGER, defaultValue: 1000 },
    bank: { type: DataTypes.INTEGER, defaultValue: 0 },
    dailyStreak: { type: DataTypes.INTEGER, defaultValue: 0 },
    lastDaily: { type: DataTypes.DATE, allowNull: true },
    level: { type: DataTypes.INTEGER, defaultValue: 1 },
    xp: { type: DataTypes.INTEGER, defaultValue: 0 },
    inventory: { type: DataTypes.JSON, defaultValue: {} },
    lastWork: { type: DataTypes.DATE, allowNull: true }
}, {
    tableName: 'economy_users',
    timestamps: true,
    indexes: [{ unique: true, fields: ['userId', 'guildId'] }]
});

module.exports = EconomyUser;
