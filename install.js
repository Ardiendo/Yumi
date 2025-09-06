#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log(`
🌸 Yumi Bot v1.5.0 - Instalador
================================

¡Bienvenido al instalador de Yumi Bot! Este script te ayudará a configurar
tu bot Discord con todas las nuevas características de la versión 1.5.0.

Nuevas características incluidas:
• 🌤️ Sistema de Clima
• 📊 Encuestas Interactivas  
• 🌐 Traducción Multiidioma
• 💰 Sistema de Economía
• 😂 Generador de Memes
• 🎵 Sistema de Música
• 📊 Sistema de Niveles
• 🎮 Minijuegos Mejorados

`);

async function question(prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, resolve);
    });
}

async function main() {
    try {
        console.log('📋 Configuración del Bot Discord\n');
        
        const token = await question('🔑 Token de Discord: ');
        const clientId = await question('🆔 Client ID: ');
        const developerId = await question('👤 Developer ID (tu ID de Discord): ');
        
        console.log('\n🗄️ Configuración de Base de Datos\n');
        
        const mongodbUri = await question('🔗 MongoDB URI (opcional, presiona Enter para usar localhost): ') || 'mongodb://localhost:27017/yumi';
        
        console.log('\n🌐 APIs Externas (Opcionales)\n');
        console.log('Estas APIs son opcionales pero añaden funcionalidad extra:');
        
        const openweatherKey = await question('🌤️ OpenWeather API Key (opcional): ');
        const youtubeKey = await question('🎵 YouTube API Key (opcional): ');
        
        console.log('\n📝 Configuración de Logs (Opcional)\n');
        
        const logServerId = await question('🏠 Server ID para logs (opcional): ');
        const logChannelId = await question('📺 Channel ID para logs (opcional): ');
        
        // Crear archivo .env
        const envContent = `# Configuración del Bot Discord
DISCORD_TOKEN=${token}
CLIENT_ID=${clientId}
DEVELOPER_ID=${developerId}

# Configuración de Base de Datos
MONGODB_URI=${mongodbUri}

# APIs Externas (Opcionales)
${openweatherKey ? `OPENWEATHER_API_KEY=${openweatherKey}` : '# OPENWEATHER_API_KEY=tu_api_key_aqui'}
${youtubeKey ? `YOUTUBE_API_KEY=${youtubeKey}` : '# YOUTUBE_API_KEY=tu_api_key_aqui'}

# Configuración de Logs (Opcional)
${logServerId ? `LOG_SERVER_ID=${logServerId}` : '# LOG_SERVER_ID=tu_server_id_aqui'}
${logChannelId ? `LOG_CHANNEL_ID=${logChannelId}` : '# LOG_CHANNEL_ID=tu_channel_id_aqui'}
`;

        fs.writeFileSync('.env', envContent);
        console.log('\n✅ Archivo .env creado exitosamente!');
        
        // Crear directorio de logs si no existe
        if (!fs.existsSync('src/logs')) {
            fs.mkdirSync('src/logs', { recursive: true });
            console.log('✅ Directorio de logs creado');
        }
        
        // Crear directorio de data si no existe
        if (!fs.existsSync('src/data')) {
            fs.mkdirSync('src/data', { recursive: true });
            console.log('✅ Directorio de data creado');
        }
        
        console.log(`
🎉 ¡Instalación Completada!

📁 Archivos creados:
• .env - Configuración del bot
• src/logs/ - Directorio para logs
• src/data/ - Directorio para datos

🚀 Para iniciar el bot:
1. Asegúrate de tener Node.js v18+ instalado
2. Ejecuta: npm install
3. Ejecuta: node src/Yumi.js

📚 Documentación:
• README.md - Guía completa
• CHANGELOG.md - Lista de cambios
• src/config.example.js - Configuración de ejemplo

🆘 Soporte:
• Servidor de Discord: https://discord.gg/vZyQ3u5re2
• GitHub: https://github.com/Ardiendo/Yumi1.5x

¡Disfruta de tu nuevo bot Yumi v1.5.0! 🌸
        `);
        
    } catch (error) {
        console.error('❌ Error durante la instalación:', error.message);
    } finally {
        rl.close();
    }
}

main();