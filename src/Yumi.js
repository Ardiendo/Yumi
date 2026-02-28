const { Client, REST, Routes, ActivityType, Partials, EmbedBuilder, Colors, GatewayIntentBits, PermissionFlagsBits, bold, Collection, DiscordAPIError } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { red, green, yellow, cyan, magenta, rainbow } = require('colors');
const { createLogger, format, transports } = require('winston');
const { sequelize, connectToMySQL } = require('./utils/database');
require('./models/GuildConfig');
require('./models/afk');
require('./models/avatar');
require('./models/userLevel');
require('./models/economyUser');
require('dotenv').config();

const ariyumiVersion = '1.4.1';
const MSG_ERROR = '❌ Joronos —';
const MSG_WARN = '⚠️ Copimeow —';
const MSG_OK = '✅ yumiHappy —';

const yumiLogger = createLogger({
    level: 'info',
    format: format.combine(
        format.timestamp(),
        format.printf(({ timestamp, level, message }) => {
            const ts = timestamp;
            const lev = (level || 'info').toUpperCase();
            switch (level) {
                case 'info':
                    return green(`${ts} [${lev}]: ${message}`);
                case 'warn':
                    return yellow(`${ts} [${lev}]: ${message}`);
                case 'error':
                    return red(`${ts} [${lev}]: ${message}`);
                default:
                    return rainbow(`${ts} [${lev}]: ${message}`);
            }
        })
    ),
    transports: [
        new transports.Console({ format: format.simple() }),
        new transports.File({ filename: 'logs/combined.log' })
    ],
});

let yumiDev = process.env.DEVELOPER_NAME || process.env.DEVELOPER_ID || '_.aari._';

async function startBot() {
    let copimeowRetries = 5;
    while (copimeowRetries > 0) {
        try {
            await connectToMySQL();
            await sequelize.sync({ alter: true });
            yumiLogger.info(`${MSG_OK} Conectado a la base de datos MySQL.`);
            break;
        } catch (err) {
            yumiLogger.error(`${MSG_ERROR} Error al conectar con MySQL: ${err.message}`);
            copimeowRetries--;
            if (copimeowRetries > 0) {
                yumiLogger.warn(`${MSG_WARN} Reintentando conexión a MySQL... Intentos restantes: ${copimeowRetries}`);
                await new Promise(ariyumiResolve => setTimeout(ariyumiResolve, 5000));
            } else {
                yumiLogger.error(`${MSG_ERROR} No se pudo conectar a MySQL. Verifica la configuración: ${err.message}`);
            }
        }
    }
    client.login(process.env.DISCORD_TOKEN);
}
startBot();


const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildBans,
        GatewayIntentBits.GuildEmojisAndStickers,
        GatewayIntentBits.GuildIntegrations,
        GatewayIntentBits.GuildWebhooks,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMessageTyping,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.DirectMessageReactions,
        GatewayIntentBits.DirectMessageTyping,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildScheduledEvents,
        GatewayIntentBits.AutoModerationConfiguration,
        GatewayIntentBits.AutoModerationExecution
    ],
    partials: [Partials.Channel],
});


let yumiConfig = {};
try {
    yumiConfig = require('./config.json');
} catch (e) {
    yumiLogger.warn(`${MSG_WARN} config.json no encontrado o inválido; usando valores por defecto.`);
}
client.config = yumiConfig;

const { createTicketChannel, sendTicketWelcome } = require('./utils/ticketManager');
const logEvents = require('./events/logEvents');
logEvents(client);

client.commands = new Collection();
const yumiCommandsPath = path.join(__dirname, 'commands');

let yumiCommandFiles = [];
try {
    yumiCommandFiles = fs.readdirSync(yumiCommandsPath).filter(copimeowFile => copimeowFile.endsWith('.js'));
} catch (ariyumiReadError) {
    yumiLogger.error(`${MSG_ERROR} Error al leer el directorio de comandos: ${ariyumiReadError.message}`);
    process.exit(1);
}

const yumiCommandsList = [];

