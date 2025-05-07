const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, InteractionType } = require('discord.js');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord-api-types/v9');
const os = require('os');
const { default: mongoose } = require('mongoose');
const { random } = require('colors');
const { getMongoDbStatus } = require('../utils/mongoDbStatus');

const botVersion = '1.4.0';
const developer = '_.aari._';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('infyumi')
    .setDescription('⚙️ Obtén información detallada sobre el bot Yumi'),

  async execute(interaction) {
    if (interaction.type !== InteractionType.ApplicationCommand) return;

    const client = interaction.client;

    try {
      const yumiEmbed = await createYumiEmbed(client);
      const row = createActionRow(interaction.user.id);

      const reply = await interaction.reply({
        embeds: [yumiEmbed],
        components: [row],
      });
      await handleCollector(interaction, client, reply);
    } catch (error) {
      await handleInfyumiError(interaction, error);
    }
  },
};

function isOwner(userId) {
  return userId === process.env.OWNER_ID;
}

function createActionRow(userId) {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('update_info')
      .setLabel('Actualizar Información')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('🔄')
  );

  if (isOwner(userId)) {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId('refresh_command')
        .setLabel('Ejecutar /refresh')
        .setStyle(ButtonStyle.Success)
        .setEmoji('♻️')
    );
  }

  return row;
}

async function handleCollector(interaction, client, reply) {
  const filter = (i) => (i.customId === 'update_info' || i.customId === 'refresh_command') && i.user.id === interaction.user.id;
  const collector = reply.createMessageComponentCollector({ filter, time: 300000 });

  collector.on('collect', async (i) => {
    try {
      if (i.customId === 'update_info') {
        await handleUpdateInfo(i, client);
      } else if (i.customId === 'refresh_command') {
        await handleRefreshCommand(i, interaction, client, reply);
      }
    } catch (error) {
      await handleInteractionError(i, error);
    }
  });

  collector.on('end', async () => {
    try {
      await reply.edit({ components: [] });
      logger.info('Collector de /infyumi finalizado.');
    } catch (error) {
      logger.error('❌ Error al finalizar el collector de /infyumi:', error);
    }
  });
}

async function handleUpdateInfo(i, client) {
  const updatedEmbed = await createYumiEmbed(client);
  await i.update({ embeds: [updatedEmbed] });
}

async function handleRefreshCommand(i, originalInteraction, client, reply) {
  await i.deferUpdate();

  const loadingEmbed = new EmbedBuilder()
    .setColor('#FFFF00')
    .setTitle('🔄 Refrescando los comandos... 🔄')
    .setDescription('🚀 Intentando refrescar los comandos y mejorar el ping de Yumi... 🚀\n\nPor favor, espera un momento. 😊')
    .setTimestamp()
    .setFooter({
      text: 'Sistema de Mantenimiento | V1.4.0',
      iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
    });

  const refreshMsg = await i.followUp({ embeds: [loadingEmbed], ephemeral: true });

  try {
    await refreshCommands(client, originalInteraction);
    logger.info('✅ Comandos recargados exitosamente.');

    const successEmbed = new EmbedBuilder()
      .setColor('#008000')
      .setTitle('✅ ¡Comandos Refrescados! ✅')
      .setDescription('Los comandos han sido recargados exitosamente.')
      .setTimestamp()
      .setFooter({
        text: 'Sistema de Mantenimiento | V1.4.0',
        iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
      });

    await refreshMsg.edit({ embeds: [successEmbed] });

    const updatedEmbed = await createYumiEmbed(client);
    await reply.edit({ embeds: [updatedEmbed] });

    const changesRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('show-changes')
        .setLabel('Mostrar Cambios Recientes')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🆕')
    );
    await reply.edit({ components: [changesRow] });

    const changesCollector = reply.createMessageComponentCollector({
      filter: (i) => i.customId === 'show-changes' && i.user.id === originalInteraction.user.id,
      time: 60000,
    });

    changesCollector.on('collect', async (i) => {
      await handleShowChanges(i, client);
    });

    changesCollector.on('end', () => {
      logger.info('Collector de cambios recientes finalizado.');
    });

  } catch (error) {
    await handleRefreshError(error, refreshMsg);
  }
}

