const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const path = require('path');
const { createLogger, format, transports } = require('winston');

const MSG_ERROR = '❌ Joronos —';
const MSG_OK = '✅ Ariyumi —';

const yumiLogger = createLogger({
    level: 'info',
    format: format.combine(
        format.timestamp(),
        format.printf(({ timestamp, level, message, ...meta }) => `${timestamp} [${level.toUpperCase()}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`)
    ),
    transports: [
        new transports.File({ filename: path.join(__dirname, '..', 'logs', 'minijuegos.log') }),
        new transports.Console({ format: format.simple() })
    ]
});

const EMBED_COLORS = [0x5865F2, 0x57F287, 0xFEE75C, 0xED4245, 0xEB459E, 0x00AFF4, 0x9B59B6, 0xE67E22];
function getRandomEmbedColor() {
    return EMBED_COLORS[Math.floor(Math.random() * EMBED_COLORS.length)];
}

const IMAGES = {
    menu: 'https://i.imgur.com/8QnZhhN.png',
    blackjack: 'https://i.imgur.com/6QK0xH2.png',
    ppt: 'https://i.imgur.com/6QK0xH2.png',
    adivina: 'https://i.imgur.com/6QK0xH2.png',
    ahorcado: 'https://i.imgur.com/6QK0xH2.png',
    trivia: 'https://i.imgur.com/6QK0xH2.png'
};

function buildErrorEmbed(title, description) {
    return new EmbedBuilder()
        .setColor(0xED4245)
        .setTitle(title || '❌ Error')
        .setDescription(description || 'Ha ocurrido un error. Inténtalo de nuevo más tarde.')
        .setTimestamp();
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('minijuegos')
        .setDescription('Juega a varios minijuegos.'),

    async execute(interaction) {
        try {
            await displayMainMenu(interaction);
        } catch (error) {
            yumiLogger.error(`${MSG_ERROR} Error al ejecutar /minijuegos: ${error.message}`);
            const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al iniciar el menú de minijuegos. Por favor, inténtalo de nuevo más tarde.');
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
                } else {
                    await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
                }
            } catch (e) {
                yumiLogger.error(`${MSG_ERROR} No se pudo enviar mensaje de error al usuario: ${e.message}`);
            }
        }
    },
};


