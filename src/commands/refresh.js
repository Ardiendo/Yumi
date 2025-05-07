const { SlashCommandBuilder, EmbedBuilder, InteractionType, ActionRowBuilder, ButtonBuilder, ButtonStyle, userMention } = require('discord.js');
const chokidar = require('chokidar');
const { red, green, blue, magenta, yellow } = require('colors');
const fs = require('fs');
const path = require('path');
const { REST } = require('@discordjs/rest'); 
const { Routes } = require('discord-api-types/v10'); 
require('dotenv').config();

const logger = require('../utils/logger');


const developerID = process.env.Dev_Ardi;
const commandsPath = path.join(__dirname, '..', 'commands');


let recentChanges = [];
let restartLogs = [];


const watcher = chokidar.watch(path.join(commandsPath, '*.js'), {
  ignored: /(^|[\/\\])\../,
  persistent: true,
});

watcher
  .on('add', filePath => handleFileChange(filePath, 'Añadido', green))
  .on('change', filePath => handleFileChange(filePath, 'Modificado', blue))
  .on('unlink', filePath => handleFileChange(filePath, 'Eliminado', red));


function handleFileChange(filePath, changeType, logColor) {
  const relativePath = path.relative(process.cwd(), filePath);
  logger.info(logColor(`${changeType}: ${relativePath}`));
  recentChanges.push({ type: changeType, path: relativePath });
}


async function registerCommandsWithDiscordAPI(client) {
  logger.info(magenta('🔄 Intentando registrar/actualizar comandos con la API de Discord...'));

  const commandsToRegister = [];
  const erroredFilesLoad = [];

  try {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
      const filePath = path.join(commandsPath, file);
      try {
        delete require.cache[require.resolve(filePath)];
        const command = require(filePath);

        if (command.data && typeof command.data.toJSON === 'function') {
          commandsToRegister.push(command.data.toJSON());
          client.commands.set(command.data.name, command);
        } else {
          logger.warn(yellow(`⚠️ El archivo '${file}' no tiene 'data' válida con 'toJSON' al preparar para API.`));
          erroredFilesLoad.push(file);
        }
      } catch (loadError) {
        logger.error(red(`❌ Error cargando el archivo '${file}' para registro API:`), loadError);
        erroredFilesLoad.push(file);
      }
    }
  } catch (readDirError) {
    logger.error(red('❌ Error leyendo el directorio de comandos para registro API:'), readDirError);
    throw new Error("No se pudo leer el directorio de comandos para el registro.");
  }

  if (commandsToRegister.length === 0 && erroredFilesLoad.length > 0) {
    throw new Error("No se encontraron comandos válidos para registrar y hubo errores al leer archivos.");
  }

  if (commandsToRegister.length === 0) {
    logger.warn(yellow("No se encontraron comandos válidos para registrar con la API."));
    return { registeredCount: 0, erroredFilesLoad };
  }

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  try {
    logger.info(`[API] Registrando ${commandsToRegister.length} comandos globales...`);
    const data = await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commandsToRegister },
    );
    logger.info(green(`[API] ✅ ${data.length} comandos globales registrados/actualizados exitosamente en Discord.`));
    return { registeredCount: data.length, erroredFilesLoad };
  } catch (apiError) {
    logger.error(red('❌ Error al actualizar comandos con la API de Discord:'), apiError);
    throw apiError;
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('refresh')
    .setDescription('🔄 Refresca comandos y los actualiza en la API de Discord (USO LIMITADO).'),

  async execute(interaction, client) {
    
    if (interaction.user.id !== developerID) {
      return sendAccessDeniedMessage(interaction, client);
    }

    
    const embed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔄 Refrescando y Registrando Comandos...')
      .setDescription('Por favor, espera mientras se recargan y actualizan los comandos en Discord. 😊\n**Nota:** Este proceso puede estar limitado por Discord.')
      .setTimestamp()
      .setFooter({ text: 'Refresh System | V1.4.0 🔰', iconURL: client.user.displayAvatarURL({ format: 'png' }) });

    await interaction.reply({ embeds: [embed] });
    const message = await interaction.fetchReply();

    
    setTimeout(async () => {
      try {
        const result = await registerCommandsWithDiscordAPI(client);

        
        const successEmbed = createSuccessEmbed(result);
        const row = createActionRow();

        
        await message.edit({ embeds: [successEmbed], components: [row] });

        
        logRefreshAttempt(interaction, result);

       
        await handleButtonInteractions(interaction, message);
      } catch (error) {
        await handleError(interaction, message, error);
      }
    }, 1500);
  },
};


async function sendAccessDeniedMessage(interaction, client) {
  const errorEmbed = new EmbedBuilder()
    .setColor(0xFF0000)
    .setTitle('¡Acceso Denegado! ❌')
    .setDescription(`Solo el desarrollador (${userMention(developerID)}) puede usar este comando.`)
    .setTimestamp()
    .setFooter({ text: 'Refresh System | V1.4.0 🔰', iconURL: client.user.displayAvatarURL({ format: 'png' }) });

  await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
}


