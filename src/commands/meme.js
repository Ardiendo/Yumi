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
                .addChoices(
                    { name: '🎭 Aleatorio', value: 'random' },
                    { name: '😄 Programación', value: 'programming' },
                    { name: '🎮 Videojuegos', value: 'gaming' },
                    { name: '🐱 Animales', value: 'animals' },
                    { name: '🍕 Comida', value: 'food' },
                    { name: '📚 Escuela', value: 'school' },
                    { name: '💼 Trabajo', value: 'work' },
                    { name: '❤️ Relaciones', value: 'relationships' },
                    { name: '🏠 Hogar', value: 'home' },
                    { name: '🚗 Transporte', value: 'transport' }
                )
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
                .addFields(
                    { name: '📂 Categoría', value: meme.categoria, inline: true },
                    { name: '⭐ Rating', value: meme.rating, inline: true },
                    { name: '👀 Vistas', value: meme.vistas, inline: true }
                )
                .setFooter({ text: 'Yumi v1.5.0 | Sistema de Memes' })
                .setTimestamp();

            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('nuevo_meme')
                        .setLabel('🎲 Nuevo Meme')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('meme_programming')
                        .setLabel('💻 Programación')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('meme_gaming')
                        .setLabel('🎮 Gaming')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('meme_animals')
                        .setLabel('🐱 Animales')
                        .setStyle(ButtonStyle.Secondary)
                );

            await interaction.editReply({ embeds: [embed], components: [buttons] });

            // Manejar botones
            const filter = i => i.user.id === interaction.user.id;
            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 300000 });

            collector.on('collect', async i => {
                await i.deferUpdate();
                
                let nuevaCategoria = categoria;
                if (i.customId === 'nuevo_meme') {
                    nuevaCategoria = 'random';
                } else if (i.customId.startsWith('meme_')) {
                    nuevaCategoria = i.customId.replace('meme_', '');
                }

                const nuevoMeme = await this.obtenerMeme(nuevaCategoria);
                
                const embedActualizado = new EmbedBuilder()
                    .setColor('#FF6B6B')
                    .setTitle('😂 Meme del Día')
                    .setDescription(nuevoMeme.texto)
                    .setImage(nuevoMeme.imagen)
                    .addFields(
                        { name: '📂 Categoría', value: nuevoMeme.categoria, inline: true },
                        { name: '⭐ Rating', value: nuevoMeme.rating, inline: true },
                        { name: '👀 Vistas', value: nuevoMeme.vistas, inline: true }
                    )
                    .setFooter({ text: 'Yumi v1.5.0 | Sistema de Memes' })
                    .setTimestamp();

                await i.editReply({ embeds: [embedActualizado], components: [buttons] });
            });

        } catch (error) {
            console.error('Error generando meme:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ Error al Generar Meme')
                .setDescription('Hubo un problema al generar el meme. Por favor, inténtalo de nuevo.')
                .setFooter({ text: 'Yumi v1.5.0' })
                .setTimestamp();

            await interaction.editReply({ embeds: [errorEmbed], components: [] });
        }
    },

    async obtenerMeme(categoria) {
        // Memes simulados (en un caso real usarías una API como Reddit o 9GAG)
        const memes = {
            programming: [
                {
                    texto: "Cuando el código funciona en mi máquina pero no en producción...",
                    imagen: "https://i.imgflip.com/2/1bij.jpg",
                    categoria: "💻 Programación",
                    rating: "⭐⭐⭐⭐⭐",
                    vistas: "1.2M"
                },
                {
                    texto: "Programador: 'Solo voy a arreglar este pequeño bug...' *3 horas después*",
                    imagen: "https://i.imgflip.com/2/26am.jpg",
                    categoria: "💻 Programación",
                    rating: "⭐⭐⭐⭐",
                    vistas: "856K"
                },
                {
                    texto: "Cuando encuentras el error después de 2 horas y era un punto y coma...",
                    imagen: "https://i.imgflip.com/2/1bgw.jpg",
                    categoria: "💻 Programación",
                    rating: "⭐⭐⭐⭐⭐",
                    vistas: "2.1M"
                }
            ],
            gaming: [
                {
                    texto: "Cuando pierdes contra un bot en el tutorial...",
                    imagen: "https://i.imgflip.com/2/1bij.jpg",
                    categoria: "🎮 Gaming",
                    rating: "⭐⭐⭐⭐",
                    vistas: "743K"
                },
                {
                    texto: "Gamer: 'Solo una partida más...' *5 horas después*",
                    imagen: "https://i.imgflip.com/2/26am.jpg",
                    categoria: "🎮 Gaming",
                    rating: "⭐⭐⭐⭐⭐",
                    vistas: "1.8M"
                }
            ],
            animals: [
                {
                    texto: "Gato: 'No me toques... pero tampoco te vayas'",
                    imagen: "https://i.imgflip.com/2/1bij.jpg",
                    categoria: "🐱 Animales",
                    rating: "⭐⭐⭐⭐⭐",
                    vistas: "3.2M"
                },
                {
                    texto: "Perro: '¿Esa es comida para humanos? Déjame oler...'",
                    imagen: "https://i.imgflip.com/2/26am.jpg",
                    categoria: "🐱 Animales",
                    rating: "⭐⭐⭐⭐",
                    vistas: "1.5M"
                }
            ],
            food: [
                {
                    texto: "Pizza: 'Soy redonda, pero también soy triangular...'",
                    imagen: "https://i.imgflip.com/2/1bij.jpg",
                    categoria: "🍕 Comida",
                    rating: "⭐⭐⭐⭐",
                    vistas: "967K"
                }
            ],
            school: [
                {
                    texto: "Estudiante: '¿Cuándo voy a usar esto en la vida real?'",
                    imagen: "https://i.imgflip.com/2/26am.jpg",
                    categoria: "📚 Escuela",
                    rating: "⭐⭐⭐⭐⭐",
                    vistas: "2.7M"
                }
            ],
            work: [
                {
                    texto: "Jefe: '¿Puedes quedarte 5 minutos más?' *5 horas después*",
                    imagen: "https://i.imgflip.com/2/1bgw.jpg",
                    categoria: "💼 Trabajo",
                    rating: "⭐⭐⭐⭐",
                    vistas: "1.4M"
                }
            ],
            relationships: [
                {
                    texto: "Pareja: '¿En qué estás pensando?' Yo: 'En la expansión del universo...'",
                    imagen: "https://i.imgflip.com/2/1bij.jpg",
                    categoria: "❤️ Relaciones",
                    rating: "⭐⭐⭐⭐⭐",
                    vistas: "1.9M"
                }
            ],
            home: [
                {
                    texto: "Yo: 'Voy a limpiar la casa' *Se sienta en el sofá*",
                    imagen: "https://i.imgflip.com/2/26am.jpg",
                    categoria: "🏠 Hogar",
                    rating: "⭐⭐⭐⭐",
                    vistas: "1.1M"
                }
            ],
            transport: [
                {
                    texto: "Tráfico: 'Te voy a hacer llegar 2 horas tarde'",
                    imagen: "https://i.imgflip.com/2/1bgw.jpg",
                    categoria: "🚗 Transporte",
                    rating: "⭐⭐⭐⭐",
                    vistas: "892K"
                }
            ]
        };

        let memesCategoria;
        if (categoria === 'random') {
            // Mezclar todos los memes
            const todosLosMemes = Object.values(memes).flat();
            memesCategoria = todosLosMemes;
        } else {
            memesCategoria = memes[categoria] || memes.programming;
        }

        // Seleccionar meme aleatorio
        const memeAleatorio = memesCategoria[Math.floor(Math.random() * memesCategoria.length)];
        
        return memeAleatorio;
    }
};