for (const copimeowFile of yumiCommandFiles) {
    const ariyumiFilePath = path.join(yumiCommandsPath, copimeowFile);
    try {
        const yumiCommand = require(ariyumiFilePath);
        if (yumiCommand.data && typeof yumiCommand.data.toJSON === 'function') {
            yumiCommandsList.push(yumiCommand.data.toJSON());
            client.commands.set(yumiCommand.data.name, yumiCommand);
            yumiLogger.info(`${MSG_OK} Comando cargado: ${yumiCommand.data.name}`);
        } else {
            yumiLogger.warn(`${MSG_WARN} El archivo ${copimeowFile} no exporta un comando válido.`);
        }
    } catch (ariyumiRequireError) {
        yumiLogger.error(`${MSG_ERROR} Error al cargar comando ${copimeowFile}: ${ariyumiRequireError.message}`);
    }
}

const yumiLogChannelId = yumiConfig.canalLogs || '1290516437533986891';
const copimeowFallbackChannelId = yumiConfig.canalRegistro || '1294478483648544849';

async function sendLogEmbed(client, title, description, color = Colors.Blurple) {
    try {
        const ariyumiLogChannel = await client.channels.fetch(yumiLogChannelId);
        if (!ariyumiLogChannel) {
            throw new Error(`El canal con ID ${yumiLogChannelId} no se pudo encontrar.`);
        }
        const yumiEmbed = new EmbedBuilder()
            .setColor(color)
            .setTitle(title)
            .setDescription(description)
            .setTimestamp()
            .setFooter({ text: `Yumi | ${ariyumiVersion}`, iconURL: client.user.displayAvatarURL() })
            .addFields(
                { name: 'Estado', value: '✅ Enviado', inline: true },
                { name: 'Canal', value: `<#${yumiLogChannelId}>`, inline: true },
                { name: 'Fecha', value: new Date().toLocaleString(), inline: true }
            );
        await ariyumiLogChannel.send({ embeds: [yumiEmbed] });
        yumiLogger.info(`${MSG_OK} Log enviado al canal ${yumiLogChannelId}: ${title}`);
    } catch (ariyumiError) {
        yumiLogger.error(`${MSG_ERROR} Error al enviar log: ${ariyumiError.message}`);
        try {
            if (client.user) {
                const copimeowFallback = await client.channels.fetch(copimeowFallbackChannelId);
                const copimeowEmbed = new EmbedBuilder()
                    .setColor(Colors.Red)
                    .setTitle('Error en el Log')
                    .setDescription(`Error al enviar log a ${yumiLogChannelId}: ${ariyumiError.message}`)
                    .setTimestamp();
                await copimeowFallback.send({ embeds: [copimeowEmbed] });
                yumiLogger.warn(`${MSG_WARN} Log de error enviado a canal alternativo.`);
            }
        } catch (yumiRetryError) {
            yumiLogger.error(`${MSG_ERROR} Fallback de log falló: ${yumiRetryError.message}`);
        }
    }
}

async function sendStartupLogs(client) {
    try {
        await sendLogEmbed(client, '🚀 Bot Iniciado Exitosamente', 'El bot Yumi ha sido iniciado y está listo para funcionar.', Colors.Green);
        await sendLogEmbed(client, '🔗 Conectado a Discord', 'La conexión a Discord ha sido establecida correctamente.', Colors.Blue);
        await sendLogEmbed(client, '📂 Comandos Cargados', 'Todos los comandos han sido cargados correctamente.', Colors.Orange);
        await sendLogEmbed(client, '🎉 Eventos Cargados', 'Todos los eventos han sido cargados correctamente.', Colors.Purple);
        await sendLogEmbed(client, '💾 Base de Datos Cargada', 'La base de datos ha sido conectada y cargada correctamente.', Colors.Aqua);

    } catch (ariyumiError) {
        yumiLogger.error(`${MSG_ERROR} Error en sendStartupLogs: ${ariyumiError.message}`);
        try {
            if (client?.user) {
                const copimeowFallback = await client.channels.fetch(copimeowFallbackChannelId);
                const yumiErrorEmbed = new EmbedBuilder()
                    .setColor(Colors.Red)
                    .setTitle('Error al iniciar el bot')
                    .setDescription(`Error durante el inicio:\n\`\`\`${(ariyumiError.message || '').slice(0, 1500)}\`\`\``)
                    .setTimestamp();
                await copimeowFallback.send({ embeds: [yumiErrorEmbed] });
            }
        } catch (yumiRetryError) {
            yumiLogger.error(`${MSG_ERROR} No se pudo notificar al canal alternativo: ${yumiRetryError.message}`);
        }
    }
}


