
const fs = require('node:fs');
const path = require('node:path');

const configFilePath = path.join(__dirname, 'autoroles_config.json');

function loadConfig() {
    try {
        if (fs.existsSync(configFilePath)) {
            const rawData = fs.readFileSync(configFilePath, 'utf-8');
            return JSON.parse(rawData || '{}');
        } else {
            fs.writeFileSync(configFilePath, '{}', 'utf-8');
            return {};
        }
    } catch (error) {
        console.error("[Autorole Config] Error al cargar la configuración:", error);
        return {};
    }
}

function saveConfig(configData) {
    try {
        const tempFilePath = configFilePath + '.tmp';
        fs.writeFileSync(tempFilePath, JSON.stringify(configData, null, 4), 'utf-8');
        fs.renameSync(tempFilePath, configFilePath);
    } catch (error) {
        console.error("[Autorole Config] Error al guardar la configuración:", error);
    }
}

function getConfig(guildId) {
    const config = loadConfig();
    return config[guildId] || {
        userRoleId: null,
        userAutoroleEnabled: false,
        botRoleId: null,
        botAutoroleEnabled: false,
    };
}

function setConfig(guildId, guildConfig) {
    const config = loadConfig();
    config[guildId] = guildConfig;
    saveConfig(config);
}

function deleteConfig(guildId) {
    const config = loadConfig();
    delete config[guildId];
    saveConfig(config);
}

module.exports = {
    getConfig,
    setConfig,
    deleteConfig,
};