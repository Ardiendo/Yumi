const { EmbedBuilder } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');

// --- Paleta de colores para logs (hex) ---
const LOG_COLORS = {
    messageDelete: 0xED4245,   // Rojo
    messageUpdate: 0xFEE75C,  // Amarillo
    guildMemberAdd: 0x57F287, // Verde
    guildMemberRemove: 0xE67E22,
    guildMemberUpdate: 0x5865F2,
    channelCreate: 0x00AFF4,
    channelDelete: 0xED4245,
    roleCreate: 0x9B59B6,
    roleDelete: 0x95A5A6,
    guildBanAdd: 0x992D22,
    guildBanRemove: 0xF1C40F
};

/**
 * Crea un embed de log con estilo unificado.
 * @param {Object} options
 * @param {string} options.title - Título del embed (con emoji si quieres)
 * @param {number} [options.color] - Color hex del embed
 * @param {string} [options.description] - Descripción principal
 * @param {Array<{ name: string, value: string, inline?: boolean }>} [options.fields]
 * @param {string} [options.thumbnailURL]
 * @param {string} [options.authorName]
 * @param {string} [options.authorIconURL]
 * @param {string} [options.footerText]
 * @param {string} [options.footerIconURL]
 * @param {Date|number} [options.timestamp]
 * @param {string} [options.url]
 */
function createLogEmbed(options) {
    const {
        title,
        color = 0x5865F2,
        description,
        fields = [],
        thumbnailURL,
        authorName,
        authorIconURL,
        footerText,
        footerIconURL,
        timestamp = new Date(),
        url
    } = options;

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setTimestamp(timestamp);

    if (description) embed.setDescription(description);
    if (url) embed.setURL(url);
    if (thumbnailURL) embed.setThumbnail(thumbnailURL);
    if (authorName) embed.setAuthor({ name: authorName, iconURL: authorIconURL });
    if (footerText) embed.setFooter({ text: footerText, iconURL: footerIconURL });
    if (fields.length) embed.addFields(fields.map(f => ({ ...f, value: (f.value || '').substring(0, 1024) })));

    return embed;
}

/**
 * Envía un embed al canal de logs del servidor si está configurado.
 */
async function sendLog(guild, event, embed) {
    if (!guild) return;
    try {
        const config = await GuildConfig.findOne({ where: { guildId: guild.id } });
        const logEventsList = Array.isArray(config?.logEvents) ? config.logEvents : [];
        if (!config || !config.logsEnabled || !config.logChannelId || !logEventsList.includes(event)) {
            return;
        }

        const logChannel = guild.channels.cache.get(config.logChannelId)
            || await guild.channels.fetch(config.logChannelId).catch(() => null);
        if (!logChannel) {
            console.error(`[Logs] Canal de logs no encontrado: ${config.logChannelId} en guild ${guild.id}`);
            return;
        }

        const me = guild.members.me;
        if (!me?.permissionsIn(logChannel).has(['SendMessages', 'EmbedLinks'])) {
            console.warn(`[Logs] Sin permisos en #${logChannel.name} (${guild.name})`);
            return;
        }

        await logChannel.send({ embeds: [embed] });
    } catch (error) {
        console.error(`[Logs] Error enviando log (guild ${guild.id}, evento ${event}):`, error.message);
    }
}

function footerWithGuild(guild, extra = '') {
    const text = `${guild.name}${extra ? ` • ${extra}` : ''}`;
    return text.substring(0, 100);
}