client.once('clientReady', async () => {
    try {
        if (process.env.DEVELOPER_ID) {
            try {
                const devUser = await client.users.fetch(process.env.DEVELOPER_ID);
                if (devUser && devUser.tag) yumiDev = devUser.tag;
            } catch (e) {
                yumiLogger.warn(`${MSG_WARN} No se pudo obtener la información del developer: ${e.message}`);
            }
        } else if (process.env.DEVELOPER_NAME) {
            yumiDev = process.env.DEVELOPER_NAME;
        }
        const MAIN_SEPARATOR = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';

        const SUB_SEPARATOR = '🔹⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ ◇ ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯🔹';


        const readyMessage = `
      
      ${MAIN_SEPARATOR}
      
            ${green('🟢')} ${bold('¡Yumi se ha conectado correctamente!')} ${green('🟢')}
      
            ${rainbow('🛰️ ')} ${bold('Estado de Sistemas:')}
               ${green('└─ Conexión:')} Establecida
               ${cyan('└─ Logs:')} Activados ${bold('(Dev:')} ${magenta(yumiDev)}${bold(')')}
      
      ${SUB_SEPARATOR}
      
            ${bold('🤖 Información de Yumi:')}
               ${bold('🏷️ Tag:')} ${cyan(client.user.tag)}
               ${rainbow('🎬')} ${bold('Actividad:')} ${green('Configurada!')}
      
      ${SUB_SEPARATOR}
      
            ${bold('👋 ¡Bienvenida de nuevo,')} ${magenta(yumiDev)}! ${bold('👋')}
          
          
            ${bold('Versión:')} ${green(ariyumiVersion)}
      
      ${MAIN_SEPARATOR}
      
      `;

        yumiLogger.info(readyMessage);

        const embed = new EmbedBuilder()
            .setTitle('🚀 Yumi | ¡En Línea!')
            .setDescription('Yumi se ha iniciado correctamente y está lista para la acción. ✅')
            .setColor(Colors.Green)
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: '🟢 Estado:', value: 'Funcionando correctamente.', inline: true },
                {
                    name: '📚 Comandos Cargados:',
                    value: yumiCommandsList.length > 0 ? yumiCommandsList.map(copimeow => `\`/${copimeow.name}\``).join(', ') : 'Ninguno disponible.',
                    inline: true
                },
                { name: 'ℹ️ Información de la Versión:', value: `Código: ${ariyumiVersion}`, inline: false },
                {
                    name: '🆕 Nuevas Características v1.5.0:',
                    value: `
\`\`\`diff
+ 🌤️ /clima - Información meteorológica en tiempo real
+ 📊 /encuesta - Sistema de encuestas interactivas
+ 🌐 /traducir - Traducción de texto a múltiples idiomas
+ 💰 /economia - Sistema de economía virtual completo
+ 😂 /meme - Generador de memes aleatorios
+ 🎵 /musica - Sistema de música para servidores
+ 📊 /nivel - Sistema de niveles y experiencia
+ 🎮 Mejoras en /minijuegos - Más juegos y mejor UI
+ 🛠️ Optimizaciones de rendimiento y estabilidad
\`\`\`
`,
                    inline: false
                }
            )
            .setFooter({
                text: 'Sistema Yumi | En Línea',
                iconURL: client.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        const ariyumiChannel = client.channels.cache.get(yumiLogChannelId);
        if (ariyumiChannel) {
            await ariyumiChannel.send({ embeds: [embed] });
        } else {
            yumiLogger.warn(`${MSG_WARN} Canal de logs no encontrado: ${yumiLogChannelId}`);
        }



        updateActivity();
        displayActivities();
        setInterval(updateActivity, ariyumiActivityIntervalMs);

        await sendStartupLogs(client);

    } catch (ariyumiError) {
        yumiLogger.error(`${MSG_ERROR} Error en evento ready: ${ariyumiError.message}`);
        if (ariyumiError.stack) yumiLogger.error(ariyumiError.stack);
        const copimeowErrorChannel = client.channels.cache.get(yumiLogChannelId);
        if (copimeowErrorChannel) {
            const yumiErrorEmbed = new EmbedBuilder()
                .setTitle('⚠️ Error en el Evento "Ready"')
                .setDescription('Ha ocurrido un error al iniciar el bot.')
                .setColor(Colors.Red)
                .addFields(
                    { name: 'Mensaje de Error', value: ariyumiError.message },
                    { name: 'Stack Trace', value: ariyumiError.stack ? ariyumiError.stack : 'No disponible' }
                )
                .setTimestamp();
            await copimeowErrorChannel.send({ embeds: [yumiErrorEmbed] });
        }
        const ariyumiDevId = process.env.DEVELOPER_ID;
        if (ariyumiDevId && client.users.cache.has(ariyumiDevId)) {
            const yumiDevUser = await client.users.fetch(ariyumiDevId);
            await yumiDevUser.send(`${MSG_ERROR} Error al iniciar el bot:\n${ariyumiError.message}\n${ariyumiError.stack || ''}`);
        }
    }
});


