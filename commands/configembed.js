const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');

const availableColors = {
    red: 0xff0000, blue: 0x0000ff, green: 0x00ff00, pink: 0xffc0cb,
    purple: 0x800080, white: 0xffffff, yellow: 0xffff00, orange: 0xffa500,
    turquoise: 0x40e0d0, magenta: 0xff00ff, gray: 0x808080, black: 0x000000,
    cyan: 0x00ffff, lime: 0x32cd32, maroon: 0x800000, navy: 0x000080,
    olive: 0x808000, teal: 0x008080, aqua: 0x00ffff, silver: 0xc0c0c0,
    indigo: 0x4b0082, violet: 0xee82ee, gold: 0xffd700, coral: 0xff7f50,
    crimson: 0xdc143c, khaki: 0xf0e68c, plum: 0xdda0dd, salmon: 0xfa8072,
    sienna: 0xa0522d, tan: 0xd2b48c
};

const defaultColor = 0x00ff00;


const logChannels = [
    { serverId: '1265383271290634322', channelId: '1290516437533986891' }, 
    { serverId: '844338544771465256', channelId: '1294478483648544849' }  
];


module.exports = {
    data: new SlashCommandBuilder()
        .setName('configembed')
        .setDescription('📝 Crea un embed personalizado.')
        .addStringOption(option => option.setName('titulo').setDescription('Título del embed').setRequired(false))
        .addStringOption(option => option.setName('descripcion').setDescription('Descripción del embed').setRequired(false))
        .addStringOption(option => option.setName('footer').setDescription('Pie de página del embed').setRequired(false))
        .addStringOption(option => option.setName('imagen').setDescription('URL de la imagen del embed').setRequired(false))
        .addStringOption(option => option.setName('color').setDescription('Color del embed (nombre o hex)').setRequired(false))
        .addStringOption(option => option.setName('boton1_texto').setDescription('Texto del primer botón').setRequired(false))
        .addStringOption(option => option.setName('boton1_url').setDescription('URL del primer botón').setRequired(false))
        .addStringOption(option => option.setName('boton2_texto').setDescription('Texto del segundo botón').setRequired(false))
        .addStringOption(option => option.setName('boton2_url').setDescription('URL del segundo botón').setRequired(false))
        .addBooleanOption(option => option.setName('previsualizar').setDescription('Previsualizar el embed antes de enviarlo').setRequired(false)),

    async execute(interaction) {
      
        const embedTitle = interaction.options.getString('titulo');
        const embedDescription = interaction.options.getString('descripcion');
        const embedFooter = interaction.options.getString('footer');
        const embedImage = interaction.options.getString('imagen');
        const embedColorInput = interaction.options.getString('color');
        const preview = interaction.options.getBoolean('previsualizar') ?? false; 
        const button1Text = interaction.options.getString('boton1_texto');
        const button1URL = interaction.options.getString('boton1_url');
        const button2Text = interaction.options.getString('boton2_texto');
        const button2URL = interaction.options.getString('boton2_url');

        try {
            
            let embedColor = defaultColor;
            if (embedColorInput) {
                const lowerCaseColor = embedColorInput.toLowerCase();
                if (availableColors[lowerCaseColor]) {
                    embedColor = availableColors[lowerCaseColor];
                } else if (/^#[0-9a-f]{6}$/i.test(lowerCaseColor)) {
                    embedColor = parseInt(lowerCaseColor.slice(1), 16);
                } else {
                    throw new Error(`Color inválido. Colores disponibles: ${Object.keys(availableColors).join(', ')}, o un código hexadecimal (ej: #ff0000)`);
                }
            }

            
            if (embedImage && !isValidUrl(embedImage)) {
                throw new Error('La URL de la imagen no es válida.');
            }

            if (button1URL && !isValidUrl(button1URL)) {
                throw new Error('La URL del botón 1 no es válida.');
            }
            if (button2URL && !isValidUrl(button2URL)) {
                throw new Error('La URL del botón 2 no es válida.');
            }

            
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
               return await interaction.reply({ content: 'No tienes permiso para usar este comando. Necesitas el permiso `MANAGE_MESSAGES`.', ephemeral: true });
            }

          
            const embed = new EmbedBuilder()
                .setTitle(embedTitle || 'Título por defecto')
                .setDescription(embedDescription || 'Descripción por defecto')
                .setColor(embedColor)
                .setFooter(embedFooter ? { text: embedFooter } : { text: 'Pie de página por defecto' }) 
                .setTimestamp();

            if (embedImage) {
                embed.setImage(embedImage);
            }

            
            const buttons = createButtons(button1Text, button1URL, button2Text, button2URL);

            
            if (preview) {
                await interaction.reply({ embeds: [embed], components: buttons ? [buttons] : [], ephemeral: true });
                return; 
            }

            
            await interaction.reply({ embeds: [embed], components: buttons ? [buttons] : [] });
            logSuccess(interaction, embed, buttons); 


        } catch (error) {
            const errorEmbed = createErrorEmbed(error.message);
            
            if (interaction.deferred || interaction.replied) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
            logError(interaction.client, error); 
        }
    }
};

function createEmbed(title, description, footer, image, color) {
    
}


