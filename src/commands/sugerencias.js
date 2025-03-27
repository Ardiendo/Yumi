const { SlashCommandBuilder, EmbedBuilder, InteractionType, ChannelType, PermissionsBitField } = require('discord.js');
const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

const developerId = '819080793447333918';

async function openDb() {
    return open({
        filename: path.join(__dirname, '../data/suggestions.db'),
        driver: sqlite3.Database
    });
}

async function initializeDatabase() {
    try {
        const db = await openDb();
        await db.exec(`
            CREATE TABLE IF NOT EXISTS suggestions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                guildId TEXT NOT NULL,
                userId TEXT NOT NULL,
                suggestion TEXT NOT NULL,
                status TEXT DEFAULT 'pending',
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await db.close();
        console.log("Suggestions database initialized.");
    } catch (error) {
        console.error("Error initializing database:", error);
       
        throw error;
    }
}


initializeDatabase().catch(err => {
    console.error("Failed to initialize database. Exiting.", err);
    process.exit(1); 
});


module.exports = {
    data: new SlashCommandBuilder()
        .setName('sugerencias')
        .setDescription('Gestión de sugerencias del servidor')
        .addSubcommand(subcommand =>
            subcommand
                .setName('set')
                .setDescription('Configura el canal de sugerencias')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Elige el canal para las sugerencias')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildText)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('logs')
                .setDescription('Configura el canal de logs para las sugerencias')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Elige el canal para los logs de sugerencias')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildText)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('crear')
                .setDescription('Crea una nueva sugerencia')
                .addStringOption(option =>
                    option.setName('sugerencia')
                        .setDescription('El texto de la sugerencia')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setDescription('Elimina una sugerencia')
                .addStringOption(option =>
                    option.setName('id')
                        .setDescription('ID de la sugerencia a eliminar (numérico)')
                        .setRequired(true)
                )
        ),

    async execute(interaction, client) {
        if (interaction.type !== InteractionType.ApplicationCommand) return;

        const subcommand = interaction.options.getSubcommand();

        try {
            if (subcommand === 'set') {
                if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
                    return await interaction.reply({ content: 'No tienes permiso para configurar el canal de sugerencias.', ephemeral: true });
                }

                const suggestionChannel = interaction.options.getChannel('channel');
                if (!suggestionChannel || suggestionChannel.type !== ChannelType.GuildText) {
                    return await interaction.reply({ content: 'Debes seleccionar un canal de texto válido.', ephemeral: true });
                }

               
                client.suggestionChannelId = suggestionChannel.id; 

                const embed = new EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle('✅ Canal de Sugerencias Configurado')
                    .setDescription(`El canal de sugerencias ha sido configurado a ${suggestionChannel}.`)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });


            } else if (subcommand === 'logs') {
                if (interaction.user.id !== developerId) {
                    const unauthorizedEmbed = new EmbedBuilder()
                        .setColor(0xff0000)
                        .setTitle('🚫 Acceso Denegado')
                        .setDescription('Solo el desarrollador puede usar este comando.')
                        .setTimestamp();
                    return await interaction.reply({ embeds: [unauthorizedEmbed], ephemeral: true });
                }

                const logsChannel = interaction.options.getChannel('channel');
                 if (!logsChannel || logsChannel.type !== ChannelType.GuildText) {
                    return await interaction.reply({content: 'Debes proporcionar un canal de texto válido para los logs.', ephemeral: true});
                }

               
                client.logsChannelId = logsChannel.id; 

                const embed = new EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle('✅ Canal de Logs Configurado')
                    .setDescription(`El canal de logs ha sido configurado a ${logsChannel}.`)
                    .setTimestamp();
                await interaction.reply({ embeds: [embed] });

            } else if (subcommand === 'crear') {
                if (!client.suggestionChannelId) {
                    return await interaction.reply({ content: 'El canal de sugerencias no ha sido configurado. Usa `/sugerencias set` primero.', ephemeral: true });
                }

                const suggestionText = interaction.options.getString('sugerencia');
                if (!suggestionText || suggestionText.trim().length === 0) {
                     return await interaction.reply({content: "La sugerencia no puede estar vacía.", ephemeral: true});
                }

                const suggestionChannel = client.channels.cache.get(client.suggestionChannelId);
              
                if (!suggestionChannel || !suggestionChannel.permissionsFor(interaction.guild.members.me).has(PermissionsBitField.Flags.SendMessages)) {
                    return await interaction.reply({ content: 'No se pudo encontrar el canal de sugerencias configurado, o el bot no tiene permisos para enviar mensajes allí. Por favor, configúralo de nuevo.', ephemeral: true });
                }


                const db = await openDb();
                try {
                    const result = await db.run(
                        'INSERT INTO suggestions (guildId, userId, suggestion) VALUES (?, ?, ?)',
                        [interaction.guild.id, interaction.user.id, suggestionText]
                    );

                    const suggestionId = result.lastID;

                    const embed = new EmbedBuilder()
                        .setColor(0x00FF00)
                        .setTitle('📌 Nueva Sugerencia')
                        .setDescription(suggestionText)
                        .setTimestamp()
                        .setFooter({ text: `Sugerencia de ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() });

                    try {
                        await suggestionChannel.send({ embeds: [embed] });
                    } catch (sendError) {
                        console.error("Failed to send suggestion to channel:", sendError);
                         await interaction.reply({ content: `Tu sugerencia fue guardada con ID: ${suggestionId}, pero hubo un error al enviarla al canal de sugerencias.`, ephemeral: true });
                         return; 
                    }

                    await interaction.reply({ content: `Tu sugerencia ha sido enviada con éxito. ID: ${suggestionId}`, ephemeral: true });

                    if (client.logsChannelId) {
                        const logsChannel = client.channels.cache.get(client.logsChannelId);
                        
                        if (logsChannel && logsChannel.permissionsFor(interaction.guild.members.me).has(PermissionsBitField.Flags.SendMessages)) {
                            const logEmbed = new EmbedBuilder()
                                .setColor(0x0000ff)
                                .setTitle('📝 Nueva Sugerencia Registrada')
                                .setDescription(`**Usuario:** ${interaction.user.tag} (${interaction.user.id})\n**Sugerencia:** ${suggestionText}\n**ID:** ${suggestionId}`)
                                .setTimestamp();
                            await logsChannel.send({ embeds: [logEmbed] });
                        } else {
                            console.warn("Logs channel is set, but either it doesn't exist, or the bot doesn't have permission to send messages there.");
                        }
                    }

                } catch (dbError) {
                    console.error("Database error during suggestion creation:", dbError);
                     await interaction.reply({ content: `Ocurrió un error al guardar tu sugerencia. Por favor, intenta de nuevo.`, ephemeral: true });
                } finally {
                    await db.close();
                }

            } else if (subcommand === 'delete') {
                if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
                    return await interaction.reply({ content: 'No tienes permiso para eliminar sugerencias.', ephemeral: true });
                }

                const suggestionId = interaction.options.getString('id');

                if (!/^\d+$/.test(suggestionId)) {
                    return await interaction.reply({ content: 'El ID de la sugerencia debe ser un número.', ephemeral: true });
                }

                const db = await openDb();
                try {
                    const result = await db.run('DELETE FROM suggestions WHERE id = ?', suggestionId);

                    if (result.changes === 0) {
                        return await interaction.reply({ content: `No se encontró ninguna sugerencia con ID: ${suggestionId}`, ephemeral: true });
                    }

                    const embed = new EmbedBuilder()
                        .setColor(0xFF0000)
                        .setTitle('🗑️ Sugerencia Eliminada')
                        .setDescription(`Se ha eliminado la sugerencia con ID: ${suggestionId}.`)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });

                    if (client.logsChannelId) {
                        const logsChannel = client.channels.cache.get(client.logsChannelId);
                          
                        if (logsChannel && logsChannel.permissionsFor(interaction.guild.members.me).has(PermissionsBitField.Flags.SendMessages)) {
                            const logEmbed = new EmbedBuilder()
                                .setColor(0xff0000)
                                .setTitle('🗑️ Sugerencia Eliminada (Log)')
                                .setDescription(`**Eliminada por:** ${interaction.user.tag} (${interaction.user.id})\n**ID de Sugerencia:** ${suggestionId}`)
                                .setTimestamp();
                            await logsChannel.send({ embeds: [logEmbed] });
                        } else {
                            console.warn("Logs channel is set, but either it doesn't exist or the bot doesn't have permissions to send messages there.");
                        }
                    }
                } catch(dbError) {
                     console.error("Database error during suggestion deletion:", dbError);
                     await interaction.reply({ content: `Hubo un error al intentar eliminar la sugerencia.`, ephemeral: true });
                }finally {
                    await db.close();
                }
            } else {
                 await interaction.reply({content: "Subcomando desconocido.", ephemeral: true});
            }

        } catch (error) {
            console.error('Error:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Error')
                .setDescription(`Ocurrió un error inesperado: ${error.message || 'Desconocido'}`) 
                .setTimestamp();

            
            if (!interaction.replied && !interaction.deferred) {
               await interaction.reply({ embeds: [errorEmbed], ephemeral: true }).catch(replyError => {
                   console.error("Failed to send error reply:", replyError);
               });
            } else {
                
               await interaction.followUp({ embeds: [errorEmbed], ephemeral: true }).catch(followUpError => {
                   console.error("Failed to send error followUp:", followUpError);
               });
            }
        }
    }
};