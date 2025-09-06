const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const mongoose = require('mongoose');

// Esquema de usuario para niveles
const userLevelSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    guildId: { type: String, required: true },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    totalMessages: { type: Number, default: 0 },
    voiceTime: { type: Number, default: 0 }, // en minutos
    lastMessage: { type: Date, default: null },
    achievements: [{ type: String }],
    rank: { type: String, default: 'Novato' }
});

const UserLevel = mongoose.model('UserLevel', userLevelSchema);

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nivel')
        .setDescription('📊 | Sistema de niveles y experiencia')
        .addSubcommand(subcommand =>
            subcommand
                .setName('ver')
                .setDescription('Ver tu nivel y experiencia')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario del que quieres ver el nivel')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('Ver el ranking de niveles')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('logros')
                .setDescription('Ver tus logros desbloqueados')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('configurar')
                .setDescription('Configurar el sistema de niveles (Solo administradores)')
                .addBooleanOption(option =>
                    option.setName('activar')
                        .setDescription('Activar o desactivar el sistema de niveles')
                        .setRequired(true)
                )
        ),

    category: 'Sistema',
    cooldown: 5,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'ver':
                    await this.mostrarNivel(interaction);
                    break;
                case 'leaderboard':
                    await this.mostrarLeaderboard(interaction);
                    break;
                case 'logros':
                    await this.mostrarLogros(interaction);
                    break;
                case 'configurar':
                    await this.configurarSistema(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error en comando de nivel:', error);
            await interaction.reply({ content: '❌ Hubo un error al procesar el comando.', ephemeral: true });
        }
    },

    async obtenerUsuario(userId, guildId) {
        let user = await UserLevel.findOne({ userId, guildId });
        if (!user) {
            user = new UserLevel({ userId, guildId });
            await user.save();
        }
        return user;
    },

    async mostrarNivel(interaction) {
        const targetUser = interaction.options.getUser('usuario') || interaction.user;
        const user = await this.obtenerUsuario(targetUser.id, interaction.guild.id);

        const xpNecesario = user.level * 100;
        const xpActual = user.xp % 100;
        const progreso = Math.round((xpActual / 100) * 100);

        const barraProgreso = this.crearBarraProgreso(progreso, 20);
        const rango = this.obtenerRango(user.level);

        const embed = new EmbedBuilder()
            .setColor('#00BFFF')
            .setTitle(`📊 Nivel de ${targetUser.username}`)
            .setThumbnail(targetUser.displayAvatarURL())
            .addFields(
                { name: '⭐ Nivel', value: `${user.level}`, inline: true },
                { name: '📈 XP', value: `${user.xp}`, inline: true },
                { name: '🏆 Rango', value: rango, inline: true },
                { name: '💬 Mensajes', value: `${user.totalMessages}`, inline: true },
                { name: '🎤 Tiempo en Voz', value: `${Math.floor(user.voiceTime / 60)}h ${user.voiceTime % 60}m`, inline: true },
                { name: '🏅 Logros', value: `${user.achievements.length}`, inline: true },
                { name: '📊 Progreso al Siguiente Nivel', value: `${barraProgreso} ${xpActual}/100 XP (${progreso}%)`, inline: false }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Niveles' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarLeaderboard(interaction) {
        const usuarios = await UserLevel.find({ guildId: interaction.guild.id })
            .sort({ level: -1, xp: -1 })
            .limit(10);

        if (usuarios.length === 0) {
            return await interaction.reply({
                content: '📊 No hay usuarios en el ranking aún.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🏆 Ranking de Niveles')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Niveles' })
            .setTimestamp();

        let descripcion = '';
        for (let i = 0; i < usuarios.length; i++) {
            const usuario = usuarios[i];
            const posicion = i + 1;
            const emoji = posicion === 1 ? '🥇' : posicion === 2 ? '🥈' : posicion === 3 ? '🥉' : '🔸';
            
            try {
                const user = await interaction.client.users.fetch(usuario.userId);
                const rango = this.obtenerRango(usuario.level);
                descripcion += `${emoji} **${posicion}.** ${user.username} - Nivel ${usuario.level} (${usuario.xp} XP) - ${rango}\n`;
            } catch (error) {
                descripcion += `${emoji} **${posicion}.** Usuario desconocido - Nivel ${usuario.level} (${usuario.xp} XP)\n`;
            }
        }

        embed.setDescription(descripcion);

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarLogros(interaction) {
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);

        const logrosDisponibles = [
            { id: 'first_message', nombre: 'Primer Mensaje', descripcion: 'Envía tu primer mensaje', emoji: '💬' },
            { id: 'level_5', nombre: 'Nivel 5', descripcion: 'Alcanza el nivel 5', emoji: '⭐' },
            { id: 'level_10', nombre: 'Nivel 10', descripcion: 'Alcanza el nivel 10', emoji: '🌟' },
            { id: 'level_25', nombre: 'Nivel 25', descripcion: 'Alcanza el nivel 25', emoji: '💫' },
            { id: 'level_50', nombre: 'Nivel 50', descripcion: 'Alcanza el nivel 50', emoji: '🎆' },
            { id: 'level_100', nombre: 'Nivel 100', descripcion: 'Alcanza el nivel 100', emoji: '🏆' },
            { id: 'messages_100', nombre: 'Chatter', descripcion: 'Envía 100 mensajes', emoji: '💭' },
            { id: 'messages_1000', nombre: 'Conversador', descripcion: 'Envía 1000 mensajes', emoji: '🗣️' },
            { id: 'messages_10000', nombre: 'Parlanchín', descripcion: 'Envía 10000 mensajes', emoji: '🎤' },
            { id: 'voice_60', nombre: 'Voz Activa', descripcion: 'Pasa 1 hora en canales de voz', emoji: '🎧' },
            { id: 'voice_600', nombre: 'Social', descripcion: 'Pasa 10 horas en canales de voz', emoji: '👥' },
            { id: 'voice_3600', nombre: 'Comunidad', descripcion: 'Pasa 60 horas en canales de voz', emoji: '🏘️' }
        ];

        const logrosDesbloqueados = user.achievements || [];
        const logrosConseguidos = logrosDisponibles.filter(logro => logrosDesbloqueados.includes(logro.id));
        const logrosPendientes = logrosDisponibles.filter(logro => !logrosDesbloqueados.includes(logro.id));

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setTitle('🏅 Tus Logros')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Niveles' })
            .setTimestamp();

        let descripcion = '';

        if (logrosConseguidos.length > 0) {
            descripcion += '**✅ Logros Desbloqueados:**\n';
            logrosConseguidos.forEach(logro => {
                descripcion += `${logro.emoji} **${logro.nombre}** - ${logro.descripcion}\n`;
            });
            descripcion += '\n';
        }

        if (logrosPendientes.length > 0) {
            descripcion += '**🔒 Logros Pendientes:**\n';
            logrosPendientes.slice(0, 5).forEach(logro => {
                descripcion += `🔒 **${logro.nombre}** - ${logro.descripcion}\n`;
            });
            
            if (logrosPendientes.length > 5) {
                descripcion += `\n... y ${logrosPendientes.length - 5} logros más.`;
            }
        }

        embed.setDescription(descripcion || 'No tienes logros aún.');

        await interaction.reply({ embeds: [embed] });
    },

    async configurarSistema(interaction) {
        if (!interaction.member.permissions.has('Administrator')) {
            return await interaction.reply({
                content: '❌ Solo los administradores pueden configurar el sistema de niveles.',
                ephemeral: true
            });
        }

        const activar = interaction.options.getBoolean('activar');

        // En una implementación real, aquí guardarías la configuración en la base de datos
        const embed = new EmbedBuilder()
            .setColor(activar ? '#00FF00' : '#FF0000')
            .setTitle('⚙️ Sistema de Niveles Configurado')
            .setDescription(`El sistema de niveles ha sido ${activar ? 'activado' : 'desactivado'}.`)
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Niveles' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    crearBarraProgreso(progreso, longitud) {
        const lleno = Math.round((progreso / 100) * longitud);
        const vacio = longitud - lleno;
        return '█'.repeat(lleno) + '░'.repeat(vacio);
    },

    obtenerRango(nivel) {
        if (nivel >= 100) return '🏆 Leyenda';
        if (nivel >= 50) return '💎 Maestro';
        if (nivel >= 25) return '⭐ Experto';
        if (nivel >= 10) return '🌟 Avanzado';
        if (nivel >= 5) return '⭐ Intermedio';
        return '🌱 Novato';
    },

    // Función para otorgar XP (llamada desde eventos)
    async otorgarXP(userId, guildId, cantidad, razon = 'mensaje') {
        const user = await this.obtenerUsuario(userId, guildId);
        const nivelAnterior = user.level;

        user.xp += cantidad;
        
        // Verificar si subió de nivel
        const xpNecesario = user.level * 100;
        if (user.xp >= xpNecesario) {
            user.level += 1;
            user.xp -= xpNecesario;
            
            // Otorgar logros por nivel
            await this.verificarLogros(user, 'level');
        }

        // Otorgar logros por mensajes
        if (razon === 'mensaje') {
            user.totalMessages += 1;
            await this.verificarLogros(user, 'messages');
        }

        // Otorgar logros por tiempo en voz
        if (razon === 'voice') {
            user.voiceTime += 1; // en minutos
            await this.verificarLogros(user, 'voice');
        }

        await user.save();

        return {
            subioNivel: user.level > nivelAnterior,
            nivelAnterior,
            nivelActual: user.level
        };
    },

    async verificarLogros(user, tipo) {
        const logros = {
            level: [
                { id: 'level_5', condicion: () => user.level >= 5 },
                { id: 'level_10', condicion: () => user.level >= 10 },
                { id: 'level_25', condicion: () => user.level >= 25 },
                { id: 'level_50', condicion: () => user.level >= 50 },
                { id: 'level_100', condicion: () => user.level >= 100 }
            ],
            messages: [
                { id: 'first_message', condicion: () => user.totalMessages >= 1 },
                { id: 'messages_100', condicion: () => user.totalMessages >= 100 },
                { id: 'messages_1000', condicion: () => user.totalMessages >= 1000 },
                { id: 'messages_10000', condicion: () => user.totalMessages >= 10000 }
            ],
            voice: [
                { id: 'voice_60', condicion: () => user.voiceTime >= 60 },
                { id: 'voice_600', condicion: () => user.voiceTime >= 600 },
                { id: 'voice_3600', condicion: () => user.voiceTime >= 3600 }
            ]
        };

        const logrosTipo = logros[tipo] || [];
        const logrosDesbloqueados = user.achievements || [];

        for (const logro of logrosTipo) {
            if (logro.condicion() && !logrosDesbloqueados.includes(logro.id)) {
                logrosDesbloqueados.push(logro.id);
            }
        }

        user.achievements = logrosDesbloqueados;
    }
};