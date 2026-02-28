const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');

const Avatar = sequelize.define('Avatar', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    avatarURL: { type: DataTypes.STRING(512), allowNull: true },
    lastUpdated: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
    tableName: 'avatars',
    timestamps: true,
    indexes: [{ unique: true, fields: ['userId'] }]
});

module.exports = Avatar;
