const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const logger = require('../utils/logger');
const { version: yumiVersion } = require('../package.json');
const AntiraidConfigModel = require('../models/AntiraidConfig');
const AntiraidEvent = require('../models/AntiraidEvent');
const { EventEmitter } = require('events');

// emitter for external consumers (e.g. logsHandler or other modules)
const antiEmitter = new EventEmitter();

// helper for embed colors
function getRandomColor() {
    return Math.floor(Math.random() * 0xffffff);
}

const DEFAULT_CONFIG = {
    enabled: true,
    threshold: 5, // número de miembros nuevos en la ventana de tiempo
    timeWindow: 60, // segundos
    kickEnabled: true, // auto-kick usuarios sospechosos
    banEnabled: false, // auto-ban en lugar de kick
    roleProtection: true, // proteger roles altos de spam
    action: 'kick', // 'kick' | 'ban' | 'none'
    whitelist: new Set() // usuarios/roles permitidos
};

// simple in-memory cache to avoid hitting DB on every join
const CONFIG_CACHE = new Map();

async function getGuildConfig(guildId) {
    if (CONFIG_CACHE.has(guildId)) {
        return CONFIG_CACHE.get(guildId);
    }
    let db = await AntiraidConfigModel.findOne({ where: { guildId } });
    if (!db) {
        db = await AntiraidConfigModel.create({ guildId });
    }
    const config = {
        enabled: db.enabled,
        threshold: db.threshold,
        timeWindow: db.timeWindow,
        kickEnabled: db.kickEnabled,
        banEnabled: db.banEnabled,
        roleProtection: db.roleProtection,
        action: db.action,
        whitelist: new Set(db.whitelist || []),
        _db: db
    };
    CONFIG_CACHE.set(guildId, config);
    return config;
}

async function saveGuildConfig(guildId, config) {
    const db = config._db || await AntiraidConfigModel.findOne({ where: { guildId } });
    if (!db) return;
    db.enabled = config.enabled;
    db.threshold = config.threshold;
    db.timeWindow = config.timeWindow;
    db.kickEnabled = config.kickEnabled;
    db.banEnabled = config.banEnabled;
    db.roleProtection = config.roleProtection;
    db.action = config.action;
    db.whitelist = Array.from(config.whitelist);
    await db.save();
}