async function handleShowChanges(i, client) {
  try {
    const changesEmbed = new EmbedBuilder()
      .setColor('#0000FF')
      .setTitle('Cambios Recientes 📰')
      .setDescription(
        'Aquí tienes una lista de los cambios más recientes en Yumi: 🚀\n\n' +
        '**Resumen de Mejoras:**\n' +
        '- Se han añadido nuevos comandos para mejorar la interacción y obtener información del servidor.\n' +
        '- Se ha actualizado un comando existente para una mejor experiencia de usuario.\n' +
        '- Se han implementado mejoras en un comando existente para proporcionar información en tiempo real y una mejor visualización.\n' +
        '- Se ha mejorado el manejo de errores para una mayor estabilidad y una depuración más sencilla.\n' +
        '- Se ha añadido un sistema de registro de inicio más completo, con notificaciones al canal de logs y al desarrollador en caso de errores críticos.\n' +
        '- Se ha añadido la visualización de la actividad actual en la consola, junto a los detalles de la misma.'
      )
      .addFields(
        {
          name: '🆕 Nuevo Comando: `/svrolelist`',
          value: 'Este comando te permite ver una lista completa de todos los roles disponibles en el servidor. 📋',
        },
        {
          name: '🔄 Comando Actualizado: `/help`',
          value: 'El comando `/help` ahora incluye botones interactivos para navegar fácilmente por la lista de comandos. ¡Descubre todas las funciones de Yumi de forma más intuitiva! ➡️',
        },
        {
          name: '✨ Mejora en `/infyumi`',
          value: '`/infyumi` ahora proporciona información en tiempo real y una visualización mejorada. ¡Obtén datos actualizados al instante! ⏱️',
        },
        {
          name: '🛡️ Manejo de Errores Mejorado',
          value: 'Se ha implementado un sistema de manejo de errores más robusto y modular, facilitando la identificación y resolución de problemas. 🐛➡️🛠️',
        },
        {
          name: '📝 Registro de Inicio Detallado',
          value: 'Ahora se registra el tiempo de inicio del bot, se envía un mensaje al canal de logs con información detallada de la conexión y se notifica al desarrollador en caso de errores críticos. ⏱️➡️🔔',
        },
        {
          name: '🖥️ Visualización de Actividad en Consola',
          value: 'Se ha añadido la visualización de la actividad actual en la consola, junto a los detalles de la misma, para un mejor seguimiento en tiempo real. 👁️‍🗨️➡️🖥️',
        },
        {
          name: '🚀 ¡Yumi ha sido actualizada!',
          value: 'A continuación se detallan los cambios, mejoras y nuevas funcionalidades que se han implementado en el sistema. Estas actualizaciones buscan mejorar tanto la experiencia de usuario como la eficiencia de las operaciones.\n\n' +
          '**1. Mejora de Comandos:**\n' +
          '- **Comandos de Moderación (Ban, Kick, Mute, Clear):**\n' +
          '  - Mayor gestión de errores con mensajes detallados.\n' +
          '  - Respuestas interactivas con embeds que informan sobre el estado de las acciones.\n' +
          '  - Detalles adicionales como la razón y el usuario que ejecutó el comando.\n\n' +
          '- **Mejora en el Comando `avatar`:**\n' +
          '  - Se implementó un sistema de descarga para el avatar de los miembros.\n' +
          '  - Mensajes de error mejorados y más amigables con emojis y colores.\n\n' +
          '- **Comando `mute`:**\n' +
          '  - Rediseño del flujo de trabajo para una mayor robustez.\n' +
          '  - Validaciones mejoradas para controlar si el miembro está silenciado.\n' +
          '  - Mensajes claros y gestión del tiempo de mute.\n\n' +
          '- **Comando `clear`:**\n' +
          '  - Validación más robusta del número de mensajes a eliminar.\n' +
          '  - Resumen detallado de los mensajes eliminados.\n' +
          '  - Optimización para eliminar mensajes en lotes de manera eficiente.\n\n' +
          '- **Estado y Comandos Disponibles en el Bot:**\n' +
          '  - Mensaje visual con el estado de actividad del bot.\n' +
          '  - Lista dinámica de comandos disponibles que se actualiza al reiniciar el bot.\n\n' +
          '- **Mejoras Estéticas:**\n' +
          '  - Mensajes de error más amigables y fáciles de entender.\n' +
          '  - Uso consistente de embeds con colores y emojis personalizados.\n\n' +
          '- **Optimización en el envío de Embeds:**\n' +
          '  - Mejor manejo de errores al enviar embeds, con un sistema de "try-catch".\n' +
          '  - Errores presentados con un diseño visual consistente y mensajes claros.\n\n' +
          '- **Notificación al Canal de Log:**\n' +
          '  - Nueva característica de notificación en el canal de log al iniciar el bot, con detalles sobre los comandos activos.\n\n' +
          '**Resumen:**\n' +
          'Estas actualizaciones mejoran la funcionalidad y el rendimiento de Yumi Bot, enriqueciendo la experiencia de moderación, la interacción con los usuarios y la estética general del sistema. ¡Ahora es más fácil gestionar miembros y realizar tareas de moderación de manera fluida y eficiente!\n\n' +
          '**¡soon 1.4.0.1! 🚀**'
        }
      )
      .setTimestamp()
      .setFooter({
        text: 'Sistema de Actualizaciones | V1.4.0 ✨',
        iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
      });

    await i.reply({ embeds: [changesEmbed], ephemeral: true });
  } catch (error) {
    await handleShowChangesError(i, error);
  }
}

