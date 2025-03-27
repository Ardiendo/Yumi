const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ChannelType, ComponentType } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('config')
        .setDescription('Configuración del servidor')
        .addSubcommand(subcommand =>
            subcommand
                .setName('logs')
                .setDescription('Configura el sistema de logs')
                .addBooleanOption(option =>
                    option.setName('activar')
                        .setDescription('Activar o desactivar los logs')
                        .setRequired(true))
                .addChannelOption(option =>
                    option.setName('canal')
                        .setDescription('Selecciona el canal de logs')
                        .addChannelTypes(ChannelType.GuildText))
        ),

    async execute(interaction) {
        const { guild, options } = interaction;
        const activar = options.getBoolean('activar');
        const logChannel = options.getChannel('canal');

        let config = await GuildConfig.findOne({ guildId: guild.id });

        if (!config) {
            config = new GuildConfig({ guildId: guild.id });
        }

        config.logsEnabled = activar;
        if (logChannel) config.logChannelId = logChannel.id;
        await config.save();

        const embed = new EmbedBuilder()
            .setColor(activar ? '#00FF00' : '#FF0000')
            .setTitle('⚙️ Configuración de Logs')
            .setDescription(`El sistema de logs ha sido ${activar ? '**activado** ✅' : '**desactivado** ❌'}`)
            .addFields(
                { name: '📌 Estado', value: activar ? '✅ Activado' : '❌ Desactivado', inline: true },
                { name: '📢 Canal de Logs', value: logChannel ? `<#${logChannel.id}>` : 'No definido', inline: true }
            );

        const eventSelect = new StringSelectMenuBuilder()
            .setCustomId('select-logs')
            .setPlaceholder('Selecciona los eventos que quieres registrar...')
            .setMinValues(1)
            .setMaxValues(10)
            .addOptions([
                { label: 'Mensajes Eliminados', value: 'messageDelete' },
                { label: 'Mensajes Editados', value: 'messageUpdate' },
                { label: 'Usuarios Entrando', value: 'guildMemberAdd' },
                { label: 'Usuarios Saliendo', value: 'guildMemberRemove' },
                { label: 'Actualización de Usuarios', value: 'guildMemberUpdate' },
                { label: 'Canales Creados', value: 'channelCreate' },
                { label: 'Canales Eliminados', value: 'channelDelete' },
                { label: 'Roles Creados', value: 'roleCreate' },
                { label: 'Roles Eliminados', value: 'roleDelete' },
                { label: 'Baneos Agregados', value: 'guildBanAdd' },
                { label: 'Baneos Removidos', value: 'guildBanRemove' }
            ]);

        const row = new ActionRowBuilder().addComponents(eventSelect);

        const reply = await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });

       
        const collector = reply.createMessageComponentCollector({
            componentType: ComponentType.StringSelect,
            time: 30000
        });

        collector.on('collect', async i => {
            if (i.customId === 'select-logs') {
                config.logEvents = i.values; 
                await config.save();

                const confirmationEmbed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('✅ Configuración Actualizada')
                    .setDescription('Los eventos de logs han sido actualizados correctamente.')
                    .addFields(
                        { name: 'Eventos Seleccionados', value: i.values.map(v => `• ${v}`).join('\n') }
                    );

                await i.update({ embeds: [confirmationEmbed], components: [] });
            }
        });

        collector.on('end', collected => {
            if (collected.size === 0) {
                interaction.editReply({ components: [] }).catch(() => {});
            }
        });
    }
};