module.exports = {
    data: new SlashCommandBuilder()
        .setName('antiraid')
        .setDescription('🛡️ Sistema de protección contra raids')
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Ver estado del antiraid')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('toggle')
                .setDescription('Activar/desactivar antiraid')
                .addBooleanOption(option =>
                    option.setName('activar')
                        .setDescription('Activar o desactivar')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('config')
                .setDescription('Configurar antiraid')
                .addIntegerOption(option =>
                    option.setName('threshold')
                        .setDescription('Número de nuevos miembros para activar alarma')
                        .setRequired(false)
                        .setMinValue(2)
                        .setMaxValue(50)
                )
                .addIntegerOption(option =>
                    option.setName('ventana')
                        .setDescription('Segundos para contar miembros nuevos')
                        .setRequired(false)
                        .setMinValue(10)
                        .setMaxValue(600)
                )
                .addBooleanOption(option =>
                    option.setName('auto_kick')
                        .setDescription('Activar auto-kick de usuarios sospechosos')
                        .setRequired(false)
                )
                .addBooleanOption(option =>
                    option.setName('ban_enabled')
                        .setDescription('En lugar de kick, banear miembros')
                        .setRequired(false)
                )
                .addBooleanOption(option =>
                    option.setName('role_protection')
                        .setDescription('Proteger miembros con roles altos')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('reset')
                .setDescription('Restaurar configuración a valores por defecto')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('whitelist')
                .setDescription('Operaciones con la whitelist')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario a añadir/remover')
                        .setRequired(false)
                )
                .addRoleOption(option =>
                    option.setName('rol')
                        .setDescription('Rol a añadir/remover')
                        .setRequired(false)
                )
                .addBooleanOption(option =>
                    option.setName('listar')
                        .setDescription('Listar elementos de la whitelist')
                        .setRequired(false)
                )
                .addBooleanOption(option =>
                    option.setName('limpiar')
                        .setDescription('Remover todos los elementos de la whitelist')
                        .setRequired(false)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        // Verificar permisos de moderador
        if (!interaction.member.permissions.has('MANAGE_GUILD')) {
            return interaction.reply({
                embeds: [createErrorEmbed('❌ Permisos Insuficientes', 'Necesitas permisos de administrador para usar este comando.')],
                ephemeral: true
            });
        }

        try {
            switch (subcommand) {
                case 'status':
                    await showStatus(interaction);
                    break;
                case 'toggle':
                    await toggleAntiraid(interaction);
                    break;
                case 'config':
                    await configureAntiraid(interaction);
                    break;
                case 'reset':
                    await resetAntiraid(interaction);
                    break;
                case 'whitelist':
                    await manageWhitelist(interaction);
                    break;
            }
        } catch (error) {
            logger.error(`❌ Error en /antiraid: ${error.message}`);
            await interaction.reply({
                embeds: [createErrorEmbed('❌ Error', 'Hubo un error al procesar el comando antiraid.')],
                ephemeral: true
            });
        }
    }
};

async function showStatus(interaction) {
    const config = await getGuildConfig(interaction.guildId);
    const guildMemberCount = interaction.guild.memberCount;

    const embed = new EmbedBuilder()
        .setColor(getRandomColor())
        .setTitle('🛡️ Estado del Sistema Antiraid')
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
            { name: '🟢 Estado', value: config.enabled ? '✅ Activado' : '❌ Desactivado', inline: true },
            { name: '🚨 Threshold', value: `${config.threshold} miembros nuevos`, inline: true },
            { name: '⏱️ Ventana de Tiempo', value: `${config.timeWindow} segundos`, inline: true },
            { name: '👢 Auto-kick', value: config.kickEnabled ? '✅ Sí' : '❌ No', inline: true },
            { name: '⛔ Auto-ban', value: config.banEnabled ? '✅ Sí' : '❌ No', inline: true },
            { name: '🔒 Protección de Roles', value: config.roleProtection ? '✅ Activa' : '❌ Inactiva', inline: true },
            { name: '⚙️ Acción', value: config.action.toUpperCase(), inline: true },
            { name: '👥 Miembros del Servidor', value: `${guildMemberCount}`, inline: true },
            { name: '⚪ En Whitelist', value: `${config.whitelist.size} usuarios/roles protegidos`, inline: false }
        )
        .setFooter({ text: `Yumi v${yumiVersion} | Sistema Antiraid` })
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });
}

async function toggleAntiraid(interaction) {
    const config = await getGuildConfig(interaction.guildId);
    const activar = interaction.options.getBoolean('activar');

    config.enabled = activar;
    await saveGuildConfig(interaction.guildId, config);

    const embed = new EmbedBuilder()
        .setColor(getRandomColor())
        .setTitle(activar ? '✅ Antiraid Activado' : '❌ Antiraid Desactivado')
        .setDescription(activar ?
            'El sistema de protección contra raids está **activo**. Se monitorizarán nuevos miembros y se activarán acciones configuradas si se detecte un patrón de raid.' :
            'El sistema de protección contra raids está **inactivo**. No se tomarán acciones automáticas.')
        .setFooter({ text: `Yumi v${yumiVersion} | Cambios de Configuración` })
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });
}

// restaura configuración a los valores por defecto
aasync function resetAntiraid(interaction) {
    CONFIG_CACHE.delete(interaction.guildId);
    await AntiraidConfigModel.destroy({ where: { guildId: interaction.guildId } });
    const embed = new EmbedBuilder()
        .setColor(getRandomColor())
        .setTitle('♻️ Configuración Restablecida')
        .setDescription('La configuración de antiraid ha sido restaurada a los valores predeterminados.')
        .setFooter({ text: `Yumi v${yumiVersion} | Sistema Antiraid` })
        .setTimestamp();
    await interaction.reply({ embeds: [embed] });
}

