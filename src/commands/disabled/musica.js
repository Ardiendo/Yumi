const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus } = require('@discordjs/voice');
const ytdl = require('ytdl-core');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('musica')
        .setDescription('🎵 | Sistema de música para tu servidor')
        .addSubcommand(subcommand =>
            subcommand
                .setName('play')
                .setDescription('Reproducir música')
                .addStringOption(option =>
                    option.setName('busqueda')
                        .setDescription('Nombre de la canción o URL de YouTube')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('stop')
                .setDescription('Detener la música')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('pause')
                .setDescription('Pausar la música')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('resume')
                .setDescription('Reanudar la música')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('skip')
                .setDescription('Saltar a la siguiente canción')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('queue')
                .setDescription('Ver la cola de reproducción')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('volume')
                .setDescription('Cambiar el volumen')
                .addIntegerOption(option =>
                    option.setName('volumen')
                        .setDescription('Volumen del 0 al 100')
                        .setRequired(true)
                        .setMinValue(0)
                        .setMaxValue(100)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('nowplaying')
                .setDescription('Ver la canción actual')
        ),

    category: 'Música',
    cooldown: 5,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (!interaction.member.voice.channel) {
            return await interaction.reply({
                content: '❌ Debes estar en un canal de voz para usar comandos de música.',
                ephemeral: true
            });
        }

        try {
            switch (subcommand) {
                case 'play':
                    await this.reproducirMusica(interaction);
                    break;
                case 'stop':
                    await this.detenerMusica(interaction);
                    break;
                case 'pause':
                    await this.pausarMusica(interaction);
                    break;
                case 'resume':
                    await this.reanudarMusica(interaction);
                    break;
                case 'skip':
                    await this.saltarCancion(interaction);
                    break;
                case 'queue':
                    await this.mostrarCola(interaction);
                    break;
                case 'volume':
                    await this.cambiarVolumen(interaction);
                    break;
                case 'nowplaying':
                    await this.mostrarActual(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error en comando de música:', error);
            await interaction.reply({ content: '❌ Hubo un error al procesar el comando de música.', ephemeral: true });
        }
    },

    // ... contenido archivado (ver original) ...
};
