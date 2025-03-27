const { Events, EmbedBuilder } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');

module.exports = async (client) => {
    client.on(Events.MessageDelete, async (message) => {
        if (!message.guild || message.author.bot) return;

        const config = await GuildConfig.findOne({ guildId: message.guild.id });
        if (!config || !config.logsEnabled || !config.logEvents.includes("messageDelete")) return;

        const logChannel = message.guild.channels.cache.get(config.logChannelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🗑️ Mensaje Eliminado')
            .setDescription(`Un mensaje de ${message.author} fue eliminado en <#${message.channel.id}>`)
            .addFields({ name: 'Contenido', value: message.content || '*No disponible*' })
            .setTimestamp();

        logChannel.send({ embeds: [embed] });
    });

    client.on(Events.GuildMemberAdd, async (member) => {
        const config = await GuildConfig.findOne({ guildId: member.guild.id });
        if (!config || !config.logsEnabled || !config.logEvents.includes("guildMemberAdd")) return;

        const logChannel = member.guild.channels.cache.get(config.logChannelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('✅ Usuario Unido')
            .setDescription(`${member.user.tag} ha entrado al servidor.`)
            .setTimestamp();

        logChannel.send({ embeds: [embed] });
    });

    client.on(Events.GuildMemberRemove, async (member) => {
        const config = await GuildConfig.findOne({ guildId: member.guild.id });
        if (!config || !config.logsEnabled || !config.logEvents.includes("guildMemberRemove")) return;

        const logChannel = member.guild.channels.cache.get(config.logChannelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🚪 Usuario Salió')
            .setDescription(`${member.user.tag} ha abandonado el servidor.`)
            .setTimestamp();

        logChannel.send({ embeds: [embed] });
    });

    client.on(Events.ChannelCreate, async (channel) => {
        const config = await GuildConfig.findOne({ guildId: channel.guild.id });
        if (!config || !config.logsEnabled || !config.logEvents.includes("channelCreate")) return;

        const logChannel = channel.guild.channels.cache.get(config.logChannelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('📢 Canal Creado')
            .setDescription(`Se ha creado el canal ${channel.name}.`)
            .setTimestamp();

        logChannel.send({ embeds: [embed] });
    });

    client.on(Events.GuildBanAdd, async (ban) => {
        const config = await GuildConfig.findOne({ guildId: ban.guild.id });
        if (!config || !config.logsEnabled || !config.logEvents.includes("guildBanAdd")) return;

        const logChannel = ban.guild.channels.cache.get(config.logChannelId);
        if (!logChannel) return;

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('🚨 Usuario Baneado')
            .setDescription(`${ban.user.tag} ha sido baneado del servidor.`)
            .setTimestamp();

        logChannel.send({ embeds: [embed] });
    });
};