function createButtons(button1Text, button1URL, button2Text, button2URL) {
    if (!button1Text && !button2Text) return null;

    const row = new ActionRowBuilder();

    if (button1Text && button1URL) {
        row.addComponents(
            new ButtonBuilder()
                .setLabel(button1Text)
                .setStyle(ButtonStyle.Link)
                .setURL(button1URL)
        );
    }

    if (button2Text && button2URL) {
        row.addComponents(
            new ButtonBuilder()
                .setLabel(button2Text)
                .setStyle(ButtonStyle.Link)
                .setURL(button2URL)
        );
    }

    return row;
}

function createErrorEmbed(errorMessage) {
    return new EmbedBuilder()
        .setTitle('Error al Crear Embed')
        .setDescription('Ocurrió un error al crear el embed.')
        .setColor(0xff0000)
        .addFields({ name: 'Detalles del Error', value: `\`\`\`${errorMessage}\`\`\`` })
        .setTimestamp();
}

async function logError(client, error) {
    for (const logInfo of logChannels) { 
        try {
            const server = await client.guilds.fetch(logInfo.serverId).catch(() => null);
            if (!server) {
                console.warn(`logError: Server not found: ${logInfo.serverId}`);
                continue;
            }
            const logChannel = await server.channels.fetch(logInfo.channelId).catch(() => null);
            if (!logChannel) {
                console.warn(`logError: Channel not found: ${logInfo.channelId} on server ${server.name}`);
                continue;
            }
              
            if (!logChannel.permissionsFor(server.members.me).has(PermissionsBitField.Flags.SendMessages)) {
                console.warn(`logError: No permission to send messages in channel ${logChannel.name} (${logChannel.id}) on server ${server.name}`);
                continue; 
            }

            const errorEmbed = new EmbedBuilder()
                .setTitle('Error en el comando /configembed')
                .setDescription('Ocurrió un error al ejecutar el comando.')
                .setColor(0xff0000)
                .addFields({ name: 'Detalles del Error', value: `\`\`\`${error.message}\`\`\`` })
                .setTimestamp();

            await logChannel.send({ embeds: [errorEmbed] });

        } catch (sendError) {
            console.error(`Failed to send error log to server ${logInfo.serverId}, channel ${logInfo.channelId}:`, sendError);
        }
    }
}

async function logSuccess(interaction, embed, buttons) {

    const server = interaction.guild;
    const channel = interaction.channel;
    const user = interaction.user;

    for (const logInfo of logChannels) { 
        try {
            const guild = await interaction.client.guilds.fetch(logInfo.serverId).catch(() => null);
            if (!guild) {
                console.warn(`logSuccess: Server not found: ${logInfo.serverId}`);
                continue;
            }

            const logChannel = await guild.channels.fetch(logInfo.channelId).catch(() => null);
            if (!logChannel) {
                console.warn(`logSuccess: Channel not found: ${logInfo.channelId} on server ${guild.name}`);
                continue;
            }
             
            if (!logChannel.permissionsFor(guild.members.me).has(PermissionsBitField.Flags.SendMessages)) {
                 console.warn(`logSuccess: No permission to send messages in channel ${logChannel.name} (${logChannel.id}) on server ${guild.name}`);
                continue;
            }

            const successEmbed = new EmbedBuilder()
                .setTitle('Comando /configembed Ejecutado con Éxito')
                .setDescription('El comando se ejecutó correctamente.')
                .setColor(0x00ff00)
                .addFields([
                    { name: 'Servidor', value: `${server.name} (${server.id})` },
                    { name: 'Canal', value: `${channel.name} (${channel.id})` },
                    { name: 'Usuario', value: `${user.username} (${user.id})` }
                ])
                .setTimestamp();

            let embedDetails = '';
            if (embed.data.title) embedDetails += `Título: ${embed.data.title}\n`;
            if (embed.data.description) embedDetails += `Descripción: ${embed.data.description.substring(0, 1000)}${embed.data.description.length > 1000 ? '...' : ''}\n`;
            if (embed.data.color) embedDetails += `Color: #${embed.data.color.toString(16).padStart(6, '0')}\n`;
            if (embed.data.footer?.text) embedDetails += `Pie de página: ${embed.data.footer.text}\n`;
            if (embed.data.image?.url) embedDetails += `Imagen: ${embed.data.image.url}\n`;
            if (embed.data.timestamp) embedDetails += `Timestamp: ${new Date(embed.data.timestamp).toISOString()}\n`;

            successEmbed.addFields({
                name: 'Detalles del Embed',
                value: embedDetails || 'No se especificaron detalles'
            });

            if (buttons && buttons.components.length > 0) {
                let buttonInfo = '';
                buttons.components.forEach((button, index) => {
                    if (button.data.label) {
                        buttonInfo += `Botón ${index + 1}: ${button.data.label}\n`;
                    }
                });
                successEmbed.addFields({
                    name: 'Botones',
                    value: buttonInfo || 'No se añadieron botones'
                });
            } else {
                successEmbed.addFields({
                    name: 'Botones',
                    value: 'No se añadieron botones'
                });
            }

            await logChannel.send({ embeds: [successEmbed] });

        } catch (sendError) {
            console.error(`Failed to send success log to server ${logInfo.serverId}, channel ${logInfo.channelId}:`, sendError);
        }
    }
}

function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    } catch (_) {
        return false;
    }
}