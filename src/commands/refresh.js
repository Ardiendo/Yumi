const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,

} = require('discord.js');
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord-api-types/v10');
const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const MSG_ERROR = '❌ Joronos —';
const MSG_WARN = '⚠️ Copimeow —';
const MSG_OK = '✅ Ariyumi —';

const ariyumiDevId = process.env.DEVELOPER_ID || process.env.Dev_Ardi;
const yumiCommandsPath = path.join(__dirname, '..', 'commands');
const copimeowMaxChanges = 30;
const copimeowMaxLogs = 15;
const ariyumiDescLimit = 4096;
const yumiFieldLimit = 1024;

let yumiRecentChanges = [];
let yumiRestartLogs = [];

function yumiLog(level, ...args) {
  const msg = args.join(' ');
  const pref = level === 'error' ? MSG_ERROR : level === 'warn' ? MSG_WARN : MSG_OK;
  try {
    const logger = require('../utils/logger');
    if (level === 'info') logger.info(`${pref} ${msg}`);
    else if (level === 'warn') logger.warn(`${pref} ${msg}`);
    else if (level === 'error') logger.error(`${pref} ${msg}`);
  } catch {
    console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](`[Refresh] ${pref}`, msg);
  }
}

const copimeowWatcher = chokidar.watch(path.join(yumiCommandsPath, '*.js'), {
  ignored: /(^|[\/\\])\../,
  persistent: true
});
copimeowWatcher
  .on('add', ariyumiPath => pushChange(ariyumiPath, 'Añadido'))
  .on('change', ariyumiPath => pushChange(ariyumiPath, 'Modificado'))
  .on('unlink', ariyumiPath => pushChange(ariyumiPath, 'Eliminado'));

function pushChange(filePath, type) {
  const ariyumiRelative = path.relative(process.cwd(), filePath);
  yumiLog('info', `${type}: ${ariyumiRelative}`);
  yumiRecentChanges.push({ type, path: ariyumiRelative, at: new Date() });
  if (yumiRecentChanges.length > copimeowMaxChanges) yumiRecentChanges = yumiRecentChanges.slice(-copimeowMaxChanges);
}

function truncate(str, max = ariyumiDescLimit) {
  if (!str || str.length <= max) return str;
  return str.slice(0, max - 3) + '...';
}

async function loadAndCollectCommands(client) {
  const yumiCommandFiles = fs.readdirSync(yumiCommandsPath).filter(copimeow => copimeow.endsWith('.js'));
  const ariyumiToRegister = [];
  const yumiErroredFiles = [];
  for (const copimeowFile of yumiCommandFiles) {
    const ariyumiFilePath = path.join(yumiCommandsPath, copimeowFile);
    try {
      delete require.cache[require.resolve(ariyumiFilePath)];
      const yumiCmd = require(ariyumiFilePath);
      if (yumiCmd.data && typeof yumiCmd.data.toJSON === 'function') {
        ariyumiToRegister.push(yumiCmd.data.toJSON());
        client.commands.set(yumiCmd.data.name, yumiCmd);
      } else {
        yumiErroredFiles.push({ file: copimeowFile, reason: 'Sin data.toJSON válido' });
      }
    } catch (ariyumiErr) {
      yumiErroredFiles.push({ file: copimeowFile, reason: ariyumiErr.message || 'Error al cargar' });
      yumiLog('error', `Error cargando ${copimeowFile}: ${ariyumiErr.message}`);
    }
  }
  return { toRegister: ariyumiToRegister, erroredFiles: yumiErroredFiles, commandNames: ariyumiToRegister.map(c => c.name) };
}

