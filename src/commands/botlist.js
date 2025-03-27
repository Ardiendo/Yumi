const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('botlist')
        .setDescription('📜 Gestiona la lista de bots analizados en el servidor.')
        .setDefaultMemberPermissions(0)
        .setDMPermission(false),

    async execute(interaction) {
        
        const mantenimientoEmbed = new EmbedBuilder()
            .setColor('#E67E22')
            .setTitle('🔧 ¡Comando en Mantenimiento!')
            .setDescription('Comando en desarrollo.\n\n' +
                            'Esta función estará disponible nuevamente pronto.\n' +
                            '¡Agradezco tu paciencia!')
            .setThumbnail('https://cdn.discordapp.com/avatars/1249418453131984939/a_62ed11c9a24f4a45c41397b042529c71.gif?size=512')
            .setFooter({ 
                text: 'Yumi - Sistema de Deteccion de bots | V.1.4.0',
                iconURL: 'https://cdn.discordapp.com/avatars/1249418453131984939/a_62ed11c9a24f4a45c41397b042529c71.gif?size=512'
            });

        const infoButton = new ButtonBuilder()
            .setCustomId('botlist_info')
            .setLabel('Info del Comando')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('ℹ️');

        const row = new ActionRowBuilder().addComponents(infoButton);

        await interaction.reply({
            embeds: [mantenimientoEmbed],
            components: [row],
            ephemeral: true
        });

        const filter = i => i.user.id === interaction.user.id;
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 30000 });

        collector.on('collect', async i => {
            if (i.customId === 'botlist_info') {
                const infoEmbed = new EmbedBuilder()
                    .setColor('#3498DB')
                    .setTitle('ℹ️ Información del Comando Botlist')
                    .setDescription('Este comando te permite gestionar la lista de bots analizados en el servidor.')
                    .addFields(
                        { name: 'Uso:', value: '`/botlist`', inline: true },
                        { name: 'Permisos:', value: 'No requiere', inline: true },
                        { name: 'Estado:', value: 'En desarrollo', inline: false }
                    )
                    .setFooter({ text: 'Yumi Bot - Información del Comando' });

                await i.reply({ embeds: [infoEmbed], ephemeral: true });
            }
        });

        collector.on('end', () => {
            interaction.editReply({ components: [ ] }).catch(() => {});
        });
    }
};