async function displayMainMenu(interaction, isUpdate = false) {
    try {
        const mainEmbed = new EmbedBuilder()
            .setColor(getRandomEmbedColor())
            .setTitle('🎮 Minijuegos')
            .setDescription('Selecciona un juego del menú para comenzar a jugar.')
            .setThumbnail(interaction.client.user.displayAvatarURL())
            .setImage(IMAGES.menu)
            .setFooter({ text: `Solicitado por ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
            .setTimestamp();

        const menu = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('minijuegos-menu')
                    .setPlaceholder('Selecciona un juego')
                    .addOptions([
                        { label: 'Blackjack', description: 'Juega al Blackjack contra el bot', value: 'blackjack', emoji: '🃏' },
                        { label: 'Piedra, Papel o Tijera', description: 'Juega a Piedra, Papel o Tijera contra el bot', value: 'ppt', emoji: '✂️' },
                        { label: 'Adivina el Número', description: 'Intenta adivinar un número aleatorio', value: 'adivina', emoji: '🔢' },
                        { label: 'Ahorcado', description: 'Juega al ahorcado', value: 'ahorcado', emoji: '📝' },
                        { label: 'Trivia', description: 'Responde preguntas de trivia', value: 'trivia', emoji: '❓' }
                    ])
            );

        const messagePayload = { embeds: [mainEmbed], components: [menu] };

        if (isUpdate) {
            await interaction.editReply(messagePayload);
        } else {
            if (interaction.replied || interaction.deferred) {
                await interaction.editReply(messagePayload);
            } else {
                await interaction.reply(messagePayload);
            }
        }
        const message = await interaction.fetchReply();


        const filter = (i) => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({
            componentType: ComponentType.StringSelect,
            filter,
            time: 60000
        });

        collector.on('collect', async i => {

            await i.deferUpdate();

            const selectedGame = i.values[0];


            collector.stop('gameSelected');

            switch (selectedGame) {
                case 'blackjack':
                    await playBlackjack(i); // Pass the selection interaction 'i'
                    break;
                case 'ppt':
                    await playPPT(i);
                    break;
                case 'adivina':
                    await playAdivinaNumero(i);
                    break;
                case 'ahorcado':
                    await playAhorcado(i);
                    break;
                case 'trivia':
                    await playTrivia(i);
                    break;
            }
        });

        collector.on('end', (collected, reason) => {
            if (reason !== 'gameSelected' && collected.size === 0) {
                const expiredEmbed = new EmbedBuilder()
                    .setColor(getRandomEmbedColor())
                    .setTitle('🎮 Minijuegos')
                    .setDescription('El menú de selección ha expirado. Usa el comando `/minijuegos` nuevamente para jugar.')
                    .setTimestamp();
                interaction.editReply({ embeds: [expiredEmbed], components: [] }).catch(() => { });
            }
            yumiLogger.info(`${MSG_OK} Menú minijuegos: collector end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });



    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error mostrando menú principal minijuegos: ${error.message}`);
        const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al mostrar el menú principal.');
        try {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        } catch (e) {
            yumiLogger.error(`${MSG_ERROR} No se pudo enviar error de menú al usuario: ${e.message}`);
        }
    }
}

// --- Helper Function: Show End Game Options ---
async function showEndGameOptions(interaction, gameType, finalEmbed) {
    try {
        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`play-again-${gameType}`)
                    .setLabel('Volver a Jugar')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId('main-menu')
                    .setLabel('Menú Principal')
                    .setStyle(ButtonStyle.Secondary)
            );

        await interaction.editReply({ embeds: [finalEmbed], components: [actionRow] });
        const message = await interaction.fetchReply();

        // Collector for the "Play Again" / "Main Menu" buttons
        const filter = (i) => i.user.id === interaction.user.id; // Only original user
        const endCollector = message.createMessageComponentCollector({
            componentType: ComponentType.Button,
            filter,
            time: 60000 // 60 seconds timeout for post-game choice
        });

        endCollector.on('collect', async i => {
            endCollector.stop('buttonClicked'); // Stop listening once a button is clicked
            await i.deferUpdate(); // Acknowledge button click

            if (i.customId === `play-again-${gameType}`) {
                // Call the specific game function again, passing the button interaction 'i'
                switch (gameType) {
                    case 'blackjack': await playBlackjack(i); break;
                    case 'ppt': await playPPT(i); break;
                    case 'adivina': await playAdivinaNumero(i); break;
                    case 'ahorcado': await playAhorcado(i); break;
                    case 'trivia': await playTrivia(i); break;
                }
            } else if (i.customId === 'main-menu') {
                // Display the main selection menu again
                await displayMainMenu(i, true); // Pass 'true' to indicate it's an update
            }
        });

        endCollector.on('end', (collected, reason) => {
            // If the collector times out (no button clicked), disable the buttons
            if (reason !== 'buttonClicked') {
                const disabledRow = new ActionRowBuilder()
                    .addComponents(
                        ButtonBuilder.from(actionRow.components[0]).setDisabled(true), // Play Again disabled
                        ButtonBuilder.from(actionRow.components[1]).setDisabled(true)  // Main Menu disabled
                    );
                interaction.editReply({ components: [disabledRow] }).catch(() => { });
            }
            yumiLogger.info(`End game collector (${gameType}) end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });

    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error en showEndGameOptions (${gameType}): ${error.message}`);
        try {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    embeds: [buildErrorEmbed('❌ Error', 'Error al mostrar las opciones de fin de juego.')],
                    ephemeral: true
                });
            }
        } catch (e) {
            yumiLogger.error(`${MSG_ERROR} No se pudo enviar error de opciones fin de juego: ${e.message}`);
        }
    }
}


// --- Blackjack Game ---
async function playBlackjack(interaction) {
    try {
        let jugadorMano = [];
        let botMano = [];
        let baraja = [];

        function crearBaraja() { baraja = []; const p = ['♥', '♦', '♣', '♠'], v = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']; p.forEach(p => v.forEach(v => baraja.push(`${v}${p}`))); baraja.sort(() => Math.random() - 0.5); } // Shuffled
        function valorCarta(c) { const v = c.slice(0, -1); if (v === 'A') return 11; if (['J', 'Q', 'K'].includes(v)) return 10; return parseInt(v); }
        function calcularMano(mano) { let t = 0, a = 0; mano.forEach(c => { let val = valorCarta(c); t += val; if (val === 11) a++; }); while (t > 21 && a > 0) { t -= 10; a--; } return t; }
        function repartirCarta() { return baraja.pop(); } // More efficient than splice

        crearBaraja();
        jugadorMano.push(repartirCarta(), repartirCarta());
        botMano.push(repartirCarta(), repartirCarta());

        let jugadorTotal = calcularMano(jugadorMano);
        let botTotal = calcularMano(botMano); // Calculate initial bot total for potential immediate Blackjack

        const embed = new EmbedBuilder()
            .setColor(getRandomEmbedColor())
            .setTitle('🃏 Blackjack')
            .setThumbnail(IMAGES.blackjack)
            .setDescription(`**Tu mano:** ${jugadorMano.join(' ')} (${jugadorTotal})\n**Mano del bot:** ${botMano[0]} ?`);

        const botones = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId('pedir').setLabel('Pedir carta').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('plantarse').setLabel('Plantarse').setStyle(ButtonStyle.Secondary),
            );

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            await interaction.editReply({ embeds: [embed], components: [botones] });
        } else {
            await interaction.reply({ embeds: [embed], components: [botones] });
        }
        const message = await interaction.fetchReply();

        // Check for immediate Blackjacks
        if (jugadorTotal === 21 || botTotal === 21) {
            let resultText = `**Tu mano:** ${jugadorMano.join(' ')} (${jugadorTotal})\n**Mano del bot:** ${botMano.join(' ')} (${botTotal})\n\n`;
            if (jugadorTotal === 21 && botTotal === 21) resultText += "¡Doble Blackjack! Empate.";
            else if (jugadorTotal === 21) resultText += "¡Blackjack! Has ganado.";
            else resultText += "¡Blackjack del Bot! Has perdido.";

            embed.setDescription(resultText);
            await showEndGameOptions(interaction, 'blackjack', embed); // Use helper function
            return; // End game immediately
        }

        // --- Blackjack Game Collector ---
        const filter = i => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({ componentType: ComponentType.Button, filter, time: 60000 });

        collector.on('collect', async i => {
            await i.deferUpdate(); // Acknowledge button press

            if (i.customId === 'pedir') {
                jugadorMano.push(repartirCarta());
                jugadorTotal = calcularMano(jugadorMano); // Recalculate player total

                if (jugadorTotal > 21) {
                    embed.setDescription(`**Tu mano:** ${jugadorMano.join(' ')} (${jugadorTotal})\n**Mano del bot:** ${botMano.join(' ')} (${calcularMano(botMano)})\n\n¡Te has pasado! Has perdido.`);
                    collector.stop('playerBust');
                    await showEndGameOptions(i, 'blackjack', embed); // Show end options
                } else {
                    // Update embed, keep buttons active
                    embed.setDescription(`**Tu mano:** ${jugadorMano.join(' ')} (${jugadorTotal})\n**Mano del bot:** ${botMano[0]} ?`);
                    await i.editReply({ embeds: [embed], components: [botones] }); // Use editReply on the component interaction
                    // Reset collector timer on activity (optional)
                    // collector.resetTimer(); 
                }
            } else if (i.customId === 'plantarse') {
                collector.stop('playerStand'); // Stop collecting game actions

                // Bot's turn
                botTotal = calcularMano(botMano); // Ensure botTotal is current before loop
                while (botTotal < 17) {
                    botMano.push(repartirCarta());
                    botTotal = calcularMano(botMano);
                }

                // Determine winner
                let resultText = `**Tu mano:** ${jugadorMano.join(' ')} (${jugadorTotal})\n**Mano del bot:** ${botMano.join(' ')} (${botTotal})\n\n`;
                if (botTotal > 21) resultText += "¡El bot se ha pasado! Has ganado.";
                else if (jugadorTotal > botTotal) resultText += "¡Has ganado!";
                else if (jugadorTotal === botTotal) resultText += "Empate.";
                else resultText += "Has perdido.";

                embed.setDescription(resultText);
                await showEndGameOptions(i, 'blackjack', embed); // Show end options
            }
        });

        collector.on('end', (collected, reason) => {
            // Handle timeout only if game didn't end normally
            if (reason !== 'playerBust' && reason !== 'playerStand' && collected.size === 0) {
                embed.setDescription(`**Tu mano:** ${jugadorMano.join(' ')} (${jugadorTotal})\n**Mano del bot:** ${botMano[0]} ?\n\n⏱️ Se acabó el tiempo. El juego ha sido cancelado.`);
                // Use the original interaction context for timeout editReply if possible
                interaction.editReply({ embeds: [embed], components: [] }).catch(() => { });
                // No end game options on timeout cancellation
            }
            yumiLogger.info(`Blackjack collector end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });

    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error al jugar Blackjack: ${error.message}`);
        const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al jugar Blackjack.');
        await interaction.editReply({ embeds: [errorEmbed], components: [] }).catch(() => { });
    }
}


// --- Piedra, Papel o Tijera (PPT) Game ---
async function playPPT(interaction) {
    try {
        const embed = new EmbedBuilder()
            .setColor(getRandomEmbedColor())
            .setTitle('✂️ Piedra, Papel o Tijera')
            .setThumbnail(IMAGES.ppt)
            .setDescription('Elige una opción para jugar:');

        const botones = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId('piedra').setLabel('Piedra').setEmoji('🪨').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('papel').setLabel('Papel').setEmoji('📝').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('tijera').setLabel('Tijera').setEmoji('✂️').setStyle(ButtonStyle.Primary),
            );

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            await interaction.editReply({ embeds: [embed], components: [botones] });
        } else {
            await interaction.reply({ embeds: [embed], components: [botones] });
        }
        const message = await interaction.fetchReply();

        const filter = i => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({ componentType: ComponentType.Button, filter, time: 30000 }); // 30 seconds

        collector.on('collect', async i => {
            collector.stop('choiceMade'); // Stop collector once choice is made
            await i.deferUpdate(); // Acknowledge

            const opciones = ['piedra', 'papel', 'tijera'];
            const botEleccion = opciones[Math.floor(Math.random() * 3)];
            const playerEleccion = i.customId;

            let resultado;
            let emoji;
            const emojiMap = { piedra: '🪨', papel: '📝', tijera: '✂️' };

            if (playerEleccion === botEleccion) { resultado = 'Empate'; emoji = '🔄'; }
            else if ((playerEleccion === 'piedra' && botEleccion === 'tijera') ||
                (playerEleccion === 'papel' && botEleccion === 'piedra') ||
                (playerEleccion === 'tijera' && botEleccion === 'papel')) {
                resultado = '¡Has ganado!'; emoji = '🏆';
            } else {
                resultado = 'Has perdido'; emoji = '😢';
            }

            embed.setDescription(`**Tu elección:** ${playerEleccion} ${emojiMap[playerEleccion]}\n**Elección del bot:** ${botEleccion} ${emojiMap[botEleccion]}\n\n${emoji} **Resultado:** ${resultado}`);

            await showEndGameOptions(i, 'ppt', embed); // Use helper function
        });

        collector.on('end', (collected, reason) => {
            if (reason !== 'choiceMade' && collected.size === 0) {
                embed.setDescription('⏱️ Se acabó el tiempo para elegir.');
                interaction.editReply({ embeds: [embed], components: [] }).catch(() => { });
            }
            yumiLogger.info(`PPT collector end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });
    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error al jugar PPT: ${error.message}`);
        const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al jugar Piedra, Papel o Tijera.');
        await interaction.editReply({ embeds: [errorEmbed], components: [] }).catch(() => { });
    }
}

// --- Adivina el Número Game ---
async function playAdivinaNumero(interaction) {
    try {
        const numeroSecreto = Math.floor(Math.random() * 100) + 1;
        let intentos = 0;
        const maxIntentos = 7;

        const embed = new EmbedBuilder()
            .setColor(getRandomEmbedColor())
            .setTitle('🔢 Adivina el Número')
            .setThumbnail(IMAGES.adivina)
            .setDescription(`He pensado en un número entre 1 y 100.\nTienes ${maxIntentos} intentos para adivinarlo.\n\nUsa los botones de abajo.`);

        const botones = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId('adivinar-num-btn').setLabel('Hacer un intento').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('rendirse-num-btn').setLabel('Rendirse').setStyle(ButtonStyle.Danger)
            );

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            await interaction.editReply({ embeds: [embed], components: [botones] });
        } else {
            await interaction.reply({ embeds: [embed], components: [botones] });
        }
        const message = await interaction.fetchReply();

        const filter = i => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({ componentType: ComponentType.Button, filter, time: 120000 }); // 2 minutes

        collector.on('collect', async i => {
            if (i.customId === 'rendirse-num-btn') {
                collector.stop('surrender');
                await i.deferUpdate();
                embed.setDescription(`Te has rendido.\nEl número era **${numeroSecreto}**.`);
                await showEndGameOptions(i, 'adivina', embed);
                return;
            }

            if (i.customId === 'adivinar-num-btn') {
                // Show Modal
                const modal = new ModalBuilder()
                    .setCustomId(`guess-modal-${i.id}`) // Unique ID per interaction
                    .setTitle("Adivina el Número");

                const label = new LabelBuilder()
                    .setLabel("Escribe un número del 1 al 100");

                const numberInput = new TextInputBuilder()
                    .setCustomId('numero-input')
                    .setStyle(TextInputStyle.Short)
                    .setMinLength(1)
                    .setMaxLength(3)
                    .setPlaceholder("Tu intento")
                    .setRequired(true);

                modal.addLabelComponents(new ActionRowBuilder().addComponents(label, numberInput));
                await i.showModal(modal);

                // Wait for Modal submission
                const modalFilter = (modalInteraction) => modalInteraction.customId === `guess-modal-${i.id}` && modalInteraction.user.id === i.user.id;
                try {
                    const modalResponse = await i.awaitModalSubmit({ filter: modalFilter, time: 60000 }); // 60s timeout for modal
                    await modalResponse.deferUpdate(); // Acknowledge modal submission

                    const guessStr = modalResponse.fields.getTextInputValue('numero-input');
                    const guess = parseInt(guessStr);

                    intentos++;
                    let messageText = '';

                    if (isNaN(guess) || guess < 1 || guess > 100) {
                        messageText = `"${guessStr}" no es un número válido entre 1 y 100.\nIntenta de nuevo. Tienes ${maxIntentos - intentos} intentos restantes.`;
                        if (intentos >= maxIntentos) {
                            collector.stop('invalidLastAttempt');
                            messageText = `"${guessStr}" no es un número válido.\n❌ Se acabaron tus intentos.\nEl número era **${numeroSecreto}**.`;
                            embed.setDescription(messageText);
                            await showEndGameOptions(modalResponse, 'adivina', embed); // Use modal interaction here
                        } else {
                            embed.setDescription(messageText);
                            await modalResponse.editReply({ embeds: [embed], components: [botones] }); // Update after invalid modal
                        }
                    } else if (guess === numeroSecreto) {
                        collector.stop('correctGuess');
                        messageText = `🎉 ¡Felicidades! Has adivinado el número **${numeroSecreto}**.\nIntentos utilizados: ${intentos}/${maxIntentos}`;
                        embed.setDescription(messageText);
                        await showEndGameOptions(modalResponse, 'adivina', embed);
                    } else if (intentos >= maxIntentos) {
                        collector.stop('maxAttempts');
                        messageText = `Tu último intento: ${guess}\n❌ Se acabaron tus intentos.\nEl número era **${numeroSecreto}**.`;
                        embed.setDescription(messageText);
                        await showEndGameOptions(modalResponse, 'adivina', embed);
                    } else {
                        const pista = guess < numeroSecreto ? 'mayor' : 'menor';
                        messageText = `Tu intento: ${guess}\nEl número es **${pista}** que tu intento.\nTienes ${maxIntentos - intentos} intentos restantes.`;
                        embed.setDescription(messageText);
                        await modalResponse.editReply({ embeds: [embed], components: [botones] }); // Update after guess modal
                        // collector.resetTimer(); // Optional: Reset button collector timer
                    }

                } catch (err) {
                    // Modal timeout or other error
                    console.log("Modal timed out or failed:", err);
                    // No update needed if modal just times out, button collector is still active unless main time runs out
                    // If it's another error, maybe stop the game.
                    if (!(err.code === 'InteractionCollectorError')) { // If not a standard timeout
                        collector.stop('modalError');
                        embed.setDescription('Hubo un problema al procesar tu intento.');
                        await interaction.editReply({ embeds: [embed], components: [] }).catch(() => { }); // Edit original interaction reply
                    }
                }
            }
        });

        collector.on('end', (collected, reason) => {
            if (!['surrender', 'correctGuess', 'maxAttempts', 'invalidLastAttempt', 'modalError'].includes(reason) && collected.size === 0) {
                embed.setDescription(`⏱️ Se acabó el tiempo para jugar.\nEl número era **${numeroSecreto}**.`);
                interaction.editReply({ embeds: [embed], components: [] }).catch(() => { });
            }
            yumiLogger.info(`AdivinaNumero collector end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });

    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error al jugar Adivina el Número: ${error.message}`);
        const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al jugar Adivina el Número.');
        await interaction.editReply({ embeds: [errorEmbed], components: [] }).catch(() => { });
    }
}

// --- Ahorcado Game ---
async function playAhorcado(interaction) {
    try {
        const palabras = ['javascript', 'programacion', 'discord', 'moonligth', 'videojuego', 'computadora', 'internet', 'desarrollo', 'tecnologia', 'algoritmo', 'aplicacion', 'servidor', 'cliente', 'interfaz', 'codigo'];
        const palabra = palabras[Math.floor(Math.random() * palabras.length)];
        let adivinadas = Array(palabra.length).fill('_');
        let intentosFallidos = 0;
        const maxIntentos = 6; // 6 wrong guesses = 7 states (0-6)
        const letrasUsadas = new Set();

        const estados = [
            '```\n  +---+\n  |   |\n      |\n      |\n      |\n      |\n=========```', // 0
            '```\n  +---+\n  |   |\n  O   |\n      |\n      |\n      |\n=========```', // 1
            '```\n  +---+\n  |   |\n  O   |\n  |   |\n      |\n      |\n=========```', // 2
            '```\n  +---+\n  |   |\n  O   |\n /|   |\n      |\n      |\n=========```', // 3
            '```\n  +---+\n  |   |\n  O   |\n /|\\  |\n      |\n      |\n=========```', // 4
            '```\n  +---+\n  |   |\n  O   |\n /|\\  |\n /    |\n      |\n=========```', // 5
            '```\n  +---+\n  |   |\n  O   |\n /|\\  |\n / \\  |\n      |\n=========```'  // 6 - Lost
        ];

        function updateEmbedDesc() {
            return `${estados[intentosFallidos]}\n\nPalabra: \`${adivinadas.join(' ')}\`\n\nLetras usadas: ${Array.from(letrasUsadas).join(', ') || 'Ninguna'}\nIntentos restantes: ${maxIntentos - intentosFallidos}`;
        }

        const embed = new EmbedBuilder()
            .setColor(getRandomEmbedColor())
            .setTitle('📝 Ahorcado')
            .setThumbnail(IMAGES.ahorcado)
            .setDescription(updateEmbedDesc());

        const botones = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId('ahorcado-letra-btn').setLabel('Adivinar Letra').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('ahorcado-palabra-btn').setLabel('Adivinar Palabra').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('ahorcado-rendirse-btn').setLabel('Rendirse').setStyle(ButtonStyle.Danger)
            );

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            await interaction.editReply({ embeds: [embed], components: [botones] });
        } else {
            await interaction.reply({ embeds: [embed], components: [botones] });
        }
        const message = await interaction.fetchReply();

        const filter = i => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({ componentType: ComponentType.Button, filter, time: 180000 });

        collector.on('collect', async i => {
            if (i.customId === 'ahorcado-rendirse-btn') {
                collector.stop('surrender');
                await i.deferUpdate();
                embed.setDescription(`${estados[maxIntentos]}\n\nTe has rendido.\nLa palabra era: **${palabra}**`);
                await showEndGameOptions(i, 'ahorcado', embed);
                return;
            }

            let modalCustomId;
            let modalTitle;
            let inputCustomId;
            let inputLabel;
            let inputPlaceholder;
            let minLength = 1;
            let maxLength = 1;

            if (i.customId === 'ahorcado-letra-btn') {
                modalCustomId = `letra-modal-${i.id}`;
                modalTitle = "Adivinar Letra";
                inputCustomId = "letra-input";
                inputLabel = "Escribe una letra";
                inputPlaceholder = "Solo una letra";
                minLength = 1;
                maxLength = 1;
            } else if (i.customId === 'ahorcado-palabra-btn') {
                modalCustomId = `palabra-modal-${i.id}`;
                modalTitle = "Adivinar Palabra";
                inputCustomId = "palabra-input";
                inputLabel = "Escribe la palabra completa";
                inputPlaceholder = "Tu respuesta";
                minLength = palabra.length;
                maxLength = palabra.length;
            } else {
                return;
            }

            const modal = new ModalBuilder().setCustomId(modalCustomId).setTitle(modalTitle);
            const label = new LabelBuilder()
                .setLabel(inputLabel);
            const textInput = new TextInputBuilder()
                .setCustomId(inputCustomId)
                .setStyle(TextInputStyle.Short)
                .setMinLength(minLength)
                .setMaxLength(maxLength)
                .setPlaceholder(inputPlaceholder)
                .setRequired(true);
            modal.addLabelComponents(new ActionRowBuilder().addComponents(label, textInput));
            await i.showModal(modal);


            const modalFilter = (modalInteraction) => modalInteraction.customId === modalCustomId && modalInteraction.user.id === i.user.id;
            try {
                const modalResponse = await i.awaitModalSubmit({ filter: modalFilter, time: 60000 });
                await modalResponse.deferUpdate();

                const inputText = modalResponse.fields.getTextInputValue(inputCustomId).toLowerCase();


                if (i.customId === 'ahorcado-letra-btn') {
                    const letra = inputText;

                    if (!/^[a-z]$/.test(letra)) {
                        embed.setDescription(`${updateEmbedDesc()}\n\n*Entrada inválida. Debes ingresar una sola letra.*`);
                        await modalResponse.editReply({ embeds: [embed], components: [botones] });
                        return;
                    }
                    if (letrasUsadas.has(letra)) {
                        embed.setDescription(`${updateEmbedDesc()}\n\n*Ya has usado la letra "${letra}".*`);
                        await modalResponse.editReply({ embeds: [embed], components: [botones] });
                        return;
                    }

                    letrasUsadas.add(letra);
                    let acierto = false;
                    for (let j = 0; j < palabra.length; j++) {
                        if (palabra[j] === letra) {
                            adivinadas[j] = letra;
                            acierto = true;
                        }
                    }

                    if (!acierto) {
                        intentosFallidos++;
                    }
                } else if (i.customId === 'ahorcado-palabra-btn') {
                    const palabraAdivinada = inputText;
                    if (palabraAdivinada === palabra) {

                        collector.stop('correctWord');
                        adivinadas = palabra.split('');
                        embed.setDescription(`${estados[intentosFallidos]}\n\n¡Felicidades! Has adivinado la palabra: **${palabra}**`);
                        await showEndGameOptions(modalResponse, 'ahorcado', embed);
                        return;
                    } else {

                        collector.stop('incorrectWord');
                        intentosFallidos = maxIntentos;
                        embed.setDescription(`${estados[intentosFallidos]}\n\nIncorrecto. La palabra era: **${palabra}**`);
                        await showEndGameOptions(modalResponse, 'ahorcado', embed);
                        return;
                    }
                }


                if (!adivinadas.includes('_')) {

                    collector.stop('allLettersGuessed');
                    embed.setDescription(`${estados[intentosFallidos]}\n\n¡Felicidades! Has adivinado la palabra: **${palabra}**`);
                    await showEndGameOptions(modalResponse, 'ahorcado', embed);
                } else if (intentosFallidos >= maxIntentos) {

                    collector.stop('noMoreAttempts');
                    embed.setDescription(`${estados[maxIntentos]}\n\n¡Has perdido! La palabra era: **${palabra}**`);
                    await showEndGameOptions(modalResponse, 'ahorcado', embed);
                } else {

                    embed.setDescription(updateEmbedDesc());
                    await modalResponse.editReply({ embeds: [embed], components: [botones] });

                }

            } catch (err) {
                console.log("Hangman Modal timed out or failed:", err);
                if (!(err.code === 'InteractionCollectorError')) { // If not a standard timeout
                    collector.stop('modalError');
                    embed.setDescription(updateEmbedDesc() + '\n\n*Hubo un problema al procesar tu intento.*');
                    await interaction.editReply({ embeds: [embed], components: [] }).catch(() => { });
                }
            }
        });

        collector.on('end', (collected, reason) => {
            if (!['surrender', 'correctWord', 'incorrectWord', 'allLettersGuessed', 'noMoreAttempts', 'modalError'].includes(reason) && collected.size === 0) {
                embed.setDescription(`${estados[intentosFallidos]}\n\n⏱️ Se acabó el tiempo para jugar.\nLa palabra era: **${palabra}**.`);
                interaction.editReply({ embeds: [embed], components: [] }).catch(() => { });
            }
            yumiLogger.info(`Ahorcado collector end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });

    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error al jugar Ahorcado: ${error.message}`);
        const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al jugar al Ahorcado.');
        await interaction.editReply({ embeds: [errorEmbed], components: [] }).catch(() => { });
    }
}



