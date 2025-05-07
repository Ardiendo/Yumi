const { EmbedBuilder, AuditLogEvent } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');

module.exports = async (client) => {
    const sendLog = async (guild, event, embed) => {
        if (!guild) return;
        try {
            const config = await GuildConfig.findOne({ guildId: guild.id });
            if (!config || !config.logsEnabled || !config.logChannelId || !config.logEvents.includes(event)) {
                return;
            }

            const logChannel = guild.channels.cache.get(config.logChannelId) || await guild.channels.fetch(config.logChannelId).catch(() => null);
            if (!logChannel) {
                 console.error(`Error: No se pudo encontrar el canal de logs ${config.logChannelId} en guild ${guild.id}`);
                return;
            }

             if (!guild.members.me?.permissionsIn(logChannel).has(['SendMessages', 'EmbedLinks'])) {
                 console.warn(`No tengo permisos para enviar embeds en ${logChannel.name} (${logChannel.id}) en guild ${guild.id}`);
                 return;
             }

            await logChannel.send({ embeds: [embed] });
        } catch (error) {
            console.error(`Error en sendLog para guild ${guild.id}, evento ${event}:`, error);
        }
    };

    client.on('messageDelete', async (message) => {
        if (message.partial || !message.guild || message.author.bot) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🗑️ Mensaje Eliminado')
            .setDescription(`**Mensaje de ${message.author} eliminado en ${message.channel}**`)
            .addFields(
                { name: 'Autor', value: `${message.author.tag} (${message.author.id})`, inline: true },
                { name: 'Canal', value: `${message.channel.name} (${message.channel.id})`, inline: true },
                { name: 'Contenido', value: message.content?.substring(0, 1020) || '*Contenido no disponible o es un embed*' }
            )
            .setFooter({ text: `ID Usuario: ${message.author.id} | ID Mensaje: ${message.id}` })
            .setTimestamp(message.createdTimestamp);

        sendLog(message.guild, 'messageDelete', embed);
    });

    client.on('messageUpdate', async (oldMessage, newMessage) => {
        if (oldMessage.partial || !oldMessage.guild || oldMessage.author.bot || oldMessage.content === newMessage.content) return;

        const embed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('✏️ Mensaje Editado')
            .setURL(newMessage.url)
            .setDescription(`**Mensaje de ${oldMessage.author} editado en ${oldMessage.channel}** [Ir al mensaje](${newMessage.url})`)
            .addFields(
                { name: 'Autor', value: `${oldMessage.author.tag} (${oldMessage.author.id})`, inline: false },
                { name: 'Antes', value: oldMessage.content?.substring(0, 1020) || '*No disponible*', inline: true },
                { name: 'Después', value: newMessage.content?.substring(0, 1020) || '*No disponible*', inline: true }
            )
             .setFooter({ text: `ID Usuario: ${oldMessage.author.id} | ID Mensaje: ${newMessage.id}` })
            .setTimestamp();

        sendLog(oldMessage.guild, 'messageUpdate', embed);
    });

    client.on('guildMemberAdd', async (member) => {
        if (!member.guild) return;

        const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('✅ Usuario Entró')
            .setAuthor({ name: `${member.user.tag} (${member.user.id})`, iconURL: member.user.displayAvatarURL({ dynamic: true }) })
            .setDescription(`${member.user} se ha unido al servidor.`)
            .addFields(
                { name: 'Fecha de Creación Cuenta', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R> (${accountAge} días)`, inline: true },
                { name: 'Miembro Número', value: `${member.guild.memberCount}`, inline: true }
            )
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `ID Usuario: ${member.user.id}` })
            .setTimestamp();

        sendLog(member.guild, 'guildMemberAdd', embed);
    });

    client.on('guildMemberRemove', async (member) => {
         if (!member.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#FF4500')
            .setTitle('❌ Usuario Salió')
            .setAuthor({ name: `${member.user?.tag || 'Usuario Desconocido'} (${member.user?.id})`, iconURL: member.user?.displayAvatarURL({ dynamic: true }) })
            .setDescription(`**${member.user?.tag || member.user?.id || 'Alguien'}** ha salido o fue expulsado del servidor.`)
            .setThumbnail(member.user?.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `ID Usuario: ${member.user?.id}` })
            .setTimestamp();

        sendLog(member.guild, 'guildMemberRemove', embed);
    });

    client.on('guildMemberUpdate', async (oldMember, newMember) => {
        if (!newMember.guild) return;

        if (oldMember.nickname !== newMember.nickname) {
            const embed = new EmbedBuilder()
                .setColor('#00BFFF')
                .setTitle('🔄 Apodo Cambiado')
                .setAuthor({ name: `${newMember.user.tag} (${newMember.user.id})`, iconURL: newMember.user.displayAvatarURL({ dynamic: true }) })
                .setDescription(`${newMember.user} ha cambiado su apodo.`)
                .addFields(
                    { name: 'Apodo Anterior', value: oldMember.nickname || '`Ninguno`', inline: true },
                    { name: 'Apodo Nuevo', value: newMember.nickname || '`Ninguno`', inline: true }
                )
                .setFooter({ text: `ID Usuario: ${newMember.user.id}` })
                .setTimestamp();

            sendLog(newMember.guild, 'guildMemberUpdate', embed);
        }

    });

    client.on('channelCreate', async (channel) => {
        if (!channel.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#0099FF')
            .setTitle('📢 Canal Creado')
            .setDescription(`Se ha creado el canal ${channel} (${channel.name})`)
            .addFields(
                { name: 'Tipo', value: `${channel.type}`, inline: true },
                { name: 'ID Canal', value: channel.id, inline: true }
            )
            .setTimestamp();

        sendLog(channel.guild, 'channelCreate', embed);
    });

    client.on('channelDelete', async (channel) => {
        if (!channel.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🚫 Canal Eliminado')
            .setDescription(`Se ha eliminado el canal **#${channel.name}**`)
             .addFields(
                { name: 'Tipo', value: `${channel.type}`, inline: true },
                { name: 'ID Canal', value: channel.id, inline: true }
            )
            .setTimestamp();

        sendLog(channel.guild, 'channelDelete', embed);
    });

    client.on('roleCreate', async (role) => {
        const embed = new EmbedBuilder()
            .setColor(role.color || '#FFFFFF')
            .setTitle('🛑 Rol Creado')
            .setDescription(`Se ha creado el rol **${role.name}**`)
            .addFields(
                { name: 'ID Rol', value: role.id, inline: true },
                { name: 'Color', value: role.hexColor, inline: true },
                { name: 'Mencionable', value: role.mentionable ? 'Sí' : 'No', inline: true },
                { name: 'Separado', value: role.hoist ? 'Sí' : 'No', inline: true }
            )
             .setFooter({ text: `ID Rol: ${role.id}` })
            .setTimestamp();

        sendLog(role.guild, 'roleCreate', embed);
    });

    client.on('roleDelete', async (role) => {
        const embed = new EmbedBuilder()
            .setColor(role.color || '#808080')
            .setTitle('🗑️ Rol Eliminado')
            .setDescription(`Se ha eliminado el rol **${role.name}**`)
            .addFields(
                { name: 'ID Rol', value: role.id, inline: true },
                { name: 'Color (anterior)', value: role.hexColor, inline: true }
            )
             .setFooter({ text: `ID Rol: ${role.id}` })
            .setTimestamp();

        sendLog(role.guild, 'roleDelete', embed);
    });

     client.on('guildBanAdd', async (ban) => {
        let reason = ban.reason || 'No especificada';

        const embed = new EmbedBuilder()
            .setColor('#8B0000')
            .setTitle('🚨 Usuario Baneado')
            .setAuthor({ name: `${ban.user.tag} (${ban.user.id})`, iconURL: ban.user.displayAvatarURL({ dynamic: true }) })
            .setDescription(`**${ban.user.tag}** ha sido baneado del servidor.`)
            .addFields(
                 { name: 'Razón', value: reason.substring(0, 1020) }
            )
            .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `ID Usuario: ${ban.user.id}` })
            .setTimestamp();

        sendLog(ban.guild, 'guildBanAdd', embed);
    });

    client.on('guildBanRemove', async (ban) => {
        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🔓 Usuario Desbaneado')
             .setAuthor({ name: `${ban.user.tag} (${ban.user.id})`, iconURL: ban.user.displayAvatarURL({ dynamic: true }) })
            .setDescription(`**${ban.user.tag}** ha sido desbaneado del servidor.`)
            .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
             .setFooter({ text: `ID Usuario: ${ban.user.id}` })
            .setTimestamp();

        sendLog(ban.guild, 'guildBanRemove', embed);
    });

    console.log('Listeners de eventos de log configurados desde logEvents.js');
};