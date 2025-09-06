const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const mongoose = require('mongoose');

// Esquema de usuario para la economía
const userSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    guildId: { type: String, required: true },
    coins: { type: Number, default: 1000 },
    bank: { type: Number, default: 0 },
    dailyStreak: { type: Number, default: 0 },
    lastDaily: { type: Date, default: null },
    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },
    inventory: { type: Map, of: Number, default: new Map() }
});

const User = mongoose.model('EconomyUser', userSchema);

module.exports = {
    data: new SlashCommandBuilder()
        .setName('economia')
        .setDescription('💰 | Sistema de economía virtual')
        .addSubcommand(subcommand =>
            subcommand
                .setName('balance')
                .setDescription('Ver tu balance de monedas')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario del que quieres ver el balance')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('daily')
                .setDescription('Reclama tu recompensa diaria')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('transferir')
                .setDescription('Transferir monedas a otro usuario')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario al que quieres transferir')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option.setName('cantidad')
                        .setDescription('Cantidad de monedas a transferir')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('depositar')
                .setDescription('Depositar monedas en el banco')
                .addIntegerOption(option =>
                    option.setName('cantidad')
                        .setDescription('Cantidad de monedas a depositar')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('retirar')
                .setDescription('Retirar monedas del banco')
                .addIntegerOption(option =>
                    option.setName('cantidad')
                        .setDescription('Cantidad de monedas a retirar')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('trabajar')
                .setDescription('Trabajar para ganar monedas')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('tienda')
                .setDescription('Ver la tienda de items')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('comprar')
                .setDescription('Comprar un item de la tienda')
                .addStringOption(option =>
                    option.setName('item')
                        .setDescription('Item que quieres comprar')
                        .setRequired(true)
                        .addChoices(
                            { name: '🍕 Pizza (100 monedas)', value: 'pizza' },
                            { name: '🍔 Hamburguesa (150 monedas)', value: 'hamburger' },
                            { name: '☕ Café (50 monedas)', value: 'coffee' },
                            { name: '🎮 Consola (1000 monedas)', value: 'console' },
                            { name: '💎 Diamante (5000 monedas)', value: 'diamond' },
                            { name: '🏠 Casa (10000 monedas)', value: 'house' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('inventario')
                .setDescription('Ver tu inventario')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('Ver el ranking de usuarios más ricos')
        ),

    category: 'Economía',
    cooldown: 5,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'balance':
                    await this.mostrarBalance(interaction);
                    break;
                case 'daily':
                    await this.reclamarDaily(interaction);
                    break;
                case 'transferir':
                    await this.transferirMonedas(interaction);
                    break;
                case 'depositar':
                    await this.depositarMonedas(interaction);
                    break;
                case 'retirar':
                    await this.retirarMonedas(interaction);
                    break;
                case 'trabajar':
                    await this.trabajar(interaction);
                    break;
                case 'tienda':
                    await this.mostrarTienda(interaction);
                    break;
                case 'comprar':
                    await this.comprarItem(interaction);
                    break;
                case 'inventario':
                    await this.mostrarInventario(interaction);
                    break;
                case 'leaderboard':
                    await this.mostrarLeaderboard(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error en comando de economía:', error);
            await interaction.reply({ content: '❌ Hubo un error al procesar el comando.', ephemeral: true });
        }
    },

    async obtenerUsuario(userId, guildId) {
        let user = await User.findOne({ userId, guildId });
        if (!user) {
            user = new User({ userId, guildId });
            await user.save();
        }
        return user;
    },

    async mostrarBalance(interaction) {
        const targetUser = interaction.options.getUser('usuario') || interaction.user;
        const user = await this.obtenerUsuario(targetUser.id, interaction.guild.id);

        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle(`💰 Balance de ${targetUser.username}`)
            .setThumbnail(targetUser.displayAvatarURL())
            .addFields(
                { name: '💵 Monedas', value: `${user.coins} 💰`, inline: true },
                { name: '🏦 Banco', value: `${user.bank} 💰`, inline: true },
                { name: '📊 Total', value: `${user.coins + user.bank} 💰`, inline: true },
                { name: '⭐ Nivel', value: `${user.level}`, inline: true },
                { name: '📈 XP', value: `${user.xp}/${user.level * 100}`, inline: true },
                { name: '🔥 Racha Diaria', value: `${user.dailyStreak} días`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async reclamarDaily(interaction) {
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);
        const ahora = new Date();
        const ultimoDaily = user.lastDaily;

        if (ultimoDaily) {
            const diferenciaTiempo = ahora - ultimoDaily;
            const horasTranscurridas = diferenciaTiempo / (1000 * 60 * 60);

            if (horasTranscurridas < 24) {
                const horasRestantes = Math.ceil(24 - horasTranscurridas);
                return await interaction.reply({
                    content: `⏰ Ya reclamaste tu recompensa diaria. Vuelve en ${horasRestantes} horas.`,
                    ephemeral: true
                });
            }
        }

        // Calcular recompensa basada en la racha
        const recompensaBase = 100;
        const bonusRacha = user.dailyStreak * 10;
        const recompensaTotal = recompensaBase + bonusRacha;

        user.coins += recompensaTotal;
        user.dailyStreak += 1;
        user.lastDaily = ahora;
        await user.save();

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🎉 ¡Recompensa Diaria Reclamada!')
            .setDescription(`Has recibido **${recompensaTotal} monedas** 💰`)
            .addFields(
                { name: '💵 Recompensa Base', value: `${recompensaBase} monedas`, inline: true },
                { name: '🔥 Bonus Racha', value: `${bonusRacha} monedas`, inline: true },
                { name: '📊 Total', value: `${recompensaTotal} monedas`, inline: true },
                { name: '🔥 Racha Actual', value: `${user.dailyStreak} días`, inline: true },
                { name: '💰 Balance Total', value: `${user.coins + user.bank} monedas`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async transferirMonedas(interaction) {
        const targetUser = interaction.options.getUser('usuario');
        const cantidad = interaction.options.getInteger('cantidad');

        if (targetUser.id === interaction.user.id) {
            return await interaction.reply({
                content: '❌ No puedes transferirte monedas a ti mismo.',
                ephemeral: true
            });
        }

        const sender = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);
        const receiver = await this.obtenerUsuario(targetUser.id, interaction.guild.id);

        if (sender.coins < cantidad) {
            return await interaction.reply({
                content: '❌ No tienes suficientes monedas para esta transferencia.',
                ephemeral: true
            });
        }

        sender.coins -= cantidad;
        receiver.coins += cantidad;

        await sender.save();
        await receiver.save();

        const embed = new EmbedBuilder()
            .setColor('#00BFFF')
            .setTitle('💸 Transferencia Completada')
            .setDescription(`Has transferido **${cantidad} monedas** a ${targetUser.username}`)
            .addFields(
                { name: '💵 Tu Balance', value: `${sender.coins} monedas`, inline: true },
                { name: '💵 Balance de Destinatario', value: `${receiver.coins} monedas`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async depositarMonedas(interaction) {
        const cantidad = interaction.options.getInteger('cantidad');
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);

        if (user.coins < cantidad) {
            return await interaction.reply({
                content: '❌ No tienes suficientes monedas para depositar.',
                ephemeral: true
            });
        }

        user.coins -= cantidad;
        user.bank += cantidad;
        await user.save();

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🏦 Depósito Completado')
            .setDescription(`Has depositado **${cantidad} monedas** en el banco`)
            .addFields(
                { name: '💵 Monedas', value: `${user.coins}`, inline: true },
                { name: '🏦 Banco', value: `${user.bank}`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async retirarMonedas(interaction) {
        const cantidad = interaction.options.getInteger('cantidad');
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);

        if (user.bank < cantidad) {
            return await interaction.reply({
                content: '❌ No tienes suficientes monedas en el banco para retirar.',
                ephemeral: true
            });
        }

        user.bank -= cantidad;
        user.coins += cantidad;
        await user.save();

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🏦 Retiro Completado')
            .setDescription(`Has retirado **${cantidad} monedas** del banco`)
            .addFields(
                { name: '💵 Monedas', value: `${user.coins}`, inline: true },
                { name: '🏦 Banco', value: `${user.bank}`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async trabajar(interaction) {
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);
        
        // Cooldown de 1 hora para trabajar
        const ahora = new Date();
        const ultimoTrabajo = user.lastWork || new Date(0);
        const horasTranscurridas = (ahora - ultimoTrabajo) / (1000 * 60 * 60);

        if (horasTranscurridas < 1) {
            const minutosRestantes = Math.ceil(60 - (horasTranscurridas * 60));
            return await interaction.reply({
                content: `⏰ Puedes trabajar de nuevo en ${minutosRestantes} minutos.`,
                ephemeral: true
            });
        }

        const trabajos = [
            { nombre: 'Programador', pago: [50, 150] },
            { nombre: 'Diseñador', pago: [40, 120] },
            { nombre: 'Escritor', pago: [30, 100] },
            { nombre: 'Músico', pago: [60, 180] },
            { nombre: 'Fotógrafo', pago: [45, 135] },
            { nombre: 'Traductor', pago: [35, 110] },
            { nombre: 'Tutor', pago: [40, 130] },
            { nombre: 'Consultor', pago: [70, 200] }
        ];

        const trabajo = trabajos[Math.floor(Math.random() * trabajos.length)];
        const pago = Math.floor(Math.random() * (trabajo.pago[1] - trabajo.pago[0] + 1)) + trabajo.pago[0];

        user.coins += pago;
        user.xp += Math.floor(pago / 10);
        user.lastWork = ahora;

        // Verificar si subió de nivel
        const xpNecesario = user.level * 100;
        if (user.xp >= xpNecesario) {
            user.level += 1;
            user.xp -= xpNecesario;
            user.coins += user.level * 50; // Bonus por subir de nivel
        }

        await user.save();

        const embed = new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('💼 Trabajo Completado')
            .setDescription(`Trabajaste como **${trabajo.nombre}** y ganaste **${pago} monedas** 💰`)
            .addFields(
                { name: '💵 Ganancia', value: `${pago} monedas`, inline: true },
                { name: '📈 XP Ganado', value: `${Math.floor(pago / 10)} XP`, inline: true },
                { name: '💰 Balance Total', value: `${user.coins + user.bank} monedas`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        if (user.level > 1) {
            embed.addFields({ name: '🎉 ¡Subiste de Nivel!', value: `Ahora eres nivel ${user.level}`, inline: false });
        }

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarTienda(interaction) {
        const items = [
            { nombre: '🍕 Pizza', precio: 100, descripcion: 'Una deliciosa pizza' },
            { nombre: '🍔 Hamburguesa', precio: 150, descripcion: 'Una hamburguesa jugosa' },
            { name: '☕ Café', precio: 50, descripcion: 'Un café caliente' },
            { nombre: '🎮 Consola', precio: 1000, descripcion: 'Una consola de videojuegos' },
            { nombre: '💎 Diamante', precio: 5000, descripcion: 'Un diamante precioso' },
            { nombre: '🏠 Casa', precio: 10000, descripcion: 'Una casa lujosa' }
        ];

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setTitle('🛒 Tienda de Items')
            .setDescription('Usa `/economia comprar <item>` para comprar un item')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        items.forEach(item => {
            embed.addFields({
                name: `${item.nombre} - ${item.precio} monedas`,
                value: item.descripcion,
                inline: true
            });
        });

        await interaction.reply({ embeds: [embed] });
    },

    async comprarItem(interaction) {
        const itemId = interaction.options.getString('item');
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);

        const items = {
            'pizza': { nombre: '🍕 Pizza', precio: 100 },
            'hamburger': { nombre: '🍔 Hamburguesa', precio: 150 },
            'coffee': { nombre: '☕ Café', precio: 50 },
            'console': { nombre: '🎮 Consola', precio: 1000 },
            'diamond': { nombre: '💎 Diamante', precio: 5000 },
            'house': { nombre: '🏠 Casa', precio: 10000 }
        };

        const item = items[itemId];
        if (!item) {
            return await interaction.reply({
                content: '❌ Item no encontrado.',
                ephemeral: true
            });
        }

        if (user.coins < item.precio) {
            return await interaction.reply({
                content: `❌ No tienes suficientes monedas. Necesitas ${item.precio} monedas.`,
                ephemeral: true
            });
        }

        user.coins -= item.precio;
        const cantidadActual = user.inventory.get(itemId) || 0;
        user.inventory.set(itemId, cantidadActual + 1);
        await user.save();

        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('🛒 Compra Completada')
            .setDescription(`Has comprado **${item.nombre}** por ${item.precio} monedas`)
            .addFields(
                { name: '💵 Monedas Restantes', value: `${user.coins}`, inline: true },
                { name: '📦 Cantidad en Inventario', value: `${cantidadActual + 1}`, inline: true }
            )
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarInventario(interaction) {
        const user = await this.obtenerUsuario(interaction.user.id, interaction.guild.id);
        const inventario = user.inventory;

        if (inventario.size === 0) {
            return await interaction.reply({
                content: '📦 Tu inventario está vacío. Visita la tienda para comprar items.',
                ephemeral: true
            });
        }

        const items = {
            'pizza': '🍕 Pizza',
            'hamburger': '🍔 Hamburguesa',
            'coffee': '☕ Café',
            'console': '🎮 Consola',
            'diamond': '💎 Diamante',
            'house': '🏠 Casa'
        };

        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('📦 Tu Inventario')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        let descripcion = '';
        for (const [itemId, cantidad] of inventario) {
            if (cantidad > 0) {
                descripcion += `${items[itemId] || itemId}: **${cantidad}**\n`;
            }
        }

        embed.setDescription(descripcion || 'Tu inventario está vacío.');

        await interaction.reply({ embeds: [embed] });
    },

    async mostrarLeaderboard(interaction) {
        const usuarios = await User.find({ guildId: interaction.guild.id })
            .sort({ coins: -1 })
            .limit(10);

        if (usuarios.length === 0) {
            return await interaction.reply({
                content: '📊 No hay usuarios en el ranking aún.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('🏆 Ranking de Usuarios Más Ricos')
            .setFooter({ text: 'Yumi v1.5.0 | Sistema de Economía' })
            .setTimestamp();

        let descripcion = '';
        for (let i = 0; i < usuarios.length; i++) {
            const usuario = usuarios[i];
            const posicion = i + 1;
            const emoji = posicion === 1 ? '🥇' : posicion === 2 ? '🥈' : posicion === 3 ? '🥉' : '🔸';
            
            try {
                const user = await interaction.client.users.fetch(usuario.userId);
                descripcion += `${emoji} **${posicion}.** ${user.username} - ${usuario.coins + usuario.bank} monedas\n`;
            } catch (error) {
                descripcion += `${emoji} **${posicion}.** Usuario desconocido - ${usuario.coins + usuario.bank} monedas\n`;
            }
        }

        embed.setDescription(descripcion);

        await interaction.reply({ embeds: [embed] });
    }
};