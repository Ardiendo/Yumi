const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('svrolelist')
        .setDescription('📜 Muestra la lista de roles del servidor.'),

    async execute(interaction) {
        try {
            await interaction.deferReply({ ephemeral: true });

            const guild = interaction.guild;
            const user = interaction.user;
            const owner = await guild.fetchOwner();

            const roles = guild.roles.cache
                .filter(role => role.name !== '@everyone')
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(role => `<@&${role.id}> (ID: ${role.id})`);

            const chunkSize = 10;
            const rolesChunks = [];
            

            for (let i = 0; i < roles.length; i += chunkSize) {
                rolesChunks.push(roles.slice(i, i + chunkSize).join('\n'));
            }

            const embeds = rolesChunks.map((chunk, index) =>
                new EmbedBuilder()
                    .setTitle(`📜 Roles en el Servidor | ${guild.name} (Página ${index + 1}/${rolesChunks.length})`)
                    .setThumbnail(guild.iconURL())
                    .setDescription(`Lista de roles en el servidor **${guild.name}**.`)
                    .addFields(
                        { name: '📋 Lista de roles', value: chunk || 'No hay roles disponibles.', inline: false }
                    )
                    .setColor('#FFA500')
                    .setTimestamp()
            );

            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('prevPage')
                        .setLabel('◀️ Anterior')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(embeds.length <= 1),
                    new ButtonBuilder()
                        .setCustomId('nextPage')
                        .setLabel('Siguiente ▶️')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(embeds.length <= 1),
                    new ButtonBuilder()
                        .setCustomId('myRoles')
                        .setLabel('👤 Mi perfil')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('ownerInfo')
                        .setLabel('👑 Dueño')
                        .setStyle(ButtonStyle.Secondary)
                );

            await interaction.editReply({ embeds: [embeds[0]], components: [buttons] });

            let currentPage = 0;

            const filter = i => ['prevPage', 'nextPage', 'myRoles', 'ownerInfo'].includes(i.customId) && i.user.id === interaction.user.id;

            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

            collector.on('collect', async i => {
                if (i.customId === 'nextPage') {
                    currentPage = (currentPage + 1) % embeds.length;
                } else if (i.customId === 'prevPage') {
                    currentPage = (currentPage - 1 + embeds.length) % embeds.length;
                } else if (i.customId === 'myRoles') {
                    const member = guild.members.cache.get(interaction.user.id);
                    const userRoles = member.roles.cache
                        .filter(role => role.id !== guild.id)
                        .map(role => `<@&${role.id}> (ID: ${role.id})`);

                    const userRolesEmbed = new EmbedBuilder()
                        .setTitle(`👤 Información del Usuario | ${user.username}`)
                        .setDescription(`Aquí se muestra la información del usuario ${user.username}. | 📋 Command /svrolelist.`)
                        .addFields(
                            {
                                name: '👥 Información Básica',
                                value: `**Nombre de Usuario:** ${user.username}\n**ID del Usuario:** ${user.id}`,
                                inline: false
                            },
                            {
                                name: '📆 Fecha de Creación de la Cuenta',
                                value: user.createdAt.toLocaleString(),
                                inline: true
                            },
                            {
                                name: '👥 Roles del Usuario',
                                value: userRoles.length > 0 ? userRoles.join('\n') : 'No tienes roles en este servidor.',
                                inline: false
                            }
                        )
                        .setColor('#3498db')
                        .setThumbnail(user.displayAvatarURL())
                        .setFooter({
                            text: 'Información del Usuario',
                            iconURL: user.displayAvatarURL()
                        })
                        .setTimestamp();

                    await i.reply({ embeds: [userRolesEmbed], ephemeral: true });
                    return;
                } else if (i.customId === 'ownerInfo') {
                    const memberOwner = await guild.members.fetch(owner.id);
                    const embedOwner = new EmbedBuilder()
                        .setTitle(`👑 Información del Dueño | ${owner.username}`)
                        .setThumbnail(owner.displayAvatarURL({ dynamic: true, size: 1024 }))
                        .setDescription(`Información sobre el dueño del servidor **${guild.name}**: **${owner.tag}**.`)
                        .addFields(
                            { name: '👤 Nombre de usuario', value: owner.username, inline: true },
                            { name: '#️⃣ Tag', value: owner.discriminator, inline: true },
                            { name: '🆔 ID', value: owner.id, inline: false },
                            { name: '🗓️ Cuenta creada', value: `<t:${Math.floor(owner.createdTimestamp / 1000)}:F>`, inline: true },
                            { name: '📥 Se unió al servidor', value: memberOwner.joinedTimestamp ? `<t:${Math.floor(memberOwner.joinedTimestamp / 1000)}:F>` : 'No disponible', inline: true },
                            { name: '✨ Nitro Booster', value: memberOwner.premiumSinceTimestamp ? `<t:${Math.floor(memberOwner.premiumSinceTimestamp / 1000)}:R>` : 'No', inline: true },
                            { name: '🎨 Color del rol', value: memberOwner.displayHexColor !== '#000000' ? memberOwner.displayHexColor : 'Ninguno', inline: true },
                            { name: '🎭 Roles', value: memberOwner.roles.cache.size > 1 ? memberOwner.roles.cache.filter(r => r.id !== guild.id).map(r => r.toString()).join(', ') : 'Ninguno', inline: false }
                        )
                        .setColor('#FFA500')
                        .setTimestamp();

                    await i.reply({ embeds: [embedOwner], ephemeral: true });
                    return;
                }

                await i.update({ embeds: [embeds[currentPage]], components: [buttons] });
            });

        } catch (error) {
            console.error('Error al procesar la interacción:', error);
            if (!interaction.replied) {
                await interaction.reply({ content: 'Hubo un error al procesar tu solicitud.', ephemeral: true });
            }
        }
    }
};