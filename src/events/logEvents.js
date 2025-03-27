const { EmbedBuilder } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');

module.exports = async (client) => {
    const sendLog = async (guild, event, embed) => {
        const config = await GuildConfig.findOne({ guildId: guild.id });
        if (!config || !config.logsEnabled || !config.logEvents.includes(event)) return;

        const logChannel = guild.channels.cache.get(config.logChannelId);
        if (!logChannel) return;

        logChannel.send({ embeds: [embed] }).catch(() => {});
    };

    client.on('messageDelete', async (message) => {
        if (!message.guild || message.author.bot) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🗑️ Mensaje Eliminado')
            .setDescription(`Un mensaje fue eliminado en <#${message.channel.id}>`)
            .addFields(
                { name: 'Autor', value: message.author.tag, inline: true },
                { name: 'Contenido', value: message.content || 'No disponible', inline: true }
            )
            .setTimestamp();

        sendLog(message.guild, 'messageDelete', embed);
    });

    client.on('messageUpdate', async (oldMessage, newMessage) => {
        if (!oldMessage.guild || oldMessage.author.bot) return;

        const embed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('✏️ Mensaje Editado')
            .setDescription(`Un mensaje fue editado en <#${oldMessage.channel.id}>`)
            .addFields(
                { name: 'Autor', value: oldMessage.author.tag, inline: true },
                { name: 'Antes', value: oldMessage.content || 'No disponible', inline: true },
                { name: 'Después', value: newMessage.content || 'No disponible', inline: true }
            )
            .setTimestamp();

        sendLog(oldMessage.guild, 'messageUpdate', embed);
    });

    client.on('guildMemberAdd', async (member) => {
        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('✅ Usuario Entró')
            .setDescription(`**${member.user.tag}** se ha unido al servidor.`)
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        sendLog(member.guild, 'guildMemberAdd', embed);
    });

    client.on('guildMemberRemove', async (member) => {
        const embed = new EmbedBuilder()
            .setColor('#FF4500')
            .setTitle('❌ Usuario Salió')
            .setDescription(`**${member.user.tag}** ha salido del servidor.`)
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        sendLog(member.guild, 'guildMemberRemove', embed);
    });

    client.on('guildMemberUpdate', async (oldMember, newMember) => {
        if (oldMember.nickname !== newMember.nickname) {
            const embed = new EmbedBuilder()
                .setColor('#00BFFF')
                .setTitle('🔄 Usuario Actualizado')
                .setDescription(`**${oldMember.user.tag}** ha cambiado su apodo.`)
                .addFields(
                    { name: 'Antes', value: oldMember.nickname || 'Ninguno', inline: true },
                    { name: 'Después', value: newMember.nickname || 'Ninguno', inline: true }
                )
                .setTimestamp();

            sendLog(newMember.guild, 'guildMemberUpdate', embed);
        }
    });

    client.on('channelCreate', async (channel) => {
        if (!channel.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#0099FF')
            .setTitle('📢 Canal Creado')
            .setDescription(`Un nuevo canal ha sido creado: <#${channel.id}>`)
            .setTimestamp();

        sendLog(channel.guild, 'channelCreate', embed);
    });

    client.on('channelDelete', async (channel) => {
        if (!channel.guild) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🚫 Canal Eliminado')
            .setDescription(`Un canal ha sido eliminado: **${channel.name}**`)
            .setTimestamp();

        sendLog(channel.guild, 'channelDelete', embed);
    });

    client.on('roleCreate', async (role) => {
        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🛑 Rol Creado')
            .setDescription(`Un nuevo rol ha sido creado: **${role.name}**`)
            .setTimestamp();

        sendLog(role.guild, 'roleCreate', embed);
    });

    client.on('roleDelete', async (role) => {
        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🛑 Rol Eliminado')
            .setDescription(`Un rol ha sido eliminado: **${role.name}**`)
            .setTimestamp();

        sendLog(role.guild, 'roleDelete', embed);
    });

    client.on('guildBanAdd', async (ban) => {
        const embed = new EmbedBuilder()
            .setColor('#8B0000')
            .setTitle('🚨 Usuario Baneado')
            .setDescription(`**${ban.user.tag}** ha sido baneado del servidor.`)
            .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        sendLog(ban.guild, 'guildBanAdd', embed);
    });

    client.on('guildBanRemove', async (ban) => {
        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🔓 Usuario Desbaneado')
            .setDescription(`**${ban.user.tag}** ha sido desbaneado del servidor.`)
            .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        sendLog(ban.guild, 'guildBanRemove', embed);
    });
};