async function configureAntiraid(interaction) {
    const config = getGuildConfig(interaction.guildId);
    const newThreshold = interaction.options.getInteger('threshold');
    const newTimeWindow = interaction.options.getInteger('ventana');
    const newAutoKick = interaction.options.getBoolean('auto_kick');
    const newBan = interaction.options.getBoolean('ban_enabled');
    const newRoleProt = interaction.options.getBoolean('role_protection');

    let changes = [];

    if (newThreshold !== null) {
        config.threshold = newThreshold;
        changes.push(`📊 Threshold: ${newThreshold} miembros nuevos`);
    }
    if (newTimeWindow !== null) {
        config.timeWindow = newTimeWindow;
        changes.push(`⏱️ Ventana: ${newTimeWindow} segundos`);
    }
    if (newAutoKick !== null) {
        config.kickEnabled = newAutoKick;
        changes.push(`👢 Auto-kick: ${newAutoKick ? '✅ Activado' : '❌ Desactivado'}`);
    }
    if (newBan !== null) {
        config.banEnabled = newBan;
        changes.push(`⛔ Auto-ban: ${newBan ? '✅ Activado' : '❌ Desactivado'}`);
        config.action = newBan ? 'ban' : 'kick';
    }
    if (newRoleProt !== null) {
        config.roleProtection = newRoleProt;
        changes.push(`🔒 Protección de roles: ${newRoleProt ? '✅ Activa' : '❌ Inactiva'}`);
    }

    ANTIRAID_CONFIG.set(interaction.guildId, config);

    const embed = new EmbedBuilder()
        .setColor(getRandomColor())
        .setTitle('⚙️ Configuración Actualizada')
        .setDescription(changes.length > 0
            ? `Se han actualizado los siguientes parámetros:\n\n${changes.map(c => `• ${c}`).join('\n')}`
            : '❌ No se especificaron cambios.')
        .addFields(
            {
                name: '📋 Configuración Actual', value: `\`\`\`
Threshold: ${config.threshold} miembros
Ventana: ${config.timeWindow}s
Auto-kick: ${config.kickEnabled ? 'Sí' : 'No'}
Auto-ban: ${config.banEnabled ? 'Sí' : 'No'}
Roles Protegidos: ${config.roleProtection ? 'Sí' : 'No'}
Acción: ${config.action.toUpperCase()}
\`\`\``, inline: false
            }
        )
        .setFooter({ text: `Yumi v${yumiVersion} | Sistema Antiraid` })
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });
}

async function manageWhitelist(interaction) {
    const config = await getGuildConfig(interaction.guildId);
    const user = interaction.options.getUser('usuario');
    const role = interaction.options.getRole('rol');
    const list = interaction.options.getBoolean('listar');
    const clear = interaction.options.getBoolean('limpiar');

    if (list) {
        const items = Array.from(config.whitelist.values());
        const description = items.length > 0
            ? items.map(id => `<@${id}> (${id})`).join('\n')
            : '⚪ No hay nada en la whitelist.';
        const embed = new EmbedBuilder()
            .setColor(getRandomColor())
            .setTitle('📋 Elementos en Whitelist')
            .setDescription(description)
            .setFooter({ text: `Yumi v${yumiVersion} | Whitelist` })
            .setTimestamp();
        return interaction.reply({ embeds: [embed] });
    }

    if (clear) {
        config.whitelist.clear();
        await saveGuildConfig(interaction.guildId, config);
        const embed = new EmbedBuilder()
            .setColor(getRandomColor())
            .setTitle('🗑️ Whitelist Limpiada')
            .setDescription('Todos los usuarios y roles han sido eliminados de la whitelist.')
            .setFooter({ text: `Yumi v${yumiVersion} | Whitelist` })
            .setTimestamp();
        return interaction.reply({ embeds: [embed] });
    }

    if (!user && !role) {
        return interaction.reply({
            embeds: [createErrorEmbed('❌ Error', 'Debes especificar un usuario, un rol o usar las opciones listar/limpiar.')],
            ephemeral: true
        });
    }

    let action = '';
    let idToManage = user ? user.id : role.id;

    if (config.whitelist.has(idToManage)) {
        config.whitelist.delete(idToManage);
        action = `removido de la whitelist`;
    } else {
        config.whitelist.add(idToManage);
        action = `añadido a la whitelist`;
    }

    ANTIRAID_CONFIG.set(interaction.guildId, config);

    const embed = new EmbedBuilder()
        .setColor(getRandomColor())
        .setTitle('✅ Whitelist Actualizada')
        .setDescription(`${user ? `👤 Usuario: ${user.tag}` : `🎯 Rol: @${role.name}`}\n\n✓ Ha sido ${action} correctamente.`)
        .addFields(
            { name: '📝 Total en Whitelist', value: `${config.whitelist.size} elementos`, inline: true }
        )
        .setFooter({ text: `Yumi v${yumiVersion} | Whitelist` })
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });
}

function createErrorEmbed(title, description) {
    return new EmbedBuilder()
        .setColor(getRandomColor())
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: `Yumi v${yumiVersion} | Antiraid` })
        .setTimestamp();
}