function createSuccessEmbed(result) {
  return new EmbedBuilder()
    .setColor(0x00FF00)
    .setTitle('¡Actualización de Comandos Intentada! ✅')
    .setDescription(
      `Se intentó actualizar ${result.registeredCount} comandos globales en Discord.\n` +
      (result.erroredFilesLoad.length > 0 ? `❌ ${result.erroredFilesLoad.length} archivos tuvieron errores de carga.\n` : '') +
      `Actualizado por ${userMention(developerID)} ⚙️\n\n` +
      `**Nota:** La propagación global puede tardar hasta 1 hora. El uso excesivo puede causar rate limits.`
    )
    .setTimestamp()
    .setFooter({ text: 'Refresh System | V1.4.0 🔰', iconURL: client.user.displayAvatarURL({ format: 'png' }) });
}


function createActionRow() {
  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId('refresh_show-changes')
        .setLabel('Cambios Recientes')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🆕'),
      new ButtonBuilder()
        .setCustomId('refresh_show-restarts')
        .setLabel('Logs de Refresh')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🔄')
    );
}


function logRefreshAttempt(interaction, result) {
  restartLogs.push({
    timestamp: new Date(),
    user: interaction.user.tag,
    description: `Intento de registro API global (${result.registeredCount} comandos, ${result.erroredFilesLoad.length} errores carga).`
  });

  if (restartLogs.length > 20) restartLogs.shift();
  if (recentChanges.length > 50) recentChanges = recentChanges.slice(-50);
}


async function handleButtonInteractions(interaction, message) {
  const filter = i => i.customId.startsWith('refresh_') && i.user.id === interaction.user.id;
  const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

  collector.on('collect', async i => {
    await i.deferUpdate();

    if (i.customId === 'refresh_show-changes') {
      await showRecentChanges(i);
    } else if (i.customId === 'refresh_show-restarts') {
      await showRestartLogs(i);
    }
  });

  collector.on('end', collected => {
    logger.info(`Collector de refresh finalizado. Recolectadas ${collected.size} interacciones.`);
    message.edit({ components: [] }).catch(err => logger.error("Error al quitar botones del mensaje refresh:", err));
  });
}


async function showRecentChanges(i) {
  if (recentChanges.length === 0) {
    return i.followUp({ content: 'No hay cambios recientes registrados desde el último inicio.', ephemeral: true });
  }

  const changesEmbed = new EmbedBuilder()
    .setColor(0x00FFFF)
    .setTitle('Cambios Recientes en Archivos de Comandos 🆕')
    .setDescription(recentChanges.map(c => `**${c.type}:** \`${c.path}\``).join('\n').substring(0, 4000))
    .setTimestamp()
    .setFooter({ text: 'Sistema de Actualizaciones | V1.4.0', iconURL: i.client.user.displayAvatarURL({ format: 'png' }) });

  await i.followUp({ embeds: [changesEmbed], ephemeral: true });
}


async function showRestartLogs(i) {
  if (restartLogs.length === 0) {
    return i.followUp({ content: 'No hay logs de refresh registrados.', ephemeral: true });
  }

  const restartsEmbed = new EmbedBuilder()
    .setColor(0x0000FF)
    .setTitle('Logs de Refresh Recientes 🔄')
    .setDescription(restartLogs.map(r => `**[${r.timestamp.toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}]** Por ${r.user}:\n*${r.description}*`).join('\n\n').substring(0, 4000))
    .setTimestamp()
    .setFooter({ text: 'Updates system ! | V1.4.0 🔰', iconURL: i.client.user.displayAvatarURL({ format: 'png' }) });

  await i.followUp({ embeds: [restartsEmbed], ephemeral: true });
}


async function handleError(interaction, message, error) {
  logger.error('❌ Error durante el proceso de refresh y registro API:', error);

  const errorEmbed = new EmbedBuilder()
    .setColor(0xFF0000)
    .setTitle('❌ ¡Error Durante el Refresh y Registro API! ❌')
    .setDescription(
      '🚨 Ocurrió un error al intentar recargar y registrar los comandos en Discord. 🚨\n\n' +
      `\`\`\`js\n${error.message}\`\`\`\n` +
      `Revisa los logs, ${userMention(developerID)}. 🔍`
    )
    .setTimestamp()
    .setFooter({ text: 'Refresh System | V1.4.0 🔰', iconURL: interaction.client.user.displayAvatarURL({ format: 'png' }) });

  if (message) {
    await message.edit({ embeds: [errorEmbed], components: [] }).catch(editError => {
      logger.error("Error al editar el mensaje de refresh con el error final:", editError);
    });
  } else {
    await interaction.followUp({ embeds: [errorEmbed], ephemeral: true }).catch(followUpError => {
      logger.error("Error al hacer followUp con el error final de refresh:", followUpError);
    });
  }
}
