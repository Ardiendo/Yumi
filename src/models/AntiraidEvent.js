const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');


const AntiraidEvent = sequelize.define('AntiraidEvent', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    guildId: { type: DataTypes.STRING(64), allowNull: false },
    count: { type: DataTypes.INTEGER, allowNull: false },
    timeWindow: { type: DataTypes.INTEGER, allowNull: false },
    action: { type: DataTypes.STRING(10), allowNull: false }
}, {
    tableName: 'antiraid_events',
    timestamps: true
});

module.exports = AntiraidEvent;
