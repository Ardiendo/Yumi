const { SlashCommandBuilder, EmbedBuilder, userMention } = require('discord.js');
require('dotenv').config();

const developerID = process.env.DEVELOPER_ID;
const githubLink = 'https://github.com/Ardiendo/Yumi.git';
const footerText = 'Repo system| V1.4.1 🔰';

async function sendAccessDeniedMessage(interaction, client) {
    const errorEmbed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('¡Acceso Denegado! ❌')
        .setDescription(`Solo el desarrollador (${userMention(developerID)}) puede usar este comando.`)
        .setTimestamp()
        .setFooter({ text: footerText, iconURL: client.user.displayAvatarURL({ format: 'png' }) });

    await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('repo')
        .setDescription('🔗 Enlace para el Repositorio de yumi [only ari]'),
    async execute(interaction, client) {
        try {
            if (!developerID) {
                console.error('Error: La variable DEVELOPER_ID no está definida en el archivo .env');
                return await interaction.reply({ content: '⚠️ Hubo un error al configurar este comando.', ephemeral: true });
            }

            if (interaction.user.id === developerID) {
                const repoEmbed = new EmbedBuilder()
                    .setColor(0x5865F2)
                    .setTitle('Repositorio de Yumi')
                    .setDescription(`Enlace directo al repositorio: [Yumi](${githubLink})`)
                    .setURL(githubLink);

                await interaction.reply({ embeds: [repoEmbed], ephemeral: true });
            } else {
                await sendAccessDeniedMessage(interaction, client);
            }
        } catch (error) {
            console.error('Error al ejecutar el comando repo:', error);
            await interaction.reply({ content: '❌ Hubo un error al intentar ejecutar este comando.', ephemeral: true });
        }
    },
};