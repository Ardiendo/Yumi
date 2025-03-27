const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, InteractionType } = require('discord.js');
const mongoose = require('mongoose');

const AFKUser = require('../models/afk');

const welcomeMessages = [
    "¡Bienvenido/a de vuelta, @usuario! 🎉 Yumi está feliz de verte otra vez. ¿Listo/a para comenzar la aventura? 🚀",
    "¡Nos alegra verte de nuevo, @usuario! 😊 Yumi estaba esperando para compartir nuevas sorpresas contigo. ¡Vamos allá! 💫",
    "¡@usuario ha regresado! 🚀 Yumi está lista para acompañarte en todo momento. ¿Cómo puedo ayudarte hoy? ✨",
    "¡Esperamos que hayas descansado bien, @usuario! 💤 Yumi está recargada y lista para la acción. ¡Vamos a hacerlo! 💪",
    "¡@usuario está de vuelta con nosotros! 🌟 Yumi está preparada para hacer de tu día una experiencia increíble. ¡A explorar! 🔍"
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('afk')
        .setDescription('🌙 Gestiona tu estado AFK (Away From Keyboard)')
        .addStringOption(option =>
            option.setName('razon')
                .setDescription('📝 Especifica la razón de tu ausencia (opcional)')
                .setRequired(false)),

    emoji: '🚀',
    usage: '/afk [razón]',
    category: 'Utilidad',
    cooldown: 5,
    description: `
    🤖 **AFK Bot**

    Este comando te permite gestionar tu estado AFK (Away From Keyboard).

    📌 **Uso:**
    • \`/afk\` - Abre el menú de gestión AFK
    • \`/afk <razón>\` - Establece tu estado AFK con una razón específica directamente

    🔘 **Botones interactivos:**
    • ⚙️ Establecer AFK - Abre un menú para establecer tu estado AFK.
    • 👁️ Ver Estado AFK - Muestra tu estado AFK actual.
    • 🔙 Volver - Elimina tu estado AFK.
    `,

    async execute(interaction) {
        if (interaction.type !== InteractionType.ApplicationCommand) return;

        const userId = interaction.user.id;
        const reasonOption = interaction.options.getString('razon');

        if (reasonOption) {
            // Si se proporciona una razón directamente con el comando
            const timestamp = Date.now();
            try {
                await AFKUser.updateOne(
                    { userId: userId },
                    { reason: reasonOption, timestamp: timestamp },
                    { upsert: true }
                );
                const afkEmbed = new EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle('🌙 ¡Estás ahora AFK!')
                    .setDescription(`📝 **Razón:** ${reasonOption}`)
                    .setAuthor({ name: interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
                    .setFooter({ text: 'Usa el menú para gestionar tu estado AFK' })
                    .setTimestamp();

                const row = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('remove-afk')
                            .setLabel('Volver')
                            .setEmoji('🔙')
                            .setStyle(ButtonStyle.Primary),
                        new ButtonBuilder()
                            .setCustomId('view-afk-status')
                            .setLabel('Ver Estado AFK')
                            .setEmoji('👁️')
                            .setStyle(ButtonStyle.Secondary),
                    );

                await interaction.reply({ embeds: [afkEmbed], components: [row], ephemeral: true });
                this.setupCollector(interaction, userId); // Iniciar el collector para los botones
            } catch (error) {
                console.error("Error updating AFK status:", error);
                const errorEmbed = new EmbedBuilder()
                    .setColor(0xff0000)
                    .setTitle('❌ Error')
                    .setDescription('Hubo un error al establecer tu estado AFK. Por favor, inténtalo de nuevo.');
                return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        } else {
            // Mostrar el menú principal de AFK
            const menuEmbed = new EmbedBuilder()
                .setColor(0x3498db)
                .setTitle('⚙️ Menú de Gestión AFK')
                .setDescription('Selecciona una opción para gestionar tu estado AFK.')
                .setAuthor({ name: interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
                .setTimestamp();

            const menuRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('set-afk')
                        .setLabel('⚙️ Establecer AFK')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('view-afk-status')
                        .setLabel('👁️ Ver Estado AFK')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('remove-afk')
                        .setLabel('🔙 Volver')
                        .setStyle(ButtonStyle.Danger),
                );

            await interaction.reply({ embeds: [menuEmbed], components: [menuRow], ephemeral: true });
            this.setupCollector(interaction, userId); // Iniciar el collector para los botones del menú
        }
    },

    async setupCollector(interaction, userId) {
        const filter = i => i.user.id === userId && ['set-afk', 'view-afk-status', 'remove-afk', 'set-afk-reason', 'set-afk-no-reason', 'back-to-afk-menu'].includes(i.customId);
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 * 5 }); // Collector de 5 minutos

        collector.on('collect', async i => {
            if (i.customId === 'set-afk') {
                // Mostrar opciones para establecer AFK
                const setAfkEmbed = new EmbedBuilder()
                    .setColor(0x2ecc71)
                    .setTitle('⚙️ Establecer Estado AFK')
                    .setDescription('Elige cómo quieres establecer tu estado AFK.')
                    .setTimestamp();

                const setAfkRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('set-afk-reason')
                            .setLabel('Con Razón')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('📝'),
                        new ButtonBuilder()
                            .setCustomId('set-afk-no-reason')
                            .setLabel('Sin Razón')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('😶'),
                        new ButtonBuilder()
                            .setCustomId('back-to-afk-menu')
                            .setLabel('Volver')
                            .setStyle(ButtonStyle.Danger)
                            .setEmoji('⬅️'),
                    );

                await i.update({ embeds: [setAfkEmbed], components: [setAfkRow], ephemeral: true });
            } else if (i.customId === 'set-afk-reason') {
                // Responder con un modal para que el usuario ingrese la razón (más avanzado, requiere manejo de modales)
                await i.reply({ content: 'Puedes usar el comando `/afk [razón]` para establecer tu razón.', ephemeral: true });
            } else if (i.customId === 'set-afk-no-reason') {
                const timestamp = Date.now();
                try {
                    await AFKUser.updateOne(
                        { userId: userId },
                        { reason: 'No se especificó razón.', timestamp: timestamp },
                        { upsert: true }
                    );
                    const embed = new EmbedBuilder()
                        .setColor(0x00FF00)
                        .setTitle('🌙 ¡Estás ahora AFK!')
                        .setDescription('📝 **Razón:** No se especificó razón.')
                        .setAuthor({ name: i.user.username, iconURL: i.user.displayAvatarURL() })
                        .setFooter({ text: 'Usa el menú para gestionar tu estado AFK' })
                        .setTimestamp();
                    const row = new ActionRowBuilder()
                        .addComponents(
                            new ButtonBuilder()
                                .setCustomId('remove-afk')
                                .setLabel('Volver')
                                .setEmoji('🔙')
                                .setStyle(ButtonStyle.Primary),
                            new ButtonBuilder()
                                .setCustomId('view-afk-status')
                                .setLabel('Ver Estado AFK')
                                .setEmoji('👁️')
                                .setStyle(ButtonStyle.Secondary),
                        );
                    await i.update({ embeds: [embed], components: [row], ephemeral: true });
                } catch (error) {
                    console.error("Error updating AFK status:", error);
                    await i.reply({ content: 'Hubo un error al establecer tu estado AFK.', ephemeral: true });
                }
            } else if (i.customId === 'view-afk-status') {
                const afkEntry = await AFKUser.findOne({ userId: userId });
                if (afkEntry) {
                    const afkDuration = Math.floor((Date.now() - afkEntry.timestamp) / 1000);
                    const detailsEmbed = new EmbedBuilder()
                        .setColor(0x3498db)
                        .setTitle('👁️ Tu Estado AFK')
                        .setDescription(`📝 **Razón:** ${afkEntry.reason}\n🕰️ **Duración:** ${afkDuration} segundos`)
                        .setTimestamp();
                    const backRow = new ActionRowBuilder()
                        .addComponents(
                            new ButtonBuilder()
                                .setCustomId('back-to-afk-menu')
                                .setLabel('Volver')
                                .setStyle(ButtonStyle.Danger)
                                .setEmoji('⬅️'),
                        );
                    await i.update({ embeds: [detailsEmbed], components: [backRow], ephemeral: true });
                } else {
                    await i.reply({ content: 'No estás en estado AFK.', ephemeral: true });
                }
            } else if (i.customId === 'remove-afk') {
                try {
                    await AFKUser.deleteOne({ userId: userId });
                    const welcomeMessage = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)].replace('@usuario', i.user.username);
                    const welcomeEmbed = new EmbedBuilder()
                        .setColor(0x3498db)
                        .setTitle('🎊 ¡Bienvenido/a de vuelta!')
                        .setDescription(welcomeMessage)
                        .setThumbnail(i.user.displayAvatarURL())
                        .setTimestamp();
                    await i.update({ components, embeds: [welcomeEmbed], ephemeral: true });
                } catch (error) {
                    console.error("Error deleting AFK status:", error);
                    await i.reply({ content: 'Hubo un error al eliminar tu estado AFK.', ephemeral: true });
                }
            } else if (i.customId === 'back-to-afk-menu') {
                const menuEmbed = new EmbedBuilder()
                    .setColor(0x3498db)
                    .setTitle('⚙️ Menú de Gestión AFK')
                    .setDescription('Selecciona una opción para gestionar tu estado AFK.')
                    .setAuthor({ name: i.user.username, iconURL: i.user.displayAvatarURL() })
                    .setTimestamp();

                const menuRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('set-afk')
                            .setLabel('⚙️ Establecer AFK')
                            .setStyle(ButtonStyle.Primary),
                        new ButtonBuilder()
                            .setCustomId('view-afk-status')
                            .setLabel('👁️ Ver Estado AFK')
                            .setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder()
                            .setCustomId('remove-afk')
                            .setLabel('🔙 Volver')
                            .setStyle(ButtonStyle.Danger),
                    );
                await i.update({ embeds: [menuEmbed], components: [menuRow], ephemeral: true });
            }
        });

        collector.on('end', () => {
            console.log('AFK menu interaction collector ended.');
            
        });
    },


    async handleMentions(message) {
        if (message.author.bot) return;
        if (message.mentions.users.size > 0) {
            for (const [id, user] of message.mentions.users) {
                try {
                    const row = await AFKUser.findOne({ userId: user.id });
                    if (row) {
                        const afkDuration = Math.floor((Date.now() - row.timestamp) / 1000);
                        const afkEmbed = new EmbedBuilder()
                            .setColor(0xFFD700)
                            .setTitle(`🚨 ${user.username} está AFK`)
                            .setDescription(`📝 **Razón:** ${row.reason}\n🕰️ **Duración:** ${afkDuration} segundos`)
                            .setTimestamp();
                        await message.channel.send({ embeds: [afkEmbed] });
                    }
                } catch (error) {
                    console.error('Error al obtener detalles AFK:', error);
                    const errorEmbed = new EmbedBuilder()
                        .setColor(0xff0000)
                        .setTitle('❌ Error')
                        .setDescription('Hubo un error al obtener los detalles del AFK. Por favor, inténtalo de nuevo.');
                    await message.channel.send({ embeds: [errorEmbed], ephemeral: true });
                }
            }
        }
    }
};