async function registerCommands(yumiCommandsListArg) {
    try {
        const ariyumiRest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
        yumiLogger.info(`${MSG_OK} Iniciando actualización de comandos (/)`);
        const copimeowCurrent = await ariyumiRest.get(Routes.applicationCommands(process.env.CLIENT_ID));
        yumiLogger.info(`${MSG_OK} Comandos actuales en Discord: ${copimeowCurrent.map(c => c.name).join(', ') || 'Ninguno'}`);
        const yumiToRegister = yumiCommandsListArg.filter(ariyumiCmd =>
            !copimeowCurrent.some(copimeowCmd => copimeowCmd.name === ariyumiCmd.name)
        );
        const yumiToDelete = copimeowCurrent.filter(copimeowCmd =>
            !yumiCommandsListArg.some(ariyumiCmd => ariyumiCmd.name === copimeowCmd.name)
        );
        for (const copimeowCmd of yumiToDelete) {
            await ariyumiRest.delete(Routes.applicationCommand(process.env.CLIENT_ID, copimeowCmd.id));
            yumiLogger.warn(`${MSG_WARN} Comando '${copimeowCmd.name}' eliminado.`);
            await sendLogEmbed(client, 'Comando Eliminado', `El comando '${copimeowCmd.name}' ha sido eliminado.`, Colors.Red);
        }
        if (yumiToRegister.length > 0) {
            yumiLogger.info(`${MSG_OK} Registrando ${yumiToRegister.length} comandos globalmente...`);
            await ariyumiRest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: yumiToRegister });
            yumiLogger.info(`${MSG_OK} ${yumiToRegister.length} comandos actualizados globalmente con éxito.`);
            const ariyumiNewNames = yumiToRegister.map(c => c.name).join(', ');
            await sendLogEmbed(client, 'Comandos Nuevos Registrados', `Comandos registrados: ${ariyumiNewNames}`, Colors.Green);
        } else {
            yumiLogger.info(`${MSG_OK} No hay nuevos comandos para registrar.`);
        }
        if (yumiToDelete.length === 0 && yumiToRegister.length === 0) {
            yumiLogger.info(`${MSG_OK} Los comandos (/) ya están actualizados.`);
        }
    } catch (ariyumiError) {
        yumiLogger.error(`${MSG_ERROR} Error al actualizar comandos: ${ariyumiError.message}`);
        if (ariyumiError instanceof DiscordAPIError) {
            yumiLogger.error(`${MSG_ERROR} API Discord — Código ${ariyumiError.code}, Método: ${ariyumiError.method}, Ruta: ${ariyumiError.path}`);
        }
        try {
            const yumiErrText = [ariyumiError.message, ariyumiError.stack].filter(Boolean).join('\n').slice(0, 1500);
            await sendLogEmbed(client, 'Error al registrar/eliminar comandos', `\`\`\`${yumiErrText}\`\`\``, Colors.Red);
        } catch (copimeowLogError) {
            yumiLogger.error(`${MSG_ERROR} Error al enviar log de registro: ${copimeowLogError.message}`);
        }
    }
}

