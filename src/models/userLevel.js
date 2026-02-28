const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');

const UserLevel = sequelize.define('UserLevel', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.STRING(64), allowNull: false },
    guildId: { type: DataTypes.STRING(64), allowNull: false },
    xp: { type: DataTypes.INTEGER, defaultValue: 0 },
    level: { type: DataTypes.INTEGER, defaultValue: 1 },
    totalMessages: { type: DataTypes.INTEGER, defaultValue: 0 },
    voiceTime: { type: DataTypes.INTEGER, defaultValue: 0 },
    lastMessage: { type: DataTypes.DATE, allowNull: true },
    achievements: { type: DataTypes.JSON, defaultValue: [] },
    rank: { type: DataTypes.STRING(64), defaultValue: 'Novato' }
}, {
    tableName: 'user_levels',
    timestamps: true,
    indexes: [{ unique: true, fields: ['userId', 'guildId'] }]
});

module.exports = UserLevel;