module.exports = async (client) => {
    const send = (guild, event, embed) => sendLog(guild, event, embed);

    // --- Mensaje eliminado ---
    client.on('messageDelete', async (message) => {
        if (message.partial || !message.guild || message.author.bot) return;

        const content = message.content?.substring(0, 1000) || '*Contenido no disponible o embed*';
        const embed = createLogEmbed({
            title: '🗑️ Mensaje eliminado',
            color: LOG_COLORS.messageDelete,
            description: `Un mensaje de ${message.author} fue eliminado en ${message.channel}.`,
            fields: [
                { name: '👤 Autor', value: `${message.author.tag}\n\`${message.author.id}\``, inline: true },
                { name: '📺 Canal', value: `${message.channel}\n\`${message.channel.id}\``, inline: true },
                { name: '📝 Contenido', value: content, inline: false }
            ],
            thumbnailURL: message.author.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(message.guild, `ID: ${message.id}`),
            footerIconURL: message.guild.iconURL({ size: 32 }),
            timestamp: message.createdAt
        });
        send(message.guild, 'messageDelete', embed);
    });

    // --- Mensaje editado ---
    client.on('messageUpdate', async (oldMessage, newMessage) => {
        if (oldMessage.partial || !oldMessage.guild || oldMessage.author.bot || oldMessage.content === newMessage.content) return;

        const before = oldMessage.content?.substring(0, 500) || '*Sin texto*';
        const after = newMessage.content?.substring(0, 500) || '*Sin texto*';
        const embed = createLogEmbed({
            title: '✏️ Mensaje editado',
            color: LOG_COLORS.messageUpdate,
            url: newMessage.url,
            description: `[Ir al mensaje](${newMessage.url})`,
            fields: [
                { name: '👤 Autor', value: `${oldMessage.author.tag}\n\`${oldMessage.author.id}\``, inline: true },
                { name: '📺 Canal', value: `${oldMessage.channel}\n\`${oldMessage.channel.id}\``, inline: true },
                { name: '📄 Antes', value: before, inline: false },
                { name: '📄 Después', value: after, inline: false }
            ],
            thumbnailURL: oldMessage.author.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(oldMessage.guild, `ID: ${newMessage.id}`),
            footerIconURL: oldMessage.guild.iconURL({ size: 32 })
        });
        send(oldMessage.guild, 'messageUpdate', embed);
    });

    // --- Usuario entró ---
    client.on('guildMemberAdd', async (member) => {
        if (!member.guild) return;
        const accountDays = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
        const embed = createLogEmbed({
            title: '✅ Usuario entró',
            color: LOG_COLORS.guildMemberAdd,
            description: `${member.user} se unió al servidor.`,
            fields: [
                { name: '👤 Usuario', value: `${member.user.tag}\n\`${member.user.id}\``, inline: true },
                { name: '📅 Cuenta creada', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>\n(${accountDays} días)`, inline: true },
                { name: '👥 Total miembros', value: `${member.guild.memberCount}`, inline: true }
            ],
            thumbnailURL: member.user.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(member.guild),
            footerIconURL: member.guild.iconURL({ size: 32 })
        });
        send(member.guild, 'guildMemberAdd', embed);
    });

    // --- Usuario salió ---
    client.on('guildMemberRemove', async (member) => {
        if (!member.guild) return;
        const name = member.user?.tag || member.user?.id || 'Usuario desconocido';
        const embed = createLogEmbed({
            title: '❌ Usuario salió',
            color: LOG_COLORS.guildMemberRemove,
            description: `**${name}** salió o fue expulsado del servidor.`,
            fields: [
                { name: '👤 Usuario', value: `${name}\n\`${member.user?.id || '—'}\``, inline: true },
                { name: '👥 Total miembros', value: `${member.guild.memberCount}`, inline: true }
            ],
            thumbnailURL: member.user?.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(member.guild),
            footerIconURL: member.guild.iconURL({ size: 32 })
        });
        send(member.guild, 'guildMemberRemove', embed);
    });

    // --- Apodo cambiado ---
    client.on('guildMemberUpdate', async (oldMember, newMember) => {
        if (!newMember.guild || oldMember.nickname === newMember.nickname) return;

        const embed = createLogEmbed({
            title: '🔄 Apodo cambiado',
            color: LOG_COLORS.guildMemberUpdate,
            description: `${newMember.user} cambió su apodo.`,
            fields: [
                { name: '👤 Usuario', value: `${newMember.user.tag}\n\`${newMember.user.id}\``, inline: true },
                { name: '📛 Antes', value: oldMember.nickname ? `\`${oldMember.nickname}\`` : '*Ninguno*', inline: true },
                { name: '📛 Ahora', value: newMember.nickname ? `\`${newMember.nickname}\`` : '*Ninguno*', inline: true }
            ],
            thumbnailURL: newMember.user.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(newMember.guild),
            footerIconURL: newMember.guild.iconURL({ size: 32 })
        });
        send(newMember.guild, 'guildMemberUpdate', embed);
    });

    // --- Canal creado ---
    client.on('channelCreate', async (channel) => {
        if (!channel.guild) return;
        const typeLabel = channel.type !== undefined ? `${channel.type}` : 'Desconocido';
        const embed = createLogEmbed({
            title: '📢 Canal creado',
            color: LOG_COLORS.channelCreate,
            description: `Se creó el canal ${channel} (\`${channel.name}\`).`,
            fields: [
                { name: '📺 Nombre', value: channel.name, inline: true },
                { name: '🔢 Tipo', value: typeLabel, inline: true },
                { name: '🆔 ID', value: channel.id, inline: true }
            ],
            footerText: footerWithGuild(channel.guild),
            footerIconURL: channel.guild.iconURL({ size: 32 })
        });
        send(channel.guild, 'channelCreate', embed);
    });

    // --- Canal eliminado ---
    client.on('channelDelete', async (channel) => {
        if (!channel.guild) return;
        const embed = createLogEmbed({
            title: '🚫 Canal eliminado',
            color: LOG_COLORS.channelDelete,
            description: `Se eliminó el canal **#${channel.name}** (\`${channel.id}\`).`,
            fields: [
                { name: '🔢 Tipo', value: `${channel.type}`, inline: true },
                { name: '🆔 ID', value: channel.id, inline: true }
            ],
            footerText: footerWithGuild(channel.guild),
            footerIconURL: channel.guild.iconURL({ size: 32 })
        });
        send(channel.guild, 'channelDelete', embed);
    });

    // --- Rol creado ---
    client.on('roleCreate', async (role) => {
        const embed = createLogEmbed({
            title: '🛑 Rol creado',
            color: role.color || LOG_COLORS.roleCreate,
            description: `Se creó el rol **${role.name}**.`,
            fields: [
                { name: '🆔 ID', value: role.id, inline: true },
                { name: '🎨 Color', value: role.hexColor, inline: true },
                { name: '📌 Mencionable', value: role.mentionable ? 'Sí' : 'No', inline: true },
                { name: '📋 Separado', value: role.hoist ? 'Sí' : 'No', inline: true }
            ],
            footerText: footerWithGuild(role.guild),
            footerIconURL: role.guild.iconURL({ size: 32 })
        });
        send(role.guild, 'roleCreate', embed);
    });

    // --- Rol eliminado ---
    client.on('roleDelete', async (role) => {
        const embed = createLogEmbed({
            title: '🗑️ Rol eliminado',
            color: LOG_COLORS.roleDelete,
            description: `Se eliminó el rol **${role.name}** (\`${role.id}\`).`,
            fields: [
                { name: '🎨 Color (anterior)', value: role.hexColor, inline: true },
                { name: '🆔 ID', value: role.id, inline: true }
            ],
            footerText: footerWithGuild(role.guild),
            footerIconURL: role.guild.iconURL({ size: 32 })
        });
        send(role.guild, 'roleDelete', embed);
    });

    // --- Usuario baneado ---
    client.on('guildBanAdd', async (ban) => {
        const reason = (ban.reason || 'No especificada').substring(0, 500);
        const embed = createLogEmbed({
            title: '🚨 Usuario baneado',
            color: LOG_COLORS.guildBanAdd,
            description: `**${ban.user.tag}** fue baneado del servidor.`,
            fields: [
                { name: '👤 Usuario', value: `${ban.user.tag}\n\`${ban.user.id}\``, inline: true },
                { name: '📋 Razón', value: reason, inline: false }
            ],
            thumbnailURL: ban.user.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(ban.guild),
            footerIconURL: ban.guild.iconURL({ size: 32 })
        });
        send(ban.guild, 'guildBanAdd', embed);
    });

    // --- Usuario desbaneado ---
    client.on('guildBanRemove', async (ban) => {
        const embed = createLogEmbed({
            title: '🔓 Usuario desbaneado',
            color: LOG_COLORS.guildBanRemove,
            description: `**${ban.user.tag}** fue desbaneado del servidor.`,
            fields: [
                { name: '👤 Usuario', value: `${ban.user.tag}\n\`${ban.user.id}\``, inline: true }
            ],
            thumbnailURL: ban.user.displayAvatarURL({ size: 128 }),
            footerText: footerWithGuild(ban.guild),
            footerIconURL: ban.guild.iconURL({ size: 32 })
        });
        send(ban.guild, 'guildBanRemove', embed);
    });

    console.log('✅ Sistema de logs (embeds) cargado desde logEvents.js');
};
