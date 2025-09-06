const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('traducir')
        .setDescription('🌐 | Traduce texto a diferentes idiomas')
        .addStringOption(option =>
            option.setName('texto')
                .setDescription('El texto que quieres traducir')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('idioma_destino')
                .setDescription('Idioma al que quieres traducir')
                .setRequired(false)
                .addChoices(
                    { name: 'Español', value: 'es' },
                    { name: 'Inglés', value: 'en' },
                    { name: 'Francés', value: 'fr' },
                    { name: 'Alemán', value: 'de' },
                    { name: 'Italiano', value: 'it' },
                    { name: 'Portugués', value: 'pt' },
                    { name: 'Ruso', value: 'ru' },
                    { name: 'Japonés', value: 'ja' },
                    { name: 'Coreano', value: 'ko' },
                    { name: 'Chino', value: 'zh' },
                    { name: 'Árabe', value: 'ar' },
                    { name: 'Holandés', value: 'nl' },
                    { name: 'Sueco', value: 'sv' },
                    { name: 'Noruego', value: 'no' },
                    { name: 'Danés', value: 'da' },
                    { name: 'Finlandés', value: 'fi' },
                    { name: 'Polaco', value: 'pl' },
                    { name: 'Checo', value: 'cs' },
                    { name: 'Húngaro', value: 'hu' },
                    { name: 'Rumano', value: 'ro' },
                    { name: 'Búlgaro', value: 'bg' },
                    { name: 'Croata', value: 'hr' },
                    { name: 'Eslovaco', value: 'sk' },
                    { name: 'Esloveno', value: 'sl' },
                    { name: 'Estonio', value: 'et' },
                    { name: 'Letón', value: 'lv' },
                    { name: 'Lituano', value: 'lt' },
                    { name: 'Griego', value: 'el' },
                    { name: 'Turco', value: 'tr' },
                    { name: 'Hebreo', value: 'he' },
                    { name: 'Hindi', value: 'hi' },
                    { name: 'Tailandés', value: 'th' },
                    { name: 'Vietnamita', value: 'vi' },
                    { name: 'Indonesio', value: 'id' },
                    { name: 'Malayo', value: 'ms' },
                    { name: 'Filipino', value: 'tl' },
                    { name: 'Swahili', value: 'sw' },
                    { name: 'Afrikaans', value: 'af' },
                    { name: 'Catalán', value: 'ca' },
                    { name: 'Euskera', value: 'eu' },
                    { name: 'Galego', value: 'gl' }
                )
        ),

    category: 'Utilidad',
    cooldown: 5,

    async execute(interaction) {
        await interaction.deferReply();

        const texto = interaction.options.getString('texto');
        const idiomaDestino = interaction.options.getString('idioma_destino') || 'en';

        if (texto.length > 1000) {
            return await interaction.editReply({
                content: '❌ El texto no puede tener más de 1000 caracteres.',
                ephemeral: true
            });
        }

        try {
            // Simulación de traducción (en un caso real usarías una API como Google Translate)
            const traduccion = await this.simularTraduccion(texto, idiomaDestino);
            const idiomaNombre = this.obtenerNombreIdioma(idiomaDestino);

            const embed = new EmbedBuilder()
                .setColor('#00BFFF')
                .setTitle('🌐 Traducción Completada')
                .addFields(
                    { name: '📝 Texto Original', value: `\`\`\`\n${texto}\n\`\`\``, inline: false },
                    { name: `🔤 Traducción (${idiomaNombre})`, value: `\`\`\`\n${traduccion}\n\`\`\``, inline: false }
                )
                .setFooter({ text: 'Yumi v1.5.0 | Traducción simulada' })
                .setTimestamp();

            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId('traducir_otro_idioma')
                .setPlaceholder('Traducir a otro idioma')
                .addOptions([
                    { label: 'Español', value: 'es', emoji: '🇪🇸' },
                    { label: 'Inglés', value: 'en', emoji: '🇺🇸' },
                    { label: 'Francés', value: 'fr', emoji: '🇫🇷' },
                    { label: 'Alemán', value: 'de', emoji: '🇩🇪' },
                    { label: 'Italiano', value: 'it', emoji: '🇮🇹' },
                    { label: 'Portugués', value: 'pt', emoji: '🇵🇹' },
                    { label: 'Ruso', value: 'ru', emoji: '🇷🇺' },
                    { label: 'Japonés', value: 'ja', emoji: '🇯🇵' },
                    { label: 'Coreano', value: 'ko', emoji: '🇰🇷' },
                    { label: 'Chino', value: 'zh', emoji: '🇨🇳' },
                    { label: 'Árabe', value: 'ar', emoji: '🇸🇦' },
                    { label: 'Holandés', value: 'nl', emoji: '🇳🇱' },
                    { label: 'Sueco', value: 'sv', emoji: '🇸🇪' },
                    { label: 'Noruego', value: 'no', emoji: '🇳🇴' },
                    { label: 'Danés', value: 'da', emoji: '🇩🇰' },
                    { label: 'Finlandés', value: 'fi', emoji: '🇫🇮' },
                    { label: 'Polaco', value: 'pl', emoji: '🇵🇱' },
                    { label: 'Checo', value: 'cs', emoji: '🇨🇿' },
                    { label: 'Húngaro', value: 'hu', emoji: '🇭🇺' },
                    { label: 'Rumano', value: 'ro', emoji: '🇷🇴' },
                    { label: 'Búlgaro', value: 'bg', emoji: '🇧🇬' },
                    { label: 'Croata', value: 'hr', emoji: '🇭🇷' },
                    { label: 'Eslovaco', value: 'sk', emoji: '🇸🇰' },
                    { label: 'Esloveno', value: 'sl', emoji: '🇸🇮' },
                    { label: 'Estonio', value: 'et', emoji: '🇪🇪' }
                ]);

            const row = new ActionRowBuilder().addComponents(selectMenu);

            await interaction.editReply({ embeds: [embed], components: [row] });

            // Manejar selección de otro idioma
            const filter = i => i.user.id === interaction.user.id && i.customId === 'traducir_otro_idioma';
            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 300000 });

            collector.on('collect', async i => {
                const nuevoIdioma = i.values[0];
                const nuevaTraduccion = await this.simularTraduccion(texto, nuevoIdioma);
                const nuevoIdiomaNombre = this.obtenerNombreIdioma(nuevoIdioma);

                const embedActualizado = new EmbedBuilder()
                    .setColor('#00BFFF')
                    .setTitle('🌐 Traducción Completada')
                    .addFields(
                        { name: '📝 Texto Original', value: `\`\`\`\n${texto}\n\`\`\``, inline: false },
                        { name: `🔤 Traducción (${nuevoIdiomaNombre})`, value: `\`\`\`\n${nuevaTraduccion}\n\`\`\``, inline: false }
                    )
                    .setFooter({ text: 'Yumi v1.5.0 | Traducción simulada' })
                    .setTimestamp();

                await i.update({ embeds: [embedActualizado], components: [row] });
            });

        } catch (error) {
            console.error('Error en traducción:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('❌ Error en la Traducción')
                .setDescription('Hubo un error al procesar la traducción. Por favor, inténtalo de nuevo.')
                .setFooter({ text: 'Yumi v1.5.0' })
                .setTimestamp();

            await interaction.editReply({ embeds: [errorEmbed], components: [] });
        }
    },

    async simularTraduccion(texto, idiomaDestino) {
        // Esta es una simulación. En un caso real usarías una API como Google Translate
        const traduccionesSimuladas = {
            'es': `[ES] ${texto}`,
            'en': `[EN] ${texto}`,
            'fr': `[FR] ${texto}`,
            'de': `[DE] ${texto}`,
            'it': `[IT] ${texto}`,
            'pt': `[PT] ${texto}`,
            'ru': `[RU] ${texto}`,
            'ja': `[JA] ${texto}`,
            'ko': `[KO] ${texto}`,
            'zh': `[ZH] ${texto}`,
            'ar': `[AR] ${texto}`,
            'nl': `[NL] ${texto}`,
            'sv': `[SV] ${texto}`,
            'no': `[NO] ${texto}`,
            'da': `[DA] ${texto}`,
            'fi': `[FI] ${texto}`,
            'pl': `[PL] ${texto}`,
            'cs': `[CS] ${texto}`,
            'hu': `[HU] ${texto}`,
            'ro': `[RO] ${texto}`,
            'bg': `[BG] ${texto}`,
            'hr': `[HR] ${texto}`,
            'sk': `[SK] ${texto}`,
            'sl': `[SL] ${texto}`,
            'et': `[ET] ${texto}`,
            'lv': `[LV] ${texto}`,
            'lt': `[LT] ${texto}`,
            'el': `[EL] ${texto}`,
            'tr': `[TR] ${texto}`,
            'he': `[HE] ${texto}`,
            'hi': `[HI] ${texto}`,
            'th': `[TH] ${texto}`,
            'vi': `[VI] ${texto}`,
            'id': `[ID] ${texto}`,
            'ms': `[MS] ${texto}`,
            'tl': `[TL] ${texto}`,
            'sw': `[SW] ${texto}`,
            'af': `[AF] ${texto}`,
            'ca': `[CA] ${texto}`,
            'eu': `[EU] ${texto}`,
            'gl': `[GL] ${texto}`
        };

        return traduccionesSimuladas[idiomaDestino] || `[${idiomaDestino.toUpperCase()}] ${texto}`;
    },

    obtenerNombreIdioma(codigo) {
        const idiomas = {
            'es': 'Español', 'en': 'Inglés', 'fr': 'Francés', 'de': 'Alemán',
            'it': 'Italiano', 'pt': 'Portugués', 'ru': 'Ruso', 'ja': 'Japonés',
            'ko': 'Coreano', 'zh': 'Chino', 'ar': 'Árabe', 'nl': 'Holandés',
            'sv': 'Sueco', 'no': 'Noruego', 'da': 'Danés', 'fi': 'Finlandés',
            'pl': 'Polaco', 'cs': 'Checo', 'hu': 'Húngaro', 'ro': 'Rumano',
            'bg': 'Búlgaro', 'hr': 'Croata', 'sk': 'Eslovaco', 'sl': 'Esloveno',
            'et': 'Estonio', 'lv': 'Letón', 'lt': 'Lituano', 'el': 'Griego',
            'tr': 'Turco', 'he': 'Hebreo', 'hi': 'Hindi', 'th': 'Tailandés',
            'vi': 'Vietnamita', 'id': 'Indonesio', 'ms': 'Malayo', 'tl': 'Filipino',
            'sw': 'Swahili', 'af': 'Afrikaans', 'ca': 'Catalán', 'eu': 'Euskera', 'gl': 'Galego'
        };
        return idiomas[codigo] || codigo.toUpperCase();
    }
};