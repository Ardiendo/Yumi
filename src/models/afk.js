const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');

const AFKUser = sequelize.define('AFKUser', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    reason: { type: DataTypes.STRING(512), defaultValue: 'No se especificó razón.' },
    timestamp: { type: DataTypes.BIGINT, defaultValue: () => Date.now() }
}, {
    tableName: 'afk_users',
    timestamps: true,
    indexes: [{ unique: true, fields: ['userId'] }]
});

module.exports = AFKUser;
