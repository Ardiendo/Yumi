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
        logger.error('❌ Error al actualizar los comandos de la aplicación (/):', error);
        if (error instanceof DiscordAPIError) {
            logger.error(`❌ Detalles del error de la API de Discord: Código ${error.code}, Método: ${error.method}, Ruta: ${error.path}, Mensaje: ${error.message}`);
        }

        
        try {
          await sendLogEmbed(client, '❌ Error al Registrar/Eliminar Comandos', `Error: <span class="math-inline">\{error\.message\}\\n</span>{error.stack || 'No stack trace available'}`, Colors.Red);
        } catch (logError) {
          logger.error("❌ Error al enviar el log de error sobre el registro/eliminación de comandos:", logError);
        }
    }
}