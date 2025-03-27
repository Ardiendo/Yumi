const { SlashCommandBuilder, EmbedBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const mongoose = require('mongoose');
const GuildConfig = require('../models/GuildConfig');
const BotAnalysis = require('../models/BotAnalysis');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('botlist')
        .setDescription('📜 Gestiona la lista de bots analizados en el servidor.')
        .addSubcommand(subcommand => 
            subcommand.setName('list')
                .setDescription('📜 Muestra la lista de bots analizados en el servidor.')
        )
        .addSubcommand(subcommand => 
            subcommand.setName('add')
                .setDescription('➕ Añade un bot a la base de datos manualmente.')
                .addStringOption(option => 
                    option.setName('bot_id')
                        .setDescription('ID del bot a añadir.')
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const { guild, options } = interaction;
        const subcommand = options.getSubcommand();

        if (subcommand === 'list') {
            const bots = await BotAnalysis.find({ guildId: guild.id });
            
            if (!bots.length) {
                const noBotsEmbed = new EmbedBuilder()
                    .setTitle('📭 Lista de Bots Vacía')
                    .setColor('#ffcc00')
                    .setDescription('No hay bots registrados en la base de datos.');
                return interaction.reply({ embeds: [noBotsEmbed], ephemeral: true });
            }

            const botsList = bots.map(bot => `• **${bot.username}** (${bot.userId}) - **${bot.isDangerous ? '⚠️ Peligroso' : '✅ Seguro'}**`).join('\n');
            const embed = new EmbedBuilder()
                .setTitle('🤖 Lista de Bots Analizados')
                .setColor('#0099ff')
                .setDescription(botsList);

            return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        if (subcommand === 'add') {
            const botId = options.getString('bot_id');
            
            
            const existingBot = await BotAnalysis.findOne({ guildId: guild.id, userId: botId });
            if (existingBot) {
                const existsEmbed = new EmbedBuilder()
                    .setTitle('⚠️ Bot Ya Registrado')
                    .setColor('#ff9900')
                    .setDescription(`El bot con ID **${botId}** ya está en la base de datos.`);
                return interaction.reply({ embeds: [existsEmbed], ephemeral: true });
            }

            
            await BotAnalysis.create({
                guildId: guild.id,
                userId: botId,
                username: `Desconocido (${botId})`, 
                isDangerous: false
            });

            const addedEmbed = new EmbedBuilder()
                .setTitle('✅ Bot Añadido')
                .setColor('#00ff00')
                .setDescription(`El bot con ID **${botId}** ha sido registrado correctamente.`);

            return interaction.reply({ embeds: [addedEmbed], ephemeral: true });
        }
    }
};