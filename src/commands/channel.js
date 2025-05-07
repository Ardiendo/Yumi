const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, StringSelectMenuBuilder, ComponentType, InteractionType } = require('discord.js');

const logger = require('../utils/logger'); 

module.exports = {
    data: new SlashCommandBuilder()
        .setName('channel')
        .setDescription('Gestión de canales')
        .addSubcommand(subcommand =>
            subcommand
                .setName('manage')
                .setDescription('Gestiona un canal (bloquear/desbloquear)')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Elige el canal a gestionar')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildText) 
                )
        ),

    async execute(interaction, client) {
        if (interaction.type !== InteractionType.ApplicationCommand) return;

        const subcommand = interaction.options.getSubcommand();

        if (subcommand !== 'manage') { 
            return interaction.reply({ content: 'Subcomando desconocido.', ephemeral: true });
        }

        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({
                embeds: [createErrorEmbed('No tienes permisos para utilizar este comando.', client)],
                ephemeral: true
            });
        }

        const channel = interaction.options.getChannel('channel');
        if (!channel) {
            return interaction.reply({
                embeds: [createErrorEmbed('No se encontró el canal especificado.', client)],
                ephemeral: true
            });
        }
        
        if (!channel.manageable || !channel.permissionsFor(interaction.guild.members.me).has(PermissionFlagsBits.ManageChannels)) {
            return await interaction.reply({
                content: `No tengo permisos para administrar el canal ${channel}. Asegúrate de que tengo el permiso \`Manage Channels\` en la configuración del canal y del rol del bot.`,
                ephemeral: true
            });
        }


        const options = [
            {
                label: 'Bloquear Canal',
                description: 'Impide que @everyone envíe mensajes.',
                value: 'lock',
                emoji: '🔒'
            },
            {
                label: 'Desbloquear Canal',
                description: 'Permite que @everyone envíe mensajes.',
                value: 'unlock',
                emoji: '🔓'
            },
            {
                label: 'Cancelar',
                description: 'Cancela la operación.',
                value: 'cancel',
                emoji: '❌'
            }
        ];

        const row = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('channel_management_options')
                    .setPlaceholder('Selecciona una acción...')
                    .addOptions(options)
            );

        const initialEmbed = new EmbedBuilder()
            .setColor(0x0099ff)
            .setTitle('🔒🔓 Gestión de Canales')
            .setDescription(`Selecciona una acción para el canal ${channel}:`)
            .setFooter({ text: 'Sistema de Gestión de Canales', iconURL: client.user.displayAvatarURL({ format: 'png' }) });

        const response = await interaction.reply({ embeds: [initialEmbed], components: [row], ephemeral: true, fetchReply: true });

        const filter = i => i.customId === 'channel_management_options' && i.user.id === interaction.user.id;

        try {
            const collected = await response.awaitMessageComponent({ filter, time: 60000, componentType: ComponentType.StringSelect });

            const selectedOption = collected.values[0];

            if (selectedOption === 'cancel') {
                await collected.update({ content: '✅ Operación cancelada.', embeds: [], components: [] });
                return;
            }

            if (selectedOption === 'lock') {
                await handleLockChannel(collected, channel, client); 
            } else if (selectedOption === 'unlock') {
                await handleUnlockChannel(collected, channel, client); 
            }

        } catch (error) {
            logger.error('Error en la interacción del menú:', error);
            await interaction.editReply({ content: 'Tiempo de espera agotado o error en la interacción.', embeds: [], components: [] });
        }
    }
};

async function handleLockChannel(interaction, channel, client) {
    try {
        
        await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
            SendMessages: false,
            ViewChannel: null, 
        });

       
        const adminRole = interaction.guild.roles.cache.find(role => role.permissions.has(PermissionFlagsBits.Administrator));
        if (adminRole) {  
             await channel.permissionOverwrites.edit(adminRole, {
                SendMessages: true,
                ViewChannel: true, 
            });
        }

        const embed = new EmbedBuilder()
            .setColor(0xff0000)
            .setTitle('🔒 Canal Bloqueado')
            .setDescription(`El canal ${channel} ha sido bloqueado. Solo los administradores podrán enviar mensajes.`)
            .setTimestamp()
            .setFooter({
                text: 'Sistema de Gestión de Canales',
                iconURL: client.user.displayAvatarURL({ format: 'png' }),
            });

        await interaction.update({ embeds: [embed], components: [] }); 
        logger.info(`Canal '${channel.name}' (${channel.id}) bloqueado por ${interaction.user.tag} (${interaction.user.id})`);
    } catch (error) {
        logger.error(`Error al bloquear el canal '${channel.name}' (${channel.id}):`, error);

       
        const errorEmbed = new EmbedBuilder()
            .setColor(0xFF0000)
            .setTitle('❌ Error al Bloquear')
            .setDescription(`Hubo un error al bloquear el canal ${channel}.  Asegúrate de que el bot tiene los permisos necesarios (\`Gestionar Canales\`).`)
            .setTimestamp()
            .setFooter({ text: 'Sistema de Gestión de Canales', iconURL: client.user.displayAvatarURL({ format: 'png' }) });

        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true }); 
    }
}

async function handleUnlockChannel(interaction, channel, client) {
    try {
        
        await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
            SendMessages: null,
            ViewChannel: null,
        });

        const embed = new EmbedBuilder()
            .setColor(0x00ff00)
            .setTitle('🔓 Canal Desbloqueado')
            .setDescription(`El canal ${channel} ha sido desbloqueado.`)
            .setTimestamp()
            .setFooter({
                text: 'Sistema de Gestión de Canales',
                iconURL: client.user.displayAvatarURL({ format: 'png' }),
            });

        await interaction.update({ embeds: [embed], components: [] }); 
        logger.info(`Canal '${channel.name}' (${channel.id}) desbloqueado por ${interaction.user.tag} (${interaction.user.id})`);
    } catch (error) {
        logger.error(`Error al desbloquear el canal '${channel.name}' (${channel.id}):`, error);

        
        const errorEmbed = new EmbedBuilder()
            .setColor(0xFF0000)
            .setTitle('❌ Error al Desbloquear')
            .setDescription(`Hubo un error al desbloquear el canal ${channel}.  Asegúrate de que el bot tiene los permisos necesarios (\`Gestionar Canales\`).`)
            .setTimestamp()
            .setFooter({ text: 'Sistema de Gestión de Canales', iconURL: client.user.displayAvatarURL({ format: 'png' }) });
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true }); 
    }
}

function createErrorEmbed(description, client) {
    return new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Error')
        .setDescription(description)
        .setTimestamp()
        .setFooter({
            text: 'Sistema de Gestión de Canales',
            iconURL: client.user.displayAvatarURL({ format: 'png' })
        });
}