const yumiActivities = [
    {
        name: '👾 • Yumi v1.4.1',
        type: ActivityType.Playing,
        details: 'Disfrutando de la última versión de Yumi con nuevas características.',
        state: () => `Desarrollado por ${yumiDev}`
    },
    {
        name: '🔍 • `_.aari._`',
        type: ActivityType.Watching,
        details: () => `Espiando a mi creadora ${yumiDev}.`,
        state: 'Aquí vigilando...'
    },
    {
        name: '📘 • /help',
        type: ActivityType.Listening,
        details: 'Revisa la lista de comandos.',
        state: () => `${client.guilds.cache.size} servidores`,
    },
    {
        name: '🚀 • Actualizando...',
        type: ActivityType.Playing,
        details: 'Trabajando en los comandos',
        state: '¡Mantente atento!'
    },
    {
        name: '🎮 • ¡Jugando contigo!',
        type: ActivityType.Playing,
        details: () => `${yumiDev} y ${client.user?.username || 'Yumi'} desean estar en tu servidor. Únete: https://discord.gg/vZyQ3u5re2`,
        state: 'Servidor de soporte abierto',
    }
];

const SEPARATOR_LINE = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';


function displayActivities() {
    if (!yumiActivities?.length) return;
    console.log(`\n${SEPARATOR_LINE}`);

    const evaluate = v => typeof v === 'function' ? v() : v;
    yumiActivities.forEach((act, idx) => {
        const details = evaluate(act.details) || '';
        const state = evaluate(act.state) || '';
        console.log(`[${idx}] ${act.name} (${ActivityType[act.type]})`);
        if (details) console.log(`    ➤ details: ${details}`);
        if (state) console.log(`    ➤ state: ${state}`);
        if (act.url) console.log(`    ➤ url: ${act.url}`);
    });

    console.log(`${SEPARATOR_LINE}\n`);
}


let yumiActivityIndex = 0;
const ariyumiActivityIntervalMs = 45_000;

const updateActivity = () => {
    if (!client?.user) return;
    if (!yumiActivities?.length) return;

    try {
        yumiActivityIndex = yumiActivityIndex % yumiActivities.length;
        const raw = yumiActivities[yumiActivityIndex];
        if (!raw?.name || typeof raw.type === 'undefined') {
            throw new Error(`Actividad inválida en el índice ${yumiActivityIndex}`);
        }


        const evaluate = (value) => typeof value === 'function' ? value() : value;

        const activityPayload = {
            name: raw.name,
            type: raw.type,
        };
        const details = evaluate(raw.details);
        const state = evaluate(raw.state);
        if (details) activityPayload.details = details;
        if (state) activityPayload.state = state;
        if (raw.url) activityPayload.url = raw.url;

        client.user.setPresence({ activities: [activityPayload], status: 'online' });

        yumiActivityIndex = (yumiActivityIndex + 1) % yumiActivities.length;
    } catch (ariyumiError) {
        yumiLogger.error(`${MSG_ERROR} Error al actualizar actividad: ${ariyumiError.message}`);
        yumiActivityIndex = (yumiActivityIndex + 1) % yumiActivities.length;
    }
};

async function handleTicketComponents(interaction) {
    const customId = interaction.customId;
    const config = client.config || {};
    const cfg = {
        rolSoporte: config.rolSoporte || null,
        categoriaTickets: config.categoriaTickets || null,
        mensajeBienvenida: config.mensajeBienvenida || null,
    };

    if (customId === 'create-ticket') {
        try {
            const channel = await createTicketChannel(interaction.guild, interaction.user, cfg);
            await sendTicketWelcome(channel, interaction.user, cfg.mensajeBienvenida);
            await interaction.reply({ content: `✅ Tu ticket ha sido creado: ${channel}`, flags: 64 });
        } catch (err) {
            yumiLogger.error(`${MSG_ERROR} Error al crear ticket: ${err.message}`);
            await interaction.reply({ content: '❌ No se pudo crear el ticket. Intenta más tarde.', flags: 64 }).catch(() => { });
        }
        return true;
    }

    if (customId === 'close-ticket') {
        if (!interaction.channel.name.startsWith('ticket-')) {
            await interaction.reply({ content: '❌ Este botón solo funciona en un canal de ticket.', flags: 64 }).catch(() => { });
            return true;
        }
        const closeEmbed = new EmbedBuilder()
            .setColor(0xED4245)
            .setTitle('🔒 Ticket Cerrado')
            .setDescription(`Cerrado por ${interaction.user}`)
            .setTimestamp();
        await interaction.channel.send({ embeds: [closeEmbed] });
        await interaction.reply({ content: 'Cerrando en 5 segundos...', flags: 64 }).catch(() => { });
        setTimeout(() => interaction.channel.delete().catch(() => { }), 5000);
        return true;
    }

    if (customId === 'add-user' && interaction.isStringSelectMenu()) {
        if (!interaction.channel.name.startsWith('ticket-')) {
            await interaction.reply({ content: '❌ Solo en un canal de ticket.', flags: 64 }).catch(() => { });
            return true;
        }
        const targetId = interaction.values[0];
        await interaction.channel.permissionOverwrites.edit(targetId, {
            ViewChannel: true,
            SendMessages: true,
            ReadMessageHistory: true,
        });
        const member = interaction.guild.members.cache.get(targetId);
        await interaction.reply({ content: `✅ ${member ? member.user.tag : targetId} añadido al ticket.`, flags: 64 }).catch(() => { });
        return true;
    }

    if (customId === 'remove-user' && interaction.isStringSelectMenu()) {
        if (!interaction.channel.name.startsWith('ticket-')) {
            await interaction.reply({ content: '❌ Solo en un canal de ticket.', flags: 64 }).catch(() => { });
            return true;
        }
        const targetId = interaction.values[0];
        await interaction.channel.permissionOverwrites.delete(targetId);
        const member = interaction.guild.members.cache.get(targetId);
        await interaction.reply({ content: `✅ ${member ? member.user.tag : targetId} eliminado del ticket.`, flags: 64 }).catch(() => { });
        return true;
    }

    return false;
}

