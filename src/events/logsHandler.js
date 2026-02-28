const { Events, EmbedBuilder } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');
const antiraid = require('../commands/antiraid');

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
                console.error(`Error LH: No se pudo encontrar el canal de logs ${config.logChannelId} en guild ${guild.id}`);
                return;
            }

            if (!guild.members.me?.permissionsIn(logChannel).has(['SendMessages', 'EmbedLinks'])) {
                console.warn(`Error LH: No tengo permisos para enviar embeds en ${logChannel.name} (${logChannel.id}) en guild ${guild.id}`);
                return;
            }

            await logChannel.send({ embeds: [embed] });
        } catch (error) {
            console.error(`Error LH en sendLog para guild ${guild.id}, evento ${event}:`, error);
        }
    };


    client.on(Events.MessageDelete, async (message) => {
        if (message.partial || !message.guild || message.author.bot) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🗑️ Mensaje Eliminado (LH)')
            .setDescription(`**Mensaje de ${message.author} eliminado en ${message.channel}**`)
            .addFields(
                { name: 'Autor Original', value: `${message.author.tag} (${message.author.id})`, inline: true },
                { name: 'Canal', value: `${message.channel.name} (${message.channel.id})`, inline: true }
            )
            .addFields(
                { name: 'Contenido', value: message.content?.substring(0, 1020) || '*Contenido no disponible o es un embed*', inline: false }
            );

        if (deleter) {
            embed.addFields({ name: 'Eliminado por', value: `${deleter.tag} (${deleter.id})`, inline: false });
        } else {
            embed.addFields({ name: 'Eliminado por', value: '*No se pudo determinar (o fue el propio autor)*', inline: false });
        }

        embed.setFooter({ text: `ID Autor: ${message.author.id} | ID Mensaje: ${message.id}` })
            .setTimestamp(message.createdTimestamp);


        sendLog(message.guild, "messageDelete", embed);

    });

    client.on(Events.GuildMemberAdd, async (member) => {
        if (!member.guild) return;

        const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('✅ Usuario Unido (LH)')
            .setAuthor({ name: `${member.user.tag} (${member.user.id})`, iconURL: member.user.displayAvatarURL({ dynamic: true }) })
            .setDescription(`${member.user} se ha unido al servidor.`)
            .addFields(
                { name: 'Fecha de Creación Cuenta', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R> (${accountAge} días)`, inline: true },
                { name: 'Miembro Número', value: `${member.guild.memberCount}`, inline: true }
            )
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `ID Usuario: ${member.user.id}` })
            .setTimestamp();

        sendLog(member.guild, "guildMemberAdd", embed);

        // 🛡️ Antiraid Detection Hook
        try {
            antiraid.onMemberJoin(member);
        } catch (err) {
            console.warn(`⚠️ Error en antiraid hook: ${err.message}`);
        }
    });

    client.on(Events.GuildMemberRemove, async (member) => {
        if (!member.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#FF4500')
            .setTitle('🚪 Usuario Salió (LH)')
            .setAuthor({ name: `${member.user?.tag || 'Usuario Desconocido'} (${member.user?.id})`, iconURL: member.user?.displayAvatarURL({ dynamic: true }) })
            .setDescription(`**${member.user?.tag || member.user?.id || 'Alguien'}** ha salido o fue expulsado del servidor.`)
            .setThumbnail(member.user?.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `ID Usuario: ${member.user?.id}` })
            .setTimestamp();

        sendLog(member.guild, "guildMemberRemove", embed);
    });

    client.on(Events.ChannelCreate, async (channel) => {
        if (!channel.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#0099FF')
            .setTitle('📢 Canal Creado (LH)')
            .setDescription(`Se ha creado el canal ${channel} (${channel.name})`)
            .addFields(
                { name: 'Tipo', value: `${channel.type}`, inline: true },
                { name: 'ID Canal', value: channel.id, inline: true }
            )
            .setTimestamp();

        sendLog(channel.guild, "channelCreate", embed);
    });

    client.on(Events.GuildBanAdd, async (ban) => {
        let reason = ban.reason || 'No especificada';

        const embed = new EmbedBuilder()
            .setColor('#8B0000')
            .setTitle('🚨 Usuario Baneado (LH)')
            .setAuthor({ name: `${ban.user.tag} (${ban.user.id})`, iconURL: ban.user.displayAvatarURL({ dynamic: true }) })
            .setDescription(`**${ban.user.tag}** ha sido baneado del servidor.`)
            .addFields(
                { name: 'Razón', value: reason.substring(0, 1020) }
            )
            .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `ID Usuario: ${ban.user.id}` })
            .setTimestamp();

        sendLog(ban.guild, "guildBanAdd", embed);
    });

    console.log('Listeners de eventos de log configurados desde logsHandler.js');
};