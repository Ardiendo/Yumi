const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ComponentType } = require('discord.js');
const { version: discordjsVersion } = require('discord.js'); 
const mongoose = require('mongoose'); 
const os = require('os'); 

const Developer = '819080793447333918';
const BotVersion = '1.4.0';  
const DeveloperName = '`_.aari._`';
const LogServerId = '1265383271290634322';
const LogChannelId = '1290516437533986891';

function formatUptime(uptime) {
    const uptimeInSeconds = Math.floor(uptime / 1000);
    const days = Math.floor(uptimeInSeconds / 86400);
    const hours = Math.floor((uptimeInSeconds % 86400) / 3600);
    const minutes = Math.floor((uptimeInSeconds % 3600) / 60);
    const seconds = uptimeInSeconds % 60;
    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

async function logToChannel(client, message) {
    try {
        const logChannel = client.guilds.cache.get(LogServerId)?.channels.cache.get(LogChannelId);
        if (logChannel) {
            await logChannel.send(message);
        } else {
            console.error('Log channel not found.');
        }
    } catch (error) {
        console.error('Failed to send log message:', error);
    }
}


module.exports = {
    data: new SlashCommandBuilder()
        .setName('priv')
        .setDescription('⚙️ | Configuración de Yumi'),

    async execute(interaction, client) {
        try {
            const Developer = process.env.DEVELOPER_ID;
            if (interaction.user.id !== Developer) {
                
                const logEmbed = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('🚨 Intento de acceso no autorizado')
                    .setDescription(`**Usuario:** ${interaction.user.tag} (${interaction.user.id})\n**Fecha:** <t:${Math.floor(Date.now() / 1000)}:F>`)
                    .setThumbnail(interaction.user.displayAvatarURL())
                    .setTimestamp()
                    .setFooter({ 
                        text: 'Registro de seguridad', 
                        iconURL: client.user.displayAvatarURL() 
                    });

                await logToChannel(client, { embeds: [logEmbed] });

                const unauthorizedEmbed = new EmbedBuilder()
                    .setColor('#FF4444') 
                    .setTitle('🚨 ¡Acceso Denegado!')
                    .setDescription('No tienes permiso para utilizar este comando.\n\n' +
                                    'Este comando está reservado para el desarrollador del bot.')
                    .setThumbnail('https://cdn.discordapp.com/attachments/1290519053286510695/1349348462084362270/portada_sono-bisque-doll-148.jpg?ex=67d2c62f&is=67d174af&hm=d32a5ddce3425cdad90060bd10a27b84ea5023e12c03a3dcf076d94ed16ef8ab&') 
                    .addFields({ 
                        name: 'Advertencia', 
                        value: 'Intentos de acceso no autorizados serán registrados.', 
                        inline: false 
                    })
                    .setTimestamp()
                    .setFooter({ 
                        text: 'Yumi | Acceso Denegado', 
                        iconURL: client.user.displayAvatarURL() 
                    });

                return await interaction.reply({
                    embeds: [unauthorizedEmbed],
                    ephemeral: true,
                });

            }

            const uptimeString = formatUptime(client.uptime);
            const developerPresence = interaction.guild.members.cache.has(Developer)
                ? '✅ | Mi creadora está en el servidor.'
                : '❌ | Mi creadora no está en el servidor.';

            const libraryInfoOptions = [
                {
                    label: 'Información General',
                    description: 'Información general del bot.',
                    value: 'general_info',
                },
                {
                    label: 'Información de Librerías',
                    description: 'Versiones de las librerías utilizadas.',
                    value: 'library_info',
                },
                {
                    label: 'Información del Sistema',
                    description: 'Información del sistema donde se ejecuta el bot.',
                    value: 'system_info',
                },
                 {
                    label: 'Actualizaciones',
                    description: 'Muestra las ultimas actualizaciones',
                    value: 'updates',
                },
                {
                    label: 'Reiniciar',
                    description: 'Reinicia el bot.',
                    value: 'restart'
                },
                {
                   label: 'Apagar',
                   description: 'Apaga el bot',
                   value: 'shutdown'

                },
                 {
                    label: 'Refrescar',
                    description: 'Refresca los comandos',
                    value: 'refresh'

                },
                {
                    label: 'Salir',
                    description: 'Salir del menu',
                    value: 'exit',

                }

            ];

            const row = new ActionRowBuilder()
                .addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId('library_info_menu')
                        .setPlaceholder('Selecciona una opción...')
                        .addOptions(libraryInfoOptions)
                );

            const initialEmbed = new EmbedBuilder()
                .setColor(0x00ff00)
                .setTitle('⚙️ | Panel de Administración de Yumi')
                .setDescription('📊 menú desplegable para administrar y configurar.')
                .setTimestamp()
                .setFooter({ text: 'Yumi | Panel de Administración', iconURL: client.user.displayAvatarURL({ size: 32, format: 'gif' }) });

            const response = await interaction.reply({ embeds: [initialEmbed], components: [row], fetchReply: true }); 

            const filter = i => i.customId === 'library_info_menu' && i.user.id === Developer;
            const collector = response.createMessageComponentCollector({ filter, time: 60000, componentType: ComponentType.StringSelect });

            collector.on('collect', async i => {
                const selected = i.values[0];

                if (selected === 'general_info') {
                    const generalInfoEmbed = new EmbedBuilder()
                        .setColor('#3498DB') 
                        .setTitle('📊 Información General del Bot')
                        .addFields(
                            { name: '📡 Ping', value: `\`${client.ws.ping}ms\` ⏱️`, inline: true },
                            { name: '🏢 Servidores', value: `\`${client.guilds.cache.size}\``, inline: true },
                            { name: '👥 Usuarios', value: `\`${client.users.cache.size}\``, inline: true },
                            { name: '🏷️ Versión', value: `\`${BotVersion}\` 💻`, inline: true },
                            { name: '🧑‍💻 Dev', value: `\`${DeveloperName}\` 👨‍💻`, inline: true },
                            { name: '🏠 Servidor Actual', value: `\`${interaction.guild.name}\` 🌐`, inline: true },
                            { 
                                name: 'ℹ️ Información del Servidor', 
                                value: `\`Presencia del Developer:\` ${developerPresence} 🧑‍💻`, 
                                inline: false 
                            },
                            { 
                                name: '🔗 Enlaces de Discord', 
                                value: `📜 [Términos y Condiciones](https://discord.com/terms)\n` +
                                       `🛠️ [Servidor de Soporte](https://discord.gg/vZyQ3u5re2)`, 
                                inline: false 
                            }
                        )
                        .setTimestamp()
                        .setFooter({ text: 'Yumi | Información General', iconURL: client.user.displayAvatarURL() });

                    await i.update({ embeds: [generalInfoEmbed], components: [row] });

                } else if (selected === 'library_info') {
                    const libraryInfoEmbed = new EmbedBuilder()
                        .setColor(0x0099ff)
                        .setTitle('Información de Librerías')
                        .addFields(
                            { name: 'Discord.js', value: `v${discordjsVersion}`, inline: true },
                            { name: 'Mongoose', value: `v${mongoose.version}`, inline: true },
                            { name: 'Node.js', value: process.version, inline: true },
                        )
                        .setTimestamp()
                        .setFooter({ text: 'Yumi | Información de Librerías', iconURL: client.user.displayAvatarURL() });

                    await i.update({ embeds: [libraryInfoEmbed], components: [row] });

                } else if (selected === 'system_info') {
                    const systemInfoEmbed = new EmbedBuilder()
                       .setColor(0x0099ff)
                        .setTitle('Información del Sistema')
                        .addFields(
                            { name: '🕰️ Tiempo de Actividad', value: `⏳ ${uptimeString}`, inline: true },
                            { name: '🖥️ Sistema Operativo', value: `${os.type()} ${os.release()} (${os.arch()})`, inline: true }, // More detailed OS info
                            { name: 'CPU', value: `${os.cpus()[0].model}`, inline: true }, // CPU model
                            { name: 'Memoria Total', value: `${(os.totalmem() / 1024 / 1024 / 1024).toFixed(2)} GB`, inline: true },
                            { name: 'Memoria Libre', value: `${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB`, inline: true },
                            { name: '🔋 Uso de CPU', value: `${(process.cpuUsage().system / 1024 / 1024).toFixed(2)} MB`, inline: true}, // Convert to MB
                             { name: '📁 Archivo de Configuración', value: `📄 ${require('path').basename(require.main.filename)}`, inline: true }
                        )
                        .setTimestamp()
                        .setFooter({ text: 'Yumi | Información del Sistema', iconURL: client.user.displayAvatarURL() });

                    await i.update({ embeds: [systemInfoEmbed], components: [row] });
                }
                 else if (selected === 'updates') {

                    const updatesEmbed = new EmbedBuilder()
                        .setColor(0x00ff00)
                        .setTitle('📝 Registro de Actualizaciones')
                        .setDescription('Aquí se muestra el registro de las últimas actualizaciones del bot.')
                        .addFields(
                            {
                                name: 'Actualizaciones',
                                value: `
                                    * Actualización 1: Se agregó el comando de ayuda.
                                    * Actualización 2: Se mejoró la eficiencia del bot.
                                    * Actualización 3: Se agregó el comando de información del servidor.
                                    * Actualización 4: Se añadió sistema de logs para comandos como /Reglases | reglasen.
                                    * Actualización 5: Se añadió sistema de logs a /configemebed.
                                    * Actualización 6: Se actualizó y optimizó el código principal de Yumi.
                                    `,
                                inline: true,
                            }
                        )
                        .setTimestamp()
                        .setFooter({ text: 'Yumi | Registro de Actualizaciones', iconURL: client.user.displayAvatarURL() });

                    await i.update({ embeds: [updatesEmbed], components: [row] });
                }
                 else if (selected === 'restart') {
                    await i.reply({ content: 'Reiniciando...', ephemeral: true });
                    process.exit(0);
                }
                else if (selected === 'shutdown') {
                    await i.reply({ content: 'Apagando...', ephemeral: true });
                    client.destroy();
                }
                else if (selected === 'refresh'){
                     await i.deferUpdate();
                    await interaction.client.commands.get('refresh').execute(interaction, client);
                }
                else if(selected == 'exit'){
                    await i.update({ content: 'Saliendo del panel...', embeds: [], components: [] });
                }
            });


            collector.on('end', collected => {
                if (collected.size === 0) {
                  interaction.editReply({ components: [] }).catch(console.error); 
                }

            });

        } catch (error) {
            console.error(error);
            await interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor(0xff0000)
                        .setTitle('🚫 | Error')
                        .setDescription('Ha ocurrido un error inesperado.  Por favor, inténtalo de nuevo más tarde.')
                        .setTimestamp()
                        .setFooter({ text: 'Yumi | Error', iconURL: client.user.displayAvatarURL() }),
                ],
                ephemeral: true,
            });
        }
    },
};