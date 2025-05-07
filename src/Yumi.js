const { Client, REST, Routes, ActivityType, Partials, InteractionType, EmbedBuilder, Colors, GatewayIntentBits, bold, Collection, SlashCommandBuilder, DiscordAPIError } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { red, green, yellow, cyan, magenta, blue, white, grey, inverse, rainbow, zebra, america, trap } = require('colors');
const { createLogger, format, transports } = require('winston');
const mongoose = require('mongoose');
const { version } = require('os');
require('dotenv').config();
const V = '1.4.0';
const nivel = 'Yumi | ';
const { timestamp} = false


const logger = createLogger({
    level: 'info',
    format: format.combine(
        format.timestamp(),
        format.printf(({ timestamp, level, message }) => {
            switch (level) {
                case 'info':
                    return green(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
                case 'warn':
                    return yellow(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
                case 'error':
                    return red(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
                default:
                    return rainbow(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
            }
        })
    ),
    transports: [
        new transports.Console({ format: format.simple() }),
        new transports.File({ filename: 'logs/combined.log' })
    ],
});

const  Developer = process.env.DEVELOPER_ID || '_.aari._';

async function connectToMongoDB(retries = 5) {
    try {
        await mongoose.connect(process.env.MONGODB_URI, { 
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        logger.info('✅ Conectado a la base de datos MongoDB Atlas.');
    } catch (err) {
        logger.error(`❌ ${nivel} -  al conectar con MongoDB:`, err.message);

        if (retries > 0) {
            logger.warn(`🔁 Reintentando conexión a MongoDB... Intentos restantes: ${retries}`);
            setTimeout(() => connectToMongoDB(retries - 1), 5000);
        } else {
            logger.error('🚨 No se pudo conectar a MongoDB después de varios intentos. Cerrando la aplicación.');
            logger.warn(red('❌ warn : No se pudo conectar a MongoDB después de varios intentos. Reinicia ha Yumi.'));
        }
    }
}
connectToMongoDB();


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

const logEvents = require('./events/logEvents');
logEvents(client);

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');

let commandFiles = [];
try {
   commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
} catch (readDirError) {
    logger.error("Error al leer el directorio de comandos:", readDirError);
    
    process.exit(1);  
}

const commands = [];

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    try {
        const command = require(filePath);

        if (command.data && typeof command.data.toJSON === 'function') {
            commands.push(command.data.toJSON());
            client.commands.set(command.data.name, command);
            logger.info(green(`✅ Comando cargado: ${command.data.name}`));
        } else {
            logger.warn(`El archivo ${file} no exporta un objeto de comando válido.`);
        }
    } catch (requireError) {
        logger.error(`❌ ${nivel} -  al cargar el comando en ${filePath}:`, requireError);
        
    }
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);


const logChannelId = '1290516437533986891';
const fallbackChannelId = '1294478483648544849';

async function sendLogEmbed(client, title, description, color = Colors.Blurple) {
    try {
        const logChannel = await client.channels.fetch(logChannelId);

        if (!logChannel) {
            throw new Error(`El canal con ID ${logChannelId} no se pudo encontrar.`);
        }

        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle(title)
            .setDescription(description)
            .setTimestamp()
            .setFooter({ text: 'Yumi | 1.4.0 ✅', iconURL: client.user.displayAvatarURL() })
            .addFields(
                { name: 'Estado', value: '✅ Enviado', inline: true },
                { name: 'Canal', value: `<#${logChannelId}>`, inline: true },
                { name: 'Fecha', value: new Date().toLocaleString(), inline: true }
            );

        await logChannel.send({ embeds: [embed] });

        logger.info(`✅ Log enviado con éxito al canal ${logChannelId}: ${title}`);
    } catch (error) {
        if (error instanceof DiscordAPIError) {
            logger.error(`❌ ${nivel} -  específico de Discord al enviar log: ${error.message}`);
        } else if (error.message.includes('channel')) {
            logger.error(`❌ ${nivel} -  al obtener o enviar mensaje al canal con ID ${logChannelId}: ${error.message}`);
        } else {
            logger.error(`❌ ${nivel} -  inesperado al enviar el log: ${error.message}`);
        }

        try {
            if (client.user) {
                const fallbackChannel = await client.channels.fetch(fallbackChannelId);
                const fallbackEmbed = new EmbedBuilder()
                    .setColor(Colors.Red)
                    .setTitle('Error en el Log')
                    .setDescription(`Hubo un error al enviar un log a ${logChannelId}: ${error.message}`)
                    .setTimestamp();

                await fallbackChannel.send({ embeds: [fallbackEmbed] });
                logger.info(`⚠️ Log de error enviado a canal alternativo.`);
            }
        } catch (retryError) {
            logger.error(`❌ ${nivel} -  al enviar log de error a canal alternativo: ${retryError.message}`);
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

      } catch (error) {
    if (error instanceof DiscordAPIError) {
        logger.error(`❌ Jopetas — Error específico de Discord durante el inicio del bot: ${error.message}`);
    } else if (error.message.includes('token') || error.message.includes('login')) {
        logger.error(`❌ Joronos — Error al autenticar el bot. Verifica el token: ${error.message}`);
    } else {
        logger.error(`❌ ME CAGO EN LA PUTA — Error inesperado durante el inicio del bot: ${error.message}`);
    }

    try {
        if (client?.user) {
            const fallbackChannel = await client.channels.fetch(fallbackChannelId);
            const errorEmbed = new EmbedBuilder()
                .setColor(Colors.Red)
                .setTitle('Error al iniciar el bot')
                .setDescription(`Hubo un error durante el inicio del bot:\n\`\`\`${error.message}\`\`\``)
                .setTimestamp();

            await fallbackChannel.send({ embeds: [errorEmbed] });
            logger.info(`⚠️ Mechachis — Notificación de error enviada al canal alternativo.`);
        }
    } catch (retryError) {
        logger.error(`❌ Jopetas — Además, falló el intento de notificar el error en el canal alternativo: ${retryError.message}`);
    }
  }
}
    

client.once('ready', async () => {
    try {
      const MAIN_SEPARATOR = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';
      
      const SUB_SEPARATOR = '🔹⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ ◇ ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯🔹';
      
      
      const readyMessage = `
      
      ${MAIN_SEPARATOR}
      
            ${green('🟢')} ${bold('¡Yumi se ha conectado correctamente!')} ${green('🟢')}
      
            ${rainbow('🛰️ ')} ${bold('Estado de Sistemas:')}
               ${green('└─ Conexión:')} Establecida
               ${cyan('└─ Logs:')} Activados ${bold('(Dev:')} ${magenta(Developer)}${bold(')')}
      
      ${SUB_SEPARATOR}
      
            ${bold('🤖 Información de Yumi:')}
               ${trap('🏷️')} ${bold('Tag:')} ${cyan(client.user.tag)}
               ${rainbow('🎬')} ${bold('Actividad:')} ${green('Configurada!')}
      
      ${SUB_SEPARATOR}
      
            ${bold('👋 ¡Bienvenida de nuevo,')} ${magenta(Developer)}! ${bold('👋')}
          
          
            ${bold('Versión:')} ${green(V)}
      
      ${MAIN_SEPARATOR}
      
      `;

        logger.info(readyMessage);


        const { EmbedBuilder, Colors } = require('discord.js');

        const embed = new EmbedBuilder()
            .setTitle('🚀 Yumi | ¡En Línea!')
            .setDescription('Yumi se ha iniciado correctamente y está lista para la acción. ✅')
            .setColor(Colors.Green)
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: '🟢 Estado:', value: 'Funcionando correctamente.', inline: true },
                {
                    name: '📚 Comandos Cargados:',
                    value: commands.length > 0 ? commands.map(c => `\`/${c.name}\``).join(', ') : 'Ninguno disponible.',
                    inline: true
                },
                { name: 'ℹ️ Información de la Versión:', value: `Codigo: ${V}`, inline: false },
                {
                    name: '🛠️ Cambios Recientes en Comandos (.js):',
                    value: `
\`\`\`diff
+ /usinf:
  - Se convirtió en un menú elaborado con secciones (General, Servidor, Roles, Presencia, Cuenta).
  - Se agregaron botones para navegar entre secciones.
  - Cada sección tiene un embed detallado con información específica.
  - Se añadió un botón "Volver al Menú".

+ /afk:
  - Se mejoró para almacenar toda la información en la base de datos.
  - Se implementó un menú interactivo para gestionar el estado AFK.
  - Secciones para establecer AFK (con/sin razón), ver el estado y volver.
  - Se añadieron botones para navegar por el menú.
  - Se corrigió un error en la lógica del botón "Volver".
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

        const channel = client.channels.cache.get(logChannelId);
        if (channel) {
            await channel.send({ embeds: [embed] });
        } else {
            console.error(`No se encontró el canal de logs con ID: ${logChannelId}`);
        }



        updateActivity();
        setInterval(updateActivity, 15000);

        await sendStartupLogs(client);

    } catch (error) {

        logger.error(`❌ ${nivel} -  en el evento "ready": ${error.message}`);


        if (error.stack) {
            console.error(red(`❌ ${nivel} - en el evento "ready":\n${error.stack}`));
        } else {
            console.error(red(`❌ ${nivel} -  en el evento "ready": ${error.message}`));
        }

        const errorChannel = client.channels.cache.get(`${logChannelId}`);
        if (errorChannel) {
            const errorEmbed = new EmbedBuilder()
                .setTitle('⚠️ Error en el Evento "Ready"')
                .setDescription('Ha ocurrido un error al iniciar el bot.')
                .setColor(Colors.Red)
                .addFields(
                    { name: ' Mensaje de Error', value: error.message },
                    { name: 'Stack Trace', value: error.stack ? error.stack : 'No disponible' }
                )
                .setTimestamp();
            await errorChannel.send({ embeds: [errorEmbed] });
        }


        const developerId = process.env.DEVELOPER_ID;
        if (developerId && client.users.cache.has(developerId)) {
            const devUser = await client.users.fetch(developerId);
            await devUser.send(`⚠️ Hubo un error al iniciar el bot: \n${error.message}\n${error.stack || 'No stack trace available'}`);
        }
    }
});


async function registerCommands(commands) {
    try {
        const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

        logger.info('🚀 Iniciando el proceso de actualización de comandos de la aplicación (/)');

        const currentCommands = await rest.get(Routes.applicationCommands(process.env.CLIENT_ID));
        logger.info(`ℹ️ Comandos actuales en Discord: ${currentCommands.map(c => c.name).join(', ') || 'Ninguno'}`);

        const commandsToRegister = commands.filter(localCommand =>
            !currentCommands.some(discordCommand => discordCommand.name === localCommand.name)
        );

        const commandsToDelete = currentCommands.filter(discordCommand =>
            !commands.some(localCommand => localCommand.name === discordCommand.name)
        );

        for (const command of commandsToDelete) {
            await rest.delete(Routes.applicationCommand(process.env.CLIENT_ID, command.id));
            logger.info(yellow(`🗑️ Comando '${command.name}' eliminado.`));

            await sendLogEmbed(
                client,
                'Comando Eliminado',
                `El comando '${command.name}' ha sido eliminado.`,
                Colors.Red
            );
        }

        if (commandsToRegister.length > 0) {
            logger.info('📝 Registrando nuevos comandos de la aplicación (/) globalmente...');
            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: commandsToRegister }
            );
            logger.info(green(`✅ ${commandsToRegister.length} nuevos comandos de la aplicación (/) actualizados globalmente con éxito.`));


            const newCommands = commandsToRegister.map(cmd => cmd.name).join(', ');
            await sendLogEmbed(
                client,
                'Comandos Nuevos Registrados',
                `Se han registrado los siguientes comandos nuevos: ${newCommands}`,
                Colors.Green
            );
        } else {
            logger.info('ℹ️ No hay nuevos comandos para registrar.');
        }

        if (commandsToDelete.length === 0 && commandsToRegister.length === 0) {
            logger.info(green('✅ Los comandos de la aplicación (/) ya están actualizados.'));
        }
    } catch (error) {
        logger.error(`❌ ${nivel} -  al actualizar los comandos de la aplicación (/):`, error);
        if (error instanceof DiscordAPIError) {
            logger.error(`❌ Detalles del error de la API de Discord: Código ${error.code}, Método: ${error.method}, Ruta: ${error.path}, Mensaje: ${error.message}`);
        }

        
        try {
          await sendLogEmbed(client, `❌ ${nivel} -  al Registrar/Eliminar Comandos`, `Error: <span class="math-inline">\{error\.message\}\\n</span>{error.stack || 'No stack trace available'}`, Colors.Red);
        } catch (logError) {
          logger.error(`❌ ${nivel} -  al enviar el log de error sobre el registro/eliminación de comandos:`, logError);
        }
    }
}

const activities = [
  {
    name: '👾 • V.1.4.0',
    type: ActivityType.Playing,
    description: 'Disfrutando de la última versión de Yumi.',
    display: function() {
      const separator = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';
      return `
${separator}
💖 **${this.name}** 💖
   ${this.description}
${separator}
      `;
    }
  },
  {
    name: '🔍 • `_.aari._ `',
    type: ActivityType.Watching,
    description: `Espiando a mi creadora ${Developer}.`,
    display: function() {
      const separator = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';
      return `
${separator}
💖 **${this.name}** 💖
   ${this.description}
${separator}
      `;
    }
  },
  {
    name: '📘 • /help',
    type: ActivityType.Watching,
    description: 'Revisa la lista de comandos.',
    display: function() {
      const separator = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';
      return `
${separator}
💖 **${this.name}** 💖
   ${this.description}
${separator}
      `;
    }
  },
  {
    name: '🚀 • Updating...',
    type: ActivityType.Streaming,
    description: 'Trabajando en los comandos',
    display: function() {
      const separator = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';
      return `
${separator}
💖 **${this.name}** 💖
   ${this.description}
${separator}
      `;
    }
  },
  {
    name: '📞 • /invite',
    type: ActivityType.Streaming,
    url: 'https:discord.gg/vZyQ3u5re2',
    description: `${Developer} y ${client.user?.username || 'Yumi'} desean estar en tu servidor. ¡Únete al servidor de soporte para resolver dudas o reportar errores!`, 
    display: function() {
      const separator = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';
      const linkLine = this.url ? `🔗 [Únete aquí](${this.url})` : ''; 
      return `
${separator}
💖 **${this.name}** 💖
   ${this.description}
   ${linkLine}
${separator}
      `;
    }
  }
];

console.log(activities[0].display());
console.log(activities[4].display());



const SEPARATOR_LINE = '✨⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✨';


const displayActivities = () => {
    console.log(`\n${SEPARATOR_LINE}`);

    console.log(` ${bold('      📜 Actividades Disponibles de Yumi 📜')}`);
    console.log(`${SEPARATOR_LINE}\n`);

    if (!activities || activities.length === 0) {
        console.log("   ⚠️ No hay actividades definidas.");
        console.log(`\n${SEPARATOR_LINE}\n`);
        return;
    }

    activities.forEach((activity, index) => {
         
        console.log(` ${bold(`[${index + 1}]`)} ${magenta(activity.name || 'Nombre no definido')}`);
        
        console.log(activity.display ? activity.display() : '  (Función display no encontrada)');
        console.log(''); 
    });

    console.log(`\n${SEPARATOR_LINE}`);
    console.log(` ${bold('                 F I N')}`);  
    console.log(`${SEPARATOR_LINE}\n`);
};

 
 displayActivities();  

let activityIndex = 0;

const updateActivity = () => {
    if (!client || !client.user) {
        console.error(red('❌ Error: El objeto client o client.user no está inicializado.'));
        logger.error('❌ Error: El objeto client o client.user no está inicializado al intentar actualizar actividad.');
        return;  
    }
    if (!activities || activities.length === 0) {
         console.warn(yellow('⚠️ Advertencia: No hay actividades para establecer.'));
         logger.warn('⚠️ Advertencia: No hay actividades definidas en el array `activities` para establecer.');
        return;  
    }

    try {
         
        activityIndex = activityIndex % activities.length;
        const activity = activities[activityIndex];

         
        if (!activity || !activity.name || typeof activity.type === 'undefined') {
            throw new Error(`Actividad inválida en el índice ${activityIndex}`);
        }

        client.user.setActivity(activity.name, { type: activity.type });

         
         
        const logSeparator = '✔️⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯✔️';
        const updateMessage = `
${logSeparator}
  ${green('Actualización de Actividad Exitosa')}
  Nuevo Índice: ${activityIndex}
  Nombre: ${magenta(activity.name)}
  Tipo:   ${cyan(activity.type.toString())} ${/*.toLowerCase()*/ ''}
${logSeparator}
        `;
        logger.info(updateMessage.trim());  

         
        console.log(`\n${bold('✨ Actividad Actual Establecida en Discord ✨')}`);
        console.log(activity.display());  

         
        console.log(` ${bold('🔄 Cambiando actividad periódicamente...')}\n`);

         
        activityIndex = (activityIndex + 1) % activities.length;

    } catch (error) {
        const errorMsg = `❌ ${nivel} - Error al actualizar la actividad (Índice: ${activityIndex}):`;
        logger.error(errorMsg, error);
        console.error(
            red(
                `${errorMsg}\n${error.stack || error.message}`
            )
        );

        activityIndex = (activityIndex + 1) % activities.length;
    }
};




 const ACTIVITY_INTERVAL_MS = 15000; 
 client.once('ready', () => {

     displayActivities(); 
     updateActivity();  
     setInterval(updateActivity, ACTIVITY_INTERVAL_MS); 
     logger.info(`✅ Intervalo de actualización de actividad configurado cada ${ACTIVITY_INTERVAL_MS / 1000} segundos.`);
 });

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isCommand()) return;

  console.log(blue(`Comando recibido: ${interaction.commandName}`));

  const command = client.commands.get(interaction.commandName);
  console.log(blue(`Comando encontrado:`), command);

  if (!command) {
    logger.error(`❌ Comando no encontrado: ${interaction.commandName}`);
    const errorEmbed = new EmbedBuilder()
      .setColor(0xFF0000)
      .setTitle('❌ Comando no encontrado ❌')
      .setDescription(`El comando \`${interaction.commandName}\` no existe.`)
      .setTimestamp();

    try {
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
      }
    } catch (replyError) {
      logger.error(`❌ ${nivel} -  al enviar el embed de error:`, replyError);
    }
    return;
  }

  try {
    await command.execute(interaction, client);
  } catch (commandError) {
    logger.error(`❌ ${nivel} -  al ejecutar el comando ${interaction.commandName}:`, commandError);
    handleError(interaction, commandError, { name: command.data.name, description: command.data.description });
  }
});

async function handleError(interaction, error, commandData = {}) {
  let errorEmbed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle('❌ ¡Error! ❌')
    .setTimestamp()
    .setFooter({
      text: 'Yumi Error Handler | V1.4.0 🔰',
      iconURL: client.user.displayAvatarURL({ format: 'png' }),
    });

  if (error.message) {
    errorEmbed.setDescription(
      '🚨 Ha ocurrido un error. 🚨\n\n' +
      `\`\`\`js\n${error.message}\`\`\`\n`
    );
  } else {
    errorEmbed.setDescription('🚨 Ha ocurrido un error inesperado. 🚨');
  }

  if (interaction.commandName) {
    errorEmbed.addFields(
      { name: 'Comando', value: interaction.commandName, inline: true }
    );
  }

  
  if (interaction.commandName === 'refresh') {
    errorEmbed.setDescription(
      errorEmbed.data.description +
      `\nPor favor, revisa los registros para más detalles ${Developer}. 🔍`
    );
    errorEmbed.setImage('https:media.tenor.com/n6ws4_oE99AAAAAC/marin-kitagawa-marin-kitagawa-cry.gif');
  }

  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ embeds: [errorEmbed], ephemeral: true });
    } else {
      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
  } catch (replyError) {
    logger.error('❌ ${nivel} -  al enviar el embed de error:', replyError);

    const display = (errorMsg, commandName, commandDesc) => `
    🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸
    🌸💖🌸    - **${commandName}**                    🌸💖🌸
    🌸💖🌸  - ${commandDesc}                           🌸💖🌸
    🌸💖🌸 -  ${errorMsg}                              🌸💖🌸
    🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸
    `;
    
    console.log(red(display(
      `Error: ${replyError.message}`,
      commandData.name || "Nombre Desconocido",
      commandData.description || "Descripción Desconocida"
    )));
  }
}

client.login(process.env.DISCORD_TOKEN);