module.exports.onMemberJoin = async function (member) {
    const config = await getGuildConfig(member.guild.id);

    if (!config.enabled) return;


    if (config.whitelist.has(member.id)) return;
    if (member.roles.cache.some(r => config.whitelist.has(r.id))) return;


    if (config.roleProtection) {
        const hasPrivileged = member.roles.cache.some(r => r.permissions.has('ADMINISTRATOR') || r.permissions.has('MANAGE_GUILD'));
        if (hasPrivileged) return;
    }


    if (!module.exports.joinTracking) {
        module.exports.joinTracking = new Map();
    }

    const guildTracking = module.exports.joinTracking.get(member.guild.id) || {
        recentJoins: [],
        active: false
    };


    guildTracking.recentJoins.push({
        id: member.id,
        tag: member.user.tag,
        joinedAt: Date.now()
    });


    guildTracking.recentJoins = guildTracking.recentJoins.filter(
        j => Date.now() - j.joinedAt < config.timeWindow * 1000
    );

    module.exports.joinTracking.set(member.guild.id, guildTracking);


    if (guildTracking.recentJoins.length >= config.threshold && !guildTracking.active) {
        guildTracking.active = true;
        module.exports.joinTracking.set(member.guild.id, guildTracking);

        // registrar evento en SQL y emitir para listeners
        try {
            await AntiraidEvent.create({
                guildId: member.guild.id,
                count: guildTracking.recentJoins.length,
                timeWindow: config.timeWindow,
                action: config.action
            });
        } catch (dbErr) {
            logger.warn(`⚠️ No se pudo registrar evento de raid en DB: ${dbErr.message}`);
        }
        antiEmitter.emit('raidDetected', { guild: member.guild, members: guildTracking.recentJoins, config });

        // Enviar alerta
        const logChannel = member.guild.channels.cache.find(ch => ch.name === 'logs' || ch.name === 'mod-logs' || ch.name === 'antiraid-logs');
        if (logChannel && logChannel.isTextBased()) {
            const actionTaken = config.action.toUpperCase();
            const raidEmbed = new EmbedBuilder()
                .setColor(getRandomColor())
                .setTitle('🚨 ¡ALERTA DE RAID DETECTADA!')
                .setDescription(`Se han detectado **${guildTracking.recentJoins.length}** nuevos miembros en **${config.timeWindow} segundos**.`)
                .addFields(
                    { name: '👥 Miembros Sospechosos', value: guildTracking.recentJoins.map(j => `• ${j.tag}`).join('\n') },
                    { name: '⏰ Timestamp', value: `<t:${Math.floor(Date.now() / 1000)}>`, inline: true },
                    { name: '🛠️ Acción configurada', value: actionTaken, inline: true }
                )
                .setThumbnail(member.guild.iconURL())
                .setFooter({ text: `Yumi v${yumiVersion} | Sistema Antiraid` })
                .setTimestamp();

            logChannel.send({ embeds: [raidEmbed] }).catch(e => {
                logger.warn(`⚠️ No se pudo enviar alerta de raid: ${e.message}`);
            });
        }

        // Acción automática si está habilitada
        if (config.action === 'kick' && config.kickEnabled) {
            guildTracking.recentJoins.forEach(joinInfo => {
                member.guild.members.fetch(joinInfo.id).then(m => {
                    m.kick('🚫 Raid Protection - Usuario sospechoso').catch(e => {
                        logger.warn(`⚠️ No se pudo kickear ${joinInfo.tag}: ${e.message}`);
                    });
                }).catch(() => {
                    /* Usuario ya se fue */
                });
            });
        } else if (config.action === 'ban' && config.banEnabled) {
            guildTracking.recentJoins.forEach(joinInfo => {
                member.guild.members.fetch(joinInfo.id).then(m => {
                    m.ban({ reason: '🚫 Raid Protection - Usuario sospechoso' }).catch(e => {
                        logger.warn(`⚠️ No se pudo banear ${joinInfo.tag}: ${e.message}`);
                    });
                }).catch(() => {
                    /* Usuario ya se fue */
                });
            });
        }

        // Resetear contador después de timeWindow
        setTimeout(() => {
            const updated = module.exports.joinTracking.get(member.guild.id);
            if (updated) {
                updated.active = false;
                updated.recentJoins = [];
                module.exports.joinTracking.set(member.guild.id, updated);
            }
        }, config.timeWindow * 1000 + 5000);
    }
};

// Exportar configuración para uso en Yumi.js
module.exports.getConfig = getGuildConfig;