async function refreshCommands(client, interaction) {
  const commands = [];
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    delete require.cache[require.resolve(filePath)];
    const command = require(filePath);
    commands.push(command.data.toJSON());
    client.commands.set(command.data.name, command);
  }

  const rest = new REST({ version: '9' }).setToken(process.env.DISCORD_TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(client.user.id, interaction.guildId ),
    { body: commands },
  );
}

async function handleInfyumiError(interaction, error) {
  logger.error('❌ Error al ejecutar /infyumi:', error);
  const errorEmbed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle('❌ Error en /infyumi ❌')
    .setDescription(
      'Ha ocurrido un error al intentar obtener la información del bot.\n' +
      'Por favor, revisa los registros para más detalles.'
    )
    .setTimestamp()
    .setFooter({
      text: `Yumi | Error Handler`,
      iconURL: interaction.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
    });

  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ embeds: [errorEmbed], components: [] });
    } else {
      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
  } catch (sendError) {
    logger.error('❌ Error al enviar el embed de error:', sendError);
    await interaction.reply({
      content: '❌ Ha ocurrido un error al ejecutar /infyumi. Por favor, contacta con el desarrollador.',
      ephemeral: true,
    });
  }
}

async function createYumiEmbed(client) {
  const botStatus = client.ws.status === 0 ? '🟢 Online' : '🔴 Desconectado';
  const uptime = formatUptime(process.uptime());
  const totalMemory = formatBytes(os.totalmem());
  const usedMemory = formatMemoryUsage(process.memoryUsage().heapUsed);
  const memoryPercent = ((process.memoryUsage().heapUsed / os.totalmem()) * 100).toFixed(2);
  const latency = client.ws.ping > 0 ? `\`${client.ws.ping} ms\`` : 'Calculando...';
  const serverCount = client.guilds.cache.size;
  const userCount = client.users.cache.size; 
                                           
  const nodeVersion = process.version;
  const discordJsVersion = require('discord.js').version;
  const systemPlatform = process.platform;
  const systemArch = process.arch;
  const systemUptime = formatUptime(os.uptime());
  const lastUpdate = `<t:${Math.floor(Date.now() / 1000)}:R>`;
  
  const mongoDbStatus = await getMongoDbStatus();


  const embed = new EmbedBuilder()
    .setColor(0x0099FF) 
    .setThumbnail(client.user.displayAvatarURL({ dynamic: true, size: 512 }))
    .addFields(
      { name: '🤖 Estado del Bot', value: botStatus, inline: true },
      { name: '⏳ Último Inicio', value: lastUpdate, inline: true }, 
      { name: '📅 Versión', value: `\`${botVersion}\``, inline: true },
      { name: '👨‍💻 Desarrollador', value: developer, inline: true },
      { name: '🕒 Tiempo Activo', value: `\`${uptime}\``, inline: true },
      {
        name: '📊 Uso de Memoria',
        value: `\`${usedMemory} MB / ${totalMemory} (${memoryPercent}%)\``,
        inline: true,
      },
      { name: '📶 Latencia API', value: latency, inline: true },
      { name: '💾 Estado de MongoDB', value: mongoDbStatus, inline: true }, 
      { name: '🌐 Servidores', value: `\`${serverCount}\``, inline: true },
      { name: '👥 Usuarios (Caché)', value: `\`${userCount}\``, inline: true },
      { name: '📚 Node.js', value: `\`${nodeVersion}\``, inline: true },
      { name: '💫 Discord.js', value: `\`v${discordJsVersion}\``, inline: true },
      { name: '💻 Sistema', value: `\`${systemPlatform} (${systemArch})\``, inline: true },
      { name: '⏳ Tiempo Activo del Sistema', value: `\`${systemUptime}\``, inline: true },
      { name: '⚙️ Uso de CPU', value: `\`${await getCPUUsage()}%\``, inline: true },
      
      { name: '📅 Última Actualización | Embed', value: lastUpdate, inline: true }, 
      { name: '🔄 Updates Recientes', value: '¡Haz clic en el botón de abajo para ver los cambios recientes!', inline: true },
    )

    .setImage(client.user.displayAvatarURL({ dynamic: true, size: 512 }))
    .setFooter({
      text: `Yumi | Información Completa | ${botVersion}`,
      iconURL: client.user.displayAvatarURL({ size: 32, format: 'png', dynamic: true }),
    });

  return embed;
}