async function playTrivia(interaction) {
    try {
        const preguntas = [
            { id: 1, pregunta: "¿Cuál es el planeta más grande del sistema solar?", opciones: ["Tierra", "Júpiter", "Saturno", "Marte"], respuesta: 1 },
            { id: 2, pregunta: "¿Quién escribió 'Don Quijote de la Mancha'?", opciones: ["Federico García Lorca", "Miguel de Cervantes", "Gabriel García Márquez", "Pablo Neruda"], respuesta: 1 },
            { id: 3, pregunta: "¿Cuál es el océano más grande del mundo?", opciones: ["Atlántico", "Índico", "Pacífico", "Ártico"], respuesta: 2 },
            { id: 4, pregunta: "¿Cuál es el símbolo químico del sodio?", opciones: ["Na", "So", "S", "Sd"], respuesta: 0 },
            { id: 5, pregunta: "¿Quién pintó 'La noche estrellada'?", opciones: ["Van Gogh", "Picasso", "Dalí", "Monet"], respuesta: 0 },
            { id: 6, pregunta: "¿Cuántos planetas hay en el sistema solar?", opciones: ["7", "8", "9", "10"], respuesta: 1 },
            { id: 7, pregunta: "¿Qué animal pone huevos y tiene pico pero no vuela?", opciones: ["Gallina", "Pingüino", "Ornitorrinco", "Murciélago"], respuesta: 2 },
            { id: 8, pregunta: "¿En qué país se encuentra el Machu Picchu?", opciones: ["México", "Perú", "Chile", "Colombia"], respuesta: 1 },
            { id: 9, pregunta: "¿Qué gas usan los globos para flotar?", opciones: ["Oxígeno", "Helio", "Nitrógeno", "Hidrógeno"], respuesta: 1 },
            { id: 10, pregunta: "¿Quién descubrió la penicilina?", opciones: ["Louis Pasteur", "Marie Curie", "Alexander Fleming", "Isaac Newton"], respuesta: 2 },
            { id: 11, pregunta: "¿Cuál es la capital de Japón?", opciones: ["Tokio", "Kioto", "Osaka", "Hiroshima"], respuesta: 0 },
            { id: 12, pregunta: "¿Qué instrumento tiene teclas negras y blancas?", opciones: ["Violín", "Guitarra", "Piano", "Flauta"], respuesta: 2 },
            { id: 13, pregunta: "¿Cuál es el idioma más hablado en el mundo?", opciones: ["Español", "Chino Mandarín", "Inglés", "Árabe"], respuesta: 1 },
            { id: 14, pregunta: "¿En qué año llegó el hombre a la luna?", opciones: ["1965", "1969", "1971", "1975"], respuesta: 1 },
            { id: 15, pregunta: "¿Qué animal es conocido por su memoria?", opciones: ["Perro", "Elefante", "Gato", "Caballo"], respuesta: 1 },
            { id: 16, pregunta: "¿Qué órgano del cuerpo humano bombea sangre?", opciones: ["Pulmón", "Corazón", "Hígado", "Cerebro"], respuesta: 1 },
            { id: 17, pregunta: "¿Cuál es la moneda de Reino Unido?", opciones: ["Euro", "Libra esterlina", "Dólar", "Franco"], respuesta: 1 },
            { id: 18, pregunta: "¿Quién escribió 'Romeo y Julieta'?", opciones: ["Cervantes", "Shakespeare", "Goethe", "Neruda"], respuesta: 1 },
            { id: 19, pregunta: "¿Cuál es el país con más población?", opciones: ["India", "EE.UU.", "China", "Brasil"], respuesta: 2 },
            { id: 20, pregunta: "¿Cuál es el metal más valioso?", opciones: ["Oro", "Plata", "Platino", "Cobre"], respuesta: 0 },
            { id: 21, pregunta: "¿Qué planeta es conocido como el Planeta Rojo?", opciones: ["Venus", "Júpiter", "Saturno", "Marte"], respuesta: 3 },
            { id: 22, pregunta: "¿Cuál es el río más largo del mundo?", opciones: ["Amazonas", "Nilo", "Yangtsé", "Mississippi"], respuesta: 0 },
            { id: 23, pregunta: "¿Cuántos colores tiene el arcoíris?", opciones: ["6", "7", "8", "5"], respuesta: 1 },
            { id: 24, pregunta: "¿Qué gas respiramos principalmente?", opciones: ["Oxígeno", "Nitrógeno", "Dióxido de carbono", "Hidrógeno"], respuesta: 1 },
            { id: 25, pregunta: "¿Qué continente es el más grande?", opciones: ["África", "Asia", "América", "Europa"], respuesta: 1 },
            { id: 26, pregunta: "¿Cuál es el hueso más largo del cuerpo?", opciones: ["Fémur", "Tibia", "Húmero", "Peroné"], respuesta: 0 },
            { id: 27, pregunta: "¿Qué número romano representa 50?", opciones: ["L", "X", "C", "V"], respuesta: 0 },
            { id: 28, pregunta: "¿Qué planeta tiene anillos visibles?", opciones: ["Marte", "Urano", "Júpiter", "Saturno"], respuesta: 3 },
            { id: 29, pregunta: "¿Qué animal tiene una joroba?", opciones: ["Vaca", "Caballo", "Camello", "Cebra"], respuesta: 2 },
            { id: 30, pregunta: "¿Cuál es la capital de Alemania?", opciones: ["Hamburgo", "Berlín", "Múnich", "Frankfurt"], respuesta: 1 },
            { id: 31, pregunta: "¿Qué país es famoso por la Torre Eiffel?", opciones: ["Italia", "España", "Francia", "Alemania"], respuesta: 2 },
            { id: 32, pregunta: "¿Qué célula transporta oxígeno en la sangre?", opciones: ["Plaquetas", "Glóbulos rojos", "Neutrófilos", "Linfocitos"], respuesta: 1 },
            { id: 33, pregunta: "¿Cuál es el segundo planeta del sistema solar?", opciones: ["Venus", "Marte", "Mercurio", "Tierra"], respuesta: 0 },
            { id: 34, pregunta: "¿En qué continente está Egipto?", opciones: ["Asia", "Europa", "África", "Oceanía"], respuesta: 2 },
            { id: 35, pregunta: "¿Cuál es el símbolo químico del oxígeno?", opciones: ["O", "Ox", "O2", "Og"], respuesta: 0 },
            { id: 36, pregunta: "¿Qué órgano produce la insulina?", opciones: ["Hígado", "Páncreas", "Riñón", "Estómago"], respuesta: 1 },
            { id: 37, pregunta: "¿Qué instrumento mide la temperatura?", opciones: ["Altímetro", "Barómetro", "Termómetro", "Higrómetro"], respuesta: 2 },
            { id: 38, pregunta: "¿Qué parte de la planta absorbe agua?", opciones: ["Hojas", "Tallo", "Raíz", "Flor"], respuesta: 2 },
            { id: 39, pregunta: "¿Qué tipo de animal es un delfín?", opciones: ["Pez", "Mamífero", "Reptil", "Anfibio"], respuesta: 1 },
            { id: 40, pregunta: "¿Cuál es el país más pequeño del mundo?", opciones: ["Mónaco", "Nauru", "San Marino", "Vaticano"], respuesta: 3 },
            { id: 41, pregunta: "¿Cuántos días tiene un año bisiesto?", opciones: ["365", "366", "364", "360"], respuesta: 1 },
            { id: 42, pregunta: "¿Qué órgano filtra la sangre?", opciones: ["Corazón", "Hígado", "Riñón", "Pulmón"], respuesta: 2 },
            { id: 43, pregunta: "¿Qué país inventó la pólvora?", opciones: ["India", "China", "Egipto", "Japón"], respuesta: 1 },
            { id: 44, pregunta: "¿En qué país está el Taj Mahal?", opciones: ["India", "Pakistán", "Irán", "Nepal"], respuesta: 0 },
            { id: 45, pregunta: "¿Qué forma tiene una pelota de fútbol?", opciones: ["Esfera", "Cubo", "Cilindro", "Óvalo"], respuesta: 0 },
            { id: 46, pregunta: "¿Cuál es la capital de México?", opciones: ["Guadalajara", "Monterrey", "Ciudad de México", "Puebla"], respuesta: 2 },
            { id: 47, pregunta: "¿Qué animal es conocido por su caparazón?", opciones: ["Caracol", "Cangrejo", "Tortuga", "Armadillo"], respuesta: 2 },
            { id: 48, pregunta: "¿Qué país ganó el Mundial de 2018?", opciones: ["Brasil", "Alemania", "Francia", "Argentina"], respuesta: 2 },
            { id: 49, pregunta: "¿Qué instrumento tiene cuerdas?", opciones: ["Flauta", "Guitarra", "Trombón", "Xilófono"], respuesta: 1 },
            { id: 50, pregunta: "¿Cuál es el continente más frío?", opciones: ["África", "Antártida", "Europa", "América"], respuesta: 1 }
        ];



        if (!interaction.user.usedTriviaQuestions) {
            interaction.user.usedTriviaQuestions = new Set();
        }

        const disponibles = preguntas.filter(p => !interaction.user.usedTriviaQuestions.has(p.id));
        if (disponibles.length === 0) {
            return interaction.reply({ content: "🎉 ¡Ya respondiste todas las preguntas disponibles!", ephemeral: true });
        }

        const preguntaRandom = disponibles[Math.floor(Math.random() * disponibles.length)];
        interaction.user.usedTriviaQuestions.add(preguntaRandom.id);

        const embed = new EmbedBuilder()
            .setColor(getRandomEmbedColor())
            .setTitle('❓ Trivia')
            .setThumbnail(IMAGES.trivia)
            .setDescription(`**Pregunta:** ${preguntaRandom.pregunta}\n\nSelecciona la respuesta correcta:`);

        const createTriviaButtons = (disabled = false, userSelection = null) => {
            return new ActionRowBuilder()
                .addComponents(
                    preguntaRandom.opciones.map((opcion, index) => {
                        let style = ButtonStyle.Primary;
                        if (disabled) {
                            if (index === preguntaRandom.respuesta) {
                                style = ButtonStyle.Success;
                            } else if (index === userSelection) {
                                style = ButtonStyle.Danger;
                            } else {
                                style = ButtonStyle.Secondary;
                            }
                        }
                        return new ButtonBuilder()
                            .setCustomId(`opcion-${index}`)
                            .setLabel(opcion)
                            .setStyle(style)
                            .setDisabled(disabled);
                    })
                );
        };

        const botones = createTriviaButtons(false);

        if (interaction.isButton() || interaction.isStringSelectMenu()) {
            await interaction.editReply({ embeds: [embed], components: [botones] });
        } else {
            await interaction.reply({ embeds: [embed], components: [botones] });
        }
        const message = await interaction.fetchReply();

        const filter = i => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({ componentType: ComponentType.Button, filter, time: 30000 });

        collector.on('collect', async i => {
            collector.stop('answered');
            await i.deferUpdate();

            const seleccion = parseInt(i.customId.split('-')[1]);
            const esCorrecto = seleccion === preguntaRandom.respuesta;

            let resultText = `**Pregunta:** ${preguntaRandom.pregunta}\n\n`;
            if (esCorrecto) {
                resultText += `✅ ¡Correcto! La respuesta es: **${preguntaRandom.opciones[preguntaRandom.respuesta]}**`;
            } else {
                resultText += `❌ Incorrecto. Tu respuesta: ${preguntaRandom.opciones[seleccion]}\nLa respuesta correcta es: **${preguntaRandom.opciones[preguntaRandom.respuesta]}**`;
            }
            embed.setDescription(resultText);

            const finalBotones = createTriviaButtons(true, seleccion);
            await i.editReply({ embeds: [embed], components: [finalBotones] });

            await showEndGameOptions(i, 'trivia', embed);
        });

        collector.on('end', (collected, reason) => {
            if (reason !== 'answered' && collected.size === 0) {
                embed.setDescription(`**Pregunta:** ${preguntaRandom.pregunta}\n\n⏱️ Se acabó el tiempo. La respuesta correcta era: **${preguntaRandom.opciones[preguntaRandom.respuesta]}**`);
                const finalBotones = createTriviaButtons(true, null);
                interaction.editReply({ embeds: [embed], components: [finalBotones] }).catch(() => { });
            }
            yumiLogger.info(`Trivia collector end. Reason: ${reason || 'timeout'}, collected: ${collected.size}`);
        });

    } catch (error) {
        yumiLogger.error(`${MSG_ERROR} Error al jugar Trivia: ${error.message}`);
        const errorEmbed = buildErrorEmbed('❌ Error', 'Hubo un error al jugar a Trivia.');
        await interaction.editReply({ embeds: [errorEmbed], components: [] }).catch(() => { });
    }
}