async function registerCommands(client, guildId = null) {
  const { toRegister, erroredFiles, commandNames } = await loadAndCollectCommands(client);
  if (toRegister.length === 0) {
    throw new Error(erroredFiles.length
      ? 'No hay comandos válidos para registrar. Revisa los archivos con error.'
      : 'No se encontraron comandos en la carpeta.');
  }

  const token = process.env.DISCORD_TOKEN;
  if (!token) throw new Error('DISCORD_TOKEN no está definido.');

  const rest = new REST({ version: '10' }).setToken(token);
  const clientId = client.user.id;

  if (guildId) {
    const data = await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: toRegister }
    );
    yumiLog('info', `[API] ${data.length} comandos registrados en el servidor ${guildId}.`);
    return { registeredCount: data.length, commandNames, erroredFiles, scope: 'guild', guildId };
  } else {
    const data = await rest.put(
      Routes.applicationCommands(clientId),
      { body: toRegister }
    );
    yumiLog('info', `[API] ${data.length} comandos globales registrados.`);
    return { registeredCount: data.length, commandNames, erroredFiles, scope: 'global' };
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('refresh')
    .setDescription('Recarga comandos y los actualiza en la API de Discord (solo desarrollador).')
    .addBooleanOption(opt =>
      opt
        .setName('solo_este_servidor')
        .setDescription('Registrar solo en este servidor (propagación inmediata)')
        .setRequired(false)
    ),

  async execute(interaction, client) {
    if (!ariyumiDevId) {
      return interaction.reply({
        content: `${MSG_ERROR} No está configurado DEVELOPER_ID en .env. Solo el desarrollador puede usar este comando.`,
        ephemeral: true
      });
    }
    if (interaction.user.id !== ariyumiDevId) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xED4245)
            .setTitle('Acceso denegado')
            .setDescription(`Solo el desarrollador puede usar este comando.`)
            .setFooter({ text: 'Refresh | Yumi', iconURL: client.user.displayAvatarURL() })
            .setTimestamp()
        ],
        ephemeral: true
      });
    }

    const soloGuild = interaction.options.getBoolean('solo_este_servidor') ?? false;
    const guildId = soloGuild && interaction.guildId ? interaction.guildId : null;

    await interaction.deferReply();

    const loadingEmbed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('Refrescando comandos…')
      .setDescription(
        guildId
          ? 'Recargando desde disco y registrando en **este servidor**. La propagación es inmediata.'
          : 'Recargando desde disco y registrando comandos **globales**. La propagación puede tardar hasta 1 hora.'
      )
      .setFooter({ text: 'Refresh | Yumi', iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    await interaction.editReply({ embeds: [loadingEmbed] }).catch(() => { });

    try {
      const result = await registerCommands(client, guildId);

      const successEmbed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('Comandos actualizados')
        .setDescription(
          `Se registraron **${result.registeredCount}** comandos en Discord${result.scope === 'guild' ? ' (este servidor)' : ' (global)'}.`
        )
        .setTimestamp()
        .setFooter({ text: 'Refresh | Yumi', iconURL: client.user.displayAvatarURL() });

      if (result.commandNames.length > 0) {
        const list = result.commandNames.join(', ');
        successEmbed.addFields({
          name: 'Comandos registrados',
          value: truncate(list, yumiFieldLimit),
          inline: false
        });
      }
      if (result.erroredFiles.length > 0) {
        successEmbed.addFields({
          name: 'Archivos con error',
          value: truncate(
            result.erroredFiles.map(e => `\`${e.file}\`: ${e.reason}`).join('\n'),
            yumiFieldLimit
          ),
          inline: false
        });
        successEmbed.setColor(0xFEE75C);
      }
      successEmbed.addFields({
        name: 'Nota',
        value: result.scope === 'global'
          ? 'La propagación global puede tardar hasta 1 hora. Evita usar refresh global muy seguido (rate limits).'
          : 'Los comandos ya están disponibles en este servidor.',
        inline: false
      });

      yumiRestartLogs.push({
        at: new Date(),
        user: interaction.user.tag,
        scope: result.scope,
        count: result.registeredCount,
        errors: result.erroredFiles.length
      });
      if (yumiRestartLogs.length > copimeowMaxLogs) yumiRestartLogs = yumiRestartLogs.slice(-copimeowMaxLogs);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('refresh_changes')
          .setLabel('Cambios recientes')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('📁'),
        new ButtonBuilder()
          .setCustomId('refresh_logs')
          .setLabel('Historial de refresh')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('📋')
      );

      await interaction.editReply({ embeds: [successEmbed], components: [row] }).catch(() => null);
      const targetMessage = await interaction.fetchReply().catch(() => null);
      if (!targetMessage) return;
      const collector = targetMessage.createMessageComponentCollector({
        filter: i => i.customId.startsWith('refresh_') && i.user.id === interaction.user.id,
        time: 60_000
      });

      collector.on('collect', async i => {
        await i.deferUpdate();
        if (i.customId === 'refresh_changes') {
          const text = yumiRecentChanges.length === 0
            ? 'No hay cambios recientes desde el último inicio.'
            : yumiRecentChanges.map(c => `**${c.type}** \`${c.path}\``).join('\n');
          await i.followUp({
            embeds: [
              new EmbedBuilder()
                .setColor(0x00AFF4)
                .setTitle('Cambios recientes en comandos')
                .setDescription(truncate(text, ariyumiDescLimit))
                .setFooter({ text: 'Refresh | Yumi', iconURL: i.client.user.displayAvatarURL() })
                .setTimestamp()
            ],
            ephemeral: true
          }).catch(() => { });
        } else if (i.customId === 'refresh_logs') {
          const text = yumiRestartLogs.length === 0
            ? 'No hay historial de refresh.'
            : yumiRestartLogs.map(r =>
              `**${r.at.toLocaleString('es-ES')}** — ${r.user}\n${r.count} comandos (${r.scope})${r.errors ? `, ${r.errors} error(es)` : ''}`
            ).join('\n\n');
          await i.followUp({
            embeds: [
              new EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('Historial de refresh')
                .setDescription(truncate(text, ariyumiDescLimit))
                .setFooter({ text: 'Refresh | Yumi', iconURL: i.client.user.displayAvatarURL() })
                .setTimestamp()
            ],
            ephemeral: true
          }).catch(() => { });
        }
      });

      collector.on('end', () => {
        targetMessage.edit({ components: [] }).catch(() => { });
      });
    } catch (err) {
      yumiLog('error', `Refresh error: ${err.message}`);
      const errorEmbed = new EmbedBuilder()
        .setColor(0xED4245)
        .setTitle('Error al refrescar comandos')
        .setDescription(truncate(`\`\`\`\n${err.message}\n\`\`\`\nRevisa los logs del bot.`, 3500))
        .setFooter({ text: 'Refresh | Yumi', iconURL: client.user.displayAvatarURL() })
        .setTimestamp();
      try {
        await interaction.editReply({ embeds: [errorEmbed], components: [] });
      } catch {
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true }).catch(() => { });
      }
    }
  }
};
