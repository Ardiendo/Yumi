const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');

const GuildConfig = sequelize.define('GuildConfig', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    guildId: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    logsEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    logChannelId: { type: DataTypes.STRING(64), allowNull: true },
    logEvents: { type: DataTypes.JSON, defaultValue: [] }
}, {
    tableName: 'guild_configs',
    timestamps: true,
    indexes: [{ unique: true, fields: ['guildId'] }]
});

module.exports = GuildConfig;
