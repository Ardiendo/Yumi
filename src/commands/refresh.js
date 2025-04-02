const { SlashCommandBuilder, EmbedBuilder, InteractionType, ActionRowBuilder, ButtonBuilder, ButtonStyle, userMention } = require('discord.js');
const chokidar = require('chokidar');
const { red, green, blue, yellow } = require('colors');
require('dotenv').config();
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord-api-types/v9');

const developerID = process.env.Dev_Ardi;
const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID;

let recentChanges = [];
let restartLogs = [];

const watcher = chokidar.watch('./commands/*.js', {
  ignored: /(^|[\\/\\\\])\../,
  persistent: true
});

watcher
  .on('add', path => {
    logger.info(green(`Archivo añadido: ${path}`));
    recentChanges.push({ type: 'Añadido', path });
  })
  .on('change', path => {
    logger.info(blue(`Archivo modificado: ${path}`));
    recentChanges.push({ type: 'Modificado', path });
  })
  .on('unlink', path => {
    logger.info(red(`Archivo eliminado: ${path}`));
    recentChanges.push({ type: 'Eliminado', path });
  });

module.exports = {
  data: new SlashCommandBuilder()
    .setName('refresh')
    .setDescription('🔄 Refresca y aplica las últimas actualizaciones e intenta mejorar la conexión. 🚀'),

  async execute(interaction, client) {
    if (interaction.type !== InteractionType.ApplicationCommand) return;

    if (interaction.user.id !== developerID) {
      const errorEmbed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('¡Upps! ❌')
        .setDescription(
          `Solo ${userMention(developerID)} puede usar este comando. 🚫\n` +
          `Parece que te equivocaste de camino, ${userMention(interaction.user.id)}. 📍\n\n` +
          `Puedes probar con **/help** para visitar mis comandos. 🗂️\n\n` +
          `🛠️ Desarrollado por: ${userMention(developerID)} y ${client.user} 🤖`
        )
        .setTimestamp()
        .setFooter({
          text: 'Refresh System | V1.4.0 🔰',
          iconURL: client.user.displayAvatarURL({ format: 'png' }),
        });

      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔄 Refrescando los comandos... 🔄')
      .setDescription(
        '🚀 Intentando refrescar los comandos y mejorar el ping de Yumi... 🚀\n\n' +
        'Por favor, espera un momento. 😊'
      )
      .setTimestamp()
      .setFooter({
        text: 'Refresh System | V1.4.0 🔰',
        iconURL: client.user.displayAvatarURL({ format: 'png' }),
      });

    await interaction.reply({ embeds: [embed] });

    const message = await interaction.fetchReply();

    setTimeout(async () => {
      try {
        await refreshCommands(client, interaction);
        logger.info(green('✅ Comandos recargados exitosamente.'));

        const successEmbed = new EmbedBuilder()
          .setColor(0x00FF00)
          .setTitle('¡Comandos Refrescados! ✅')
          .setDescription(
            'Los comandos han sido recargados exitosamente ✅\n' +
            `Comandos actualizados por ${userMention(developerID)} ⚙️`
          )
          .setTimestamp()
          .setFooter({
            text: 'Refresh System | V1.4.0 🔰',
            iconURL: client.user.displayAvatarURL({ format: 'png' }),
          });

        const row = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('show-changes')
              .setLabel('Logs recientes 📤')
              .setStyle(ButtonStyle.Primary)
              .setEmoji('🆕'),
            new ButtonBuilder()
              .setCustomId('show-restarts')
              .setLabel('Restart recientes ✨')
              .setStyle(ButtonStyle.Secondary)
              .setEmoji('🔄')
          );

        await message.edit({ embeds: [successEmbed], components: [row] });

        restartLogs.push({
          timestamp: new Date(),
          user: interaction.user.tag,
          description: 'Los comandos han sido actualizados.'
        });

        const filter = i => ['show-changes', 'show-restarts'].includes(i.customId) && i.user.id === interaction.user.id;
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

        collector.on('collect', async i => {
          try {
            if (i.customId === 'show-changes') {
              const changesEmbed = new EmbedBuilder()
                .setColor(0x00FFFF)
                .setTitle('Logs recientes 📤')
                .setDescription('Aquí tienes una lista de los Logs recientes 📤:')
                .addFields(
                  recentChanges.map(change => ({
                    name: `🆕 ${change.type}`,
                    value: `\`${change.path}\``
                  }))
                )
                .setTimestamp()
                .setFooter({
                  text: 'Sistema de Actualizaciones | V1.4.0',
                  iconURL: client.user.displayAvatarURL({ format: 'png' }),
                });

              await i.reply({ embeds: [changesEmbed], ephemeral: true });
            } else if (i.customId === 'show-restarts') {
              const restartsEmbed = new EmbedBuilder()
                .setColor(0x0000FF)
                .setTitle('Restart recientes ✨')
                .setDescription('Aquí tienes una lista de los Restart recientes ✨:')
                .addFields(
                  restartLogs.map(restart => ({
                    name: `🔄 ${restart.timestamp.toLocaleString()}`,
                    value: `**Dev:** ${restart.user}\n**Descripción:** ${restart.description}`
                  }))
                )
                .setTimestamp()
                .setFooter({
                  text: 'Updates system ! | V1.4.0 🔰',
                  iconURL: client.user.displayAvatarURL({ format: 'png' }),
                });

              await i.reply({ embeds: [restartsEmbed], ephemeral: true });
            }
          } catch (error) {
            await handleInteractionError(i, error, client);
          }
        });

        collector.on('end', collected => {
          logger.info(`✅ Recolectadas ${collected.size} interacciones.`);
          const logChannel = client.channels.cache.get(LOG_CHANNEL_ID);
          if (logChannel) {
            logChannel.send(`✅ Recolectadas ${collected.size} interacciones.`)
              .catch(error => logger.error('❌ Error al enviar el mensaje al canal de logs:', error));
          }
        });

      } catch (error) {
        await handleRefreshError(error, message, client);
      }
    }, 2000);
  }
};

