const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const axios = require('axios');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('clima')
        .setDescription('🌤️ | Obtén información del clima en tiempo real')
        .addStringOption(option =>
            option.setName('ciudad')
                .setDescription('Nombre de la ciudad para consultar el clima')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('pais')
                .setDescription('Código del país (opcional, ej: ES, MX, US)')
                .setRequired(false)
        ),

    category: 'Utilidad',
    cooldown: 10,

    async execute(interaction) {
        await interaction.deferReply();

        const ciudad = interaction.options.getString('ciudad');
        const pais = interaction.options.getString('pais') || '';
        const ubicacion = pais ? `${ciudad},${pais}` : ciudad;

        try {
            // Usar OpenWeatherMap API (necesitarás una API key)
            const API_KEY = process.env.OPENWEATHER_API_KEY || 'demo';
            
            if (API_KEY === 'demo') {
                const demoEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTitle('🌤️ Información del Clima')
                    .setDescription(`**Ciudad:** ${ciudad}\n**País:** ${pais || 'No especificado'}\n\n⚠️ **Modo Demo**\nPara usar el comando de clima real, configura la variable de entorno \`OPENWEATHER_API_KEY\` con tu API key de OpenWeatherMap.`)
                    .addFields(
                        { name: '🌡️ Temperatura', value: '22°C', inline: true },
                        { name: '🌤️ Condición', value: 'Parcialmente nublado', inline: true },
                        { name: '💨 Viento', value: '15 km/h', inline: true },
                        { name: '💧 Humedad', value: '65%', inline: true },
                        { name: '👁️ Visibilidad', value: '10 km', inline: true },
                        { name: '🌡️ Sensación', value: '24°C', inline: true }
                    )
                    .setFooter({ text: 'Yumi v1.5.0 | Modo Demo' })
                    .setTimestamp();

                const refreshButton = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('refresh_weather')
                            .setLabel('🔄 Actualizar')
                            .setStyle(ButtonStyle.Primary)
                    );

                await interaction.editReply({ embeds: [demoEmbed], components: [refreshButton] });
                return;
            }

            const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${ubicacion}&appid=${API_KEY}&units=metric&lang=es`);
            const data = response.data;

            const weatherEmoji = {
                '01d': '☀️', '01n': '🌙',
                '02d': '⛅', '02n': '☁️',
                '03d': '☁️', '03n': '☁️',
                '04d': '☁️', '04n': '☁️',
                '09d': '🌧️', '09n': '🌧️',
                '10d': '🌦️', '10n': '🌧️',
                '11d': '⛈️', '11n': '⛈️',
                '13d': '❄️', '13n': '❄️',
                '50d': '🌫️', '50n': '🌫️'
            };

            const icon = data.weather[0].icon;
            const emoji = weatherEmoji[icon] || '🌤️';

            const embed = new EmbedBuilder()
                .setColor('#00BFFF')
                .setTitle(`${emoji} Clima en ${data.name}, ${data.sys.country}`)
                .setDescription(`**${data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1)}**`)
                .addFields(
                    { name: '🌡️ Temperatura', value: `${Math.round(data.main.temp)}°C`, inline: true },
                    { name: '🌡️ Sensación', value: `${Math.round(data.main.feels_like)}°C`, inline: true },
                    { name: '📊 Min/Max', value: `${Math.round(data.main.temp_min)}°C / ${Math.round(data.main.temp_max)}°C`, inline: true },
                    { name: '💨 Viento', value: `${data.wind.speed} m/s`, inline: true },
                    { name: '💧 Humedad', value: `${data.main.humidity}%`, inline: true },
                    { name: '👁️ Visibilidad', value: `${Math.round(data.visibility / 1000)} km`, inline: true },
                    { name: '🌬️ Presión', value: `${data.main.pressure} hPa`, inline: true },
                    { name: '🌅 Amanecer', value: `<t:${data.sys.sunrise}:t>`, inline: true },
                    { name: '🌇 Atardecer', value: `<t:${data.sys.sunset}:t>`, inline: true }
                )
                .setThumbnail(`https://openweathermap.org/img/wn/${icon}@2x.png`)
                .setFooter({ text: `Yumi v1.5.0 | Última actualización` })
                .setTimestamp();

            const refreshButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('refresh_weather')
                        .setLabel('🔄 Actualizar')
                        .setStyle(ButtonStyle.Primary)
                );

            await interaction.editReply({ embeds: [embed], components: [refreshButton] });

            // Manejar el botón de actualizar
            const filter = i => i.user.id === interaction.user.id && i.customId === 'refresh_weather';
            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 300000 });

            collector.on('collect', async i => {
                await i.deferUpdate();
                await this.execute(interaction);
            });

        } catch (error) {
            console.error('Error fetching weather:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ Error al obtener el clima')
                .setDescription(`No se pudo obtener información del clima para **${ciudad}**.\n\n**Posibles causas:**\n• Ciudad no encontrada\n• Error de conexión\n• API key inválida`)
                .setFooter({ text: 'Yumi v1.5.0' })
                .setTimestamp();

            await interaction.editReply({ embeds: [errorEmbed], components: [] });
        }
    }
};