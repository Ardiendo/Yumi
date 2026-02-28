const { DataTypes } = require('sequelize');
const { sequelize } = require('../utils/database');

/**
 * Persistencia de la configuración de antiraid para cada servidor.
 * La lista blanca se almacena como JSON (array de IDs) y se convierte a Set al cargar.
 */
const AntiraidConfig = sequelize.define('AntiraidConfig', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    guildId: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    threshold: { type: DataTypes.INTEGER, defaultValue: 5 },
    timeWindow: { type: DataTypes.INTEGER, defaultValue: 60 },
    kickEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    banEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    roleProtection: { type: DataTypes.BOOLEAN, defaultValue: true },
    action: { type: DataTypes.STRING(10), defaultValue: 'kick' },
    whitelist: { type: DataTypes.JSON, defaultValue: [] }
}, {
    tableName: 'antiraid_configs',
    timestamps: true,
    indexes: [{ unique: true, fields: ['guildId'] }]
});

module.exports = AntiraidConfig;
