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

    async reproducirMusica(interaction) {
        await interaction.deferReply();

        const busqueda = interaction.options.getString('busqueda');
        const voiceChannel = interaction.member.voice.channel;

        try {
            // Simular búsqueda de música (en un caso real usarías YouTube API)
            const cancion = await this.buscarCancion(busqueda);
            
            if (!cancion) {
                return await interaction.editReply({
                    content: '❌ No se encontró la canción. Intenta con otro nombre o URL.',
                    ephemeral: true
                });
            }

            // Crear o obtener la cola del servidor
            if (!interaction.client.musicQueues) {
                interaction.client.musicQueues = new Map();
            }

            const guildId = interaction.guild.id;
            let queue = interaction.client.musicQueues.get(guildId);

            if (!queue) {
                queue = {
                    songs: [],
                    currentSong: null,
                    player: createAudioPlayer(),
                    connection: null,
                    volume: 50
                };
                interaction.client.musicQueues.set(guildId, queue);
            }

            // Agregar canción a la cola
            queue.songs.push(cancion);

            const embed = new EmbedBuilder()
                .setColor('#1DB954')
                .setTitle('🎵 Música Agregada')
                .setDescription(`**${cancion.titulo}**\n${cancion.duracion}`)
                .setThumbnail(cancion.thumbnail)
                .addFields(
                    { name: '👤 Solicitado por', value: interaction.user.username, inline: true },
                    { name: '📊 Posición en cola', value: `${queue.songs.length}`, inline: true }
                )
                .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });

            // Si no hay música reproduciéndose, empezar a reproducir
            if (!queue.currentSong) {
                await this.reproducirSiguiente(interaction, queue);
            }

        } catch (error) {
            console.error('Error reproduciendo música:', error);
            await interaction.editReply({
                content: '❌ Hubo un error al reproducir la música.',
                ephemeral: true
            });
        }
    },

    async buscarCancion(busqueda) {
        // Simulación de búsqueda de música
        const cancionesSimuladas = [
            {
                titulo: "Canción de Ejemplo 1",
                duracion: "3:45",
                url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
            },
            {
                titulo: "Canción de Ejemplo 2",
                duracion: "4:12",
                url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
            },
            {
                titulo: "Canción de Ejemplo 3",
                duracion: "2:58",
                url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
            }
        ];

        // Simular búsqueda aleatoria
        return cancionesSimuladas[Math.floor(Math.random() * cancionesSimuladas.length)];
    },

    async reproducirSiguiente(interaction, queue) {
        if (queue.songs.length === 0) {
            queue.currentSong = null;
            return;
        }

        const cancion = queue.songs.shift();
        queue.currentSong = cancion;

        try {
            // Conectar al canal de voz si no está conectado
            if (!queue.connection) {
                queue.connection = joinVoiceChannel({
                    channelId: interaction.member.voice.channel.id,
                    guildId: interaction.guild.id,
                    adapterCreator: interaction.guild.voiceAdapterCreator,
                });
            }

            // Crear recurso de audio (simulado)
            const resource = createAudioResource('https://www.soundjay.com/misc/sounds/bell-ringing-05.wav');
            queue.player.play(resource);

            // Conectar el reproductor a la conexión
            queue.connection.subscribe(queue.player);

            const embed = new EmbedBuilder()
                .setColor('#1DB954')
                .setTitle('🎵 Reproduciendo Ahora')
                .setDescription(`**${cancion.titulo}**\n${cancion.duracion}`)
                .setThumbnail(cancion.thumbnail)
                .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
                .setTimestamp();

            await interaction.followUp({ embeds: [embed] });

            // Configurar eventos del reproductor
            queue.player.on(AudioPlayerStatus.Idle, () => {
                this.reproducirSiguiente(interaction, queue);
            });

        } catch (error) {
            console.error('Error reproduciendo canción:', error);
        }
    },

    async detenerMusica(interaction) {
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue || !queue.currentSong) {
            return await interaction.reply({
                content: '❌ No hay música reproduciéndose.',
                ephemeral: true
            });
        }

        queue.songs = [];
        queue.currentSong = null;
        queue.player.stop();
        
        if (queue.connection) {
            queue.connection.destroy();
            queue.connection = null;
        }

        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('⏹️ Música Detenida')
            .setDescription('La música ha sido detenida y la cola ha sido limpiada.')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async pausarMusica(interaction) {
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue || !queue.currentSong) {
            return await interaction.reply({
                content: '❌ No hay música reproduciéndose.',
                ephemeral: true
            });
        }

        queue.player.pause();

        const embed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('⏸️ Música Pausada')
            .setDescription('La música ha sido pausada.')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async reanudarMusica(interaction) {
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue || !queue.currentSong) {
            return await interaction.reply({
                content: '❌ No hay música pausada.',
                ephemeral: true
            });
        }

        queue.player.unpause();

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('▶️ Música Reanudada')
            .setDescription('La música ha sido reanudada.')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async saltarCancion(interaction) {
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue || !queue.currentSong) {
            return await interaction.reply({
                content: '❌ No hay música reproduciéndose.',
                ephemeral: true
            });
        }

        queue.player.stop(); // Esto activará el evento Idle y reproducirá la siguiente

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setTitle('⏭️ Canción Saltada')
            .setDescription('Se ha saltado a la siguiente canción.')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarCola(interaction) {
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue || (queue.songs.length === 0 && !queue.currentSong)) {
            return await interaction.reply({
                content: '❌ No hay canciones en la cola.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('📋 Cola de Reproducción')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        let descripcion = '';

        if (queue.currentSong) {
            descripcion += `**🎵 Reproduciendo Ahora:**\n${queue.currentSong.titulo} - ${queue.currentSong.duracion}\n\n`;
        }

        if (queue.songs.length > 0) {
            descripcion += '**📋 Próximas Canciones:**\n';
            queue.songs.slice(0, 10).forEach((cancion, index) => {
                descripcion += `${index + 1}. ${cancion.titulo} - ${cancion.duracion}\n`;
            });
            
            if (queue.songs.length > 10) {
                descripcion += `\n... y ${queue.songs.length - 10} canciones más.`;
            }
        }

        embed.setDescription(descripcion);

        await interaction.reply({ embeds: [embed] });
    },

    async cambiarVolumen(interaction) {
        const volumen = interaction.options.getInteger('volumen');
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue) {
            return await interaction.reply({
                content: '❌ No hay música reproduciéndose.',
                ephemeral: true
            });
        }

        queue.volume = volumen;
        // En una implementación real, aquí cambiarías el volumen del reproductor

        const embed = new EmbedBuilder()
            .setColor('#00BFFF')
            .setTitle('🔊 Volumen Cambiado')
            .setDescription(`El volumen se ha establecido en **${volumen}%**`)
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarActual(interaction) {
        const guildId = interaction.guild.id;
        const queue = interaction.client.musicQueues?.get(guildId);

        if (!queue || !queue.currentSong) {
            return await interaction.reply({
                content: '❌ No hay música reproduciéndose.',
                ephemeral: true
            });
        }

        const cancion = queue.currentSong;

        const embed = new EmbedBuilder()
            .setColor('#1DB954')
            .setTitle('🎵 Reproduciendo Ahora')
            .setDescription(`**${cancion.titulo}**\n${cancion.duracion}`)
            .setThumbnail(cancion.thumbnail)
            .addFields(
                { name: '🔊 Volumen', value: `${queue.volume}%`, inline: true },
                { name: '📋 Canciones en cola', value: `${queue.songs.length}`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Música' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};