async function refreshCommands(client, interaction) {
  const commands = [];
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    delete require.cache[require.resolve(filePath)];
    const command = require(filePath);
    if (command.data && command.data.name) {
      commands.push(command.data.toJSON());
      client.commands.set(command.data.name, command);
      logger.info(green(`✅ Comando '${command.data.name}' recargado desde archivo.`));
    } else {
      logger.warn(yellow(`⚠️ El archivo '${file}' no tiene una propiedad 'data' válida o 'data.name'.`));
    }
  }

  const rest = new REST({ version: '9' }).setToken(process.env.DISCORD_TOKEN);

  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands },
    );
    logger.info(green('✅ Comandos de la aplicación actualizados en Discord.'));
  } catch (error) {
    logger.error(red('❌ Error al actualizar comandos en Discord:'), error);
    throw error;
  }
}

async function handleInteractionError(i, error, client) {
  logger.error(`❌ Error al manejar la interacción ${i.customId}:`, error);
  const errorEmbed = new EmbedBuilder()
    .setColor(0xFF0000)
    .setTitle(`❌ Error en ${i.customId === 'show-changes' ? 'Mostrar Logs' : 'Mostrar Restarts'} ❌`)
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
    await sendErrorLog(client, sendError);
    await i.followUp({
      content: '❌ Ha ocurrido un error al realizar la acción. Por favor, contacta con el desarrollador.',
      ephemeral: true,
    });
  }
}

async function handleRefreshError(error, message, client) {
  logger.error('❌ Error al refrescar los comandos:', error);
  const errorEmbed = new EmbedBuilder()
    .setColor(0xFF0000)
    .setTitle('❌ ¡Mecachis! un error ❌')
    .setDescription(
      '🚨 Ha ocurrido un error al intentar refrescar los comandos. 🚨\n\n' +
      `\`\`\`js\n${error.message}\`\`\`\n` +
      `Por favor, revisa los registros para más detalles ${userMention(developerID)}. 🔍`
    )
    .setImage('https://media.tenor.com/n6ws4_oE99AAAAAC/marin-kitagawa-marin-kitagawa-cry.gif')
    .setTimestamp()
    .setFooter({
      text: 'Refresh System | V1.4.0 🔰',
      iconURL: client.user.displayAvatarURL({ format: 'png' }),
    });

  try {
    await message.edit({ embeds: [errorEmbed], components: [] });
  } catch (sendError) {
    logger.error('❌ Error al enviar el embed de error:', sendError);
    await sendErrorLog(client, sendError);
  }
}

async function sendErrorLog(client, error) {
  const logChannel = client.channels.cache.get(LOG_CHANNEL_ID);
  if (!logChannel) return;

  const logEmbed = new EmbedBuilder()
    .setColor(0xFF0000)
    .setTitle('❌ Error Crítico Detectado ❌')
    .setDescription(`\`\`\`js\n${error.stack}\`\`\``)
    .setTimestamp()
    .setFooter({
      text: 'Sistema de Logs | V1.4.0',
      iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
    });

  try {
    await logChannel.send({ embeds: [logEmbed] });
  } catch (sendError) {
    logger.error('❌ Error al enviar el log al canal:', sendError);
  }
}