client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton() || interaction.isStringSelectMenu()) {
        const handled = await handleTicketComponents(interaction);
        if (handled) return;
    }
    if (!interaction.isCommand()) return;

    const command = client.commands.get(interaction.commandName);

    if (!command) {
        yumiLogger.error(`${MSG_ERROR} Comando no encontrado: ${interaction.commandName}`);
        const yumiErrorEmbed = new EmbedBuilder()
            .setColor(0xFF0000)
            .setTitle('❌ Comando no encontrado ❌')
            .setDescription(`El comando \`${interaction.commandName}\` no existe.`)
            .setTimestamp();
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ embeds: [yumiErrorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [yumiErrorEmbed], ephemeral: true });
            }
        } catch (copimeowReplyError) {
            yumiLogger.error(`${MSG_ERROR} Error al enviar embed de comando no encontrado: ${copimeowReplyError.message}`);
        }
        return;
    }
    try {
        await command.execute(interaction, client);
    } catch (ariyumiCommandError) {
        yumiLogger.error(`${MSG_ERROR} Error ejecutando /${interaction.commandName}: ${ariyumiCommandError.message}`);
        handleError(interaction, ariyumiCommandError, { name: command.data.name, description: command.data.description });
    }
});

async function handleError(interaction, ariyumiError, commandData = {}) {
    const yumiErrorEmbed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('❌ ¡Error! ❌')
        .setTimestamp()
        .setFooter({
            text: 'Yumi Error Handler | V1.4.1 🔰',
            iconURL: client.user.displayAvatarURL({ format: 'png' }),
        });
    if (ariyumiError.message) {
        yumiErrorEmbed.setDescription('🚨 Ha ocurrido un error. 🚨\n\n' + `\`\`\`js\n${ariyumiError.message}\`\`\`\n`);
    } else {
        yumiErrorEmbed.setDescription('🚨 Ha ocurrido un error inesperado. 🚨');
    }
    if (interaction.commandName) {
        yumiErrorEmbed.addFields({ name: 'Comando', value: interaction.commandName, inline: true });
    }
    if (interaction.commandName === 'refresh') {
        yumiErrorEmbed.setDescription(
            yumiErrorEmbed.data.description + `\nPor favor, revisa los registros para más detalles ${yumiDev}. 🔍`
        );
        yumiErrorEmbed.setImage('https://media.tenor.com/n6ws4_oE99AAAAAC/marin-kitagawa-marin-kitagawa-cry.gif');
    }
    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ embeds: [yumiErrorEmbed], ephemeral: true });
        } else {
            await interaction.reply({ embeds: [yumiErrorEmbed], ephemeral: true });
        }
    } catch (copimeowReplyError) {
        yumiLogger.error(`${MSG_ERROR} No se pudo enviar embed de error al usuario: ${copimeowReplyError.message}`);
    }
}