function formatUptime(seconds) {
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${d}d ${h}h ${m}m ${s}s`;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatMemoryUsage(bytes) {
  return (bytes / 1024 / 1024).toFixed(2); 
}

async function getCPUUsage() {
  return new Promise((resolve) => {
    const start = cpuAverage();
    setTimeout(() => {
      const end = cpuAverage();
      const idleDiff = end.idle - start.idle;
      const totalDiff = end.total - start.total;
      const usage = (100 - Math.round((100 * idleDiff) / totalDiff)).toFixed(2);
      resolve(usage);
    }, 100);
  });
}

function cpuAverage() {
  let totalIdle = 0;
  let totalTick = 0;
  const cpus = os.cpus();

  for (const cpu of cpus) {
    for (const type in cpu.times) {
      totalTick += cpu.times[type];
    }
    totalIdle += cpu.times.idle;
  }

  return { idle: totalIdle / cpus.length, total: totalTick / cpus.length };
}


async function handleInteractionError(i, error) {
  logger.error(`❌ Error al manejar la interacción ${i.customId}:`, error);
  const errorEmbed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle(`❌ Error en ${i.customId === 'update_info' ? 'Actualizar Información' : 'Ejecutar /refresh'} ❌`)
    .setDescription(
      'Ha ocurrido un error al intentar realizar la acción solicitada.\n' +
      'Por favor, revisa los registros para más detalles.'
    )
    .setTimestamp()
    .setFooter({
      text: `Yumi | Error Handler`,
      iconURL: i.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
    });

  try {
    await i.followUp({ embeds: [errorEmbed], ephemeral: true });
  } catch (sendError) {
    logger.error('❌ Error al enviar el embed de error:', sendError);
    await i.followUp({
      content: '❌ Ha ocurrido un error al realizar la acción. Por favor, contacta con el desarrollador.',
      ephemeral: true,
    });
  }
}

async function handleRefreshError(error, refreshMsg) {
  logger.error('❌ Error al ejecutar /refresh:', error);
  const errorEmbed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle('❌ Error en /refresh ❌')
    .setDescription(
      'Ha ocurrido un error al intentar refrescar los comandos.\n' +
      `\`\`\`js\n${error.message}\`\`\`\n` +
      'Por favor, revisa los registros para más detalles.'
    )
    .setTimestamp()
    .setFooter({
      text: 'Sistema de Mantenimiento | V1.4.0',
      iconURL: refreshMsg.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
    });

  try {
    await refreshMsg.edit({ embeds: [errorEmbed] });
  } catch (sendError) {
    logger.error('❌ Error al enviar el embed de error:', sendError);
    await refreshMsg.edit({
      content: '❌ Ha ocurrido un error al ejecutar /refresh. Por favor, contacta con el desarrollador.',
    });
  }
}

async function handleShowChangesError(i, error) {
  logger.error('❌ Error al mostrar los cambios recientes:', error);
  const errorEmbed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle('❌ Error al Mostrar Cambios ❌')
    .setDescription(
      'Se ha producido un error al intentar mostrar los cambios recientes.\n' +
      'Por favor, contacta con el desarrollador o revisa los registros para más detalles.'
    )
    .setTimestamp()
    .setFooter({
      text: 'Sistema de Actualizaciones | V1.4.0',
      iconURL: i.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
    });

  try {
    await i.reply({ embeds: [errorEmbed], ephemeral: true });
  } catch (sendError) {
    logger.error('❌ Error al enviar el embed de error:', sendError);
    await i.reply({
      content: '❌ Error al mostrar los cambios recientes. Por favor, contacta con el desarrollador.',
      ephemeral: true,
    });
  }
}