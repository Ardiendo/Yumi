const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const axios = require('axios');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('meme')
        .setDescription('😂 | Genera memes aleatorios para divertirte')
        .addStringOption(option =>
            option.setName('categoria')
                .setDescription('Categoría de meme que quieres ver')
                .setRequired(false)
        ),

    category: 'Entretenimiento',
    cooldown: 3,

    async execute(interaction) {
        await interaction.deferReply();

        const categoria = interaction.options.getString('categoria') || 'random';
        try {
            const meme = await this.obtenerMeme(categoria);
            const embed = new EmbedBuilder()
                .setColor('#FF6B6B')
                .setTitle('😂 Meme del Día')
                .setDescription(meme.texto)
                .setImage(meme.imagen)
                .setFooter({ text: 'Yumi v1.4.1 | Sistema de Memes' })
                .setTimestamp();

            const buttons = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('nuevo_meme').setLabel('🎲 Nuevo Meme').setStyle(ButtonStyle.Primary)
            );

            await interaction.editReply({ embeds: [embed], components: [buttons] });

            // Collector simplificado para la versión archivada
            const filter = i => i.user.id === interaction.user.id;
            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 300000 });
            collector.on('collect', async i => {
                await i.deferUpdate();
                const nuevoMeme = await this.obtenerMeme('random');
                const embedActualizado = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('😂 Meme del Día')
                    .setDescription(nuevoMeme.texto)
                    .setImage(nuevoMeme.imagen)
                    .setFooter({ text: 'Yumi v1.4.1 | Sistema de Memes' })
                    .setTimestamp();
                await i.editReply({ embeds: [embedActualizado], components: [buttons] });
            });

        } catch (error) {
            console.error('Error generando meme:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ Error al Generar Meme')
                .setDescription('Hubo un problema al generar el meme. Por favor, inténtalo de nuevo.')
                .setFooter({ text: 'Yumi v1.4.1' })
                .setTimestamp();
            await interaction.editReply({ embeds: [errorEmbed], components: [] });
        }
    },

    async obtenerMeme(categoria) {
        // Mantener datos simulados para archivo
        const memes = {
            programming: [{ texto: "Cuando el código funciona en mi máquina...", imagen: "https://i.imgflip.com/2/1bij.jpg", categoria: "💻 Programación", rating: "⭐⭐⭐⭐⭐", vistas: "1.2M" }],
            gaming: [{ texto: "Cuando pierdes contra un bot...", imagen: "https://i.imgflip.com/2/1bij.jpg", categoria: "🎮 Gaming", rating: "⭐⭐⭐⭐", vistas: "743K" }],
            random: [{ texto: "Meme aleatorio", imagen: "https://i.imgflip.com/2/1bij.jpg", categoria: "🎲 Aleatorio", rating: "⭐⭐⭐", vistas: "100K" }]
        };

        let memesCategoria = categoria === 'random' ? Object.values(memes).flat() : memes[categoria] || memes.programming;
        return memesCategoria[Math.floor(Math.random() * memesCategoria.length)];
    }
};
