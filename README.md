# Yumi1.5x

# 🌸 Yumi Bot - Tu Asistente Multifuncional de Discord

[![Discord.js Version](https://img.shields.io/badge/discord.js-v14-blue.svg?logo=discord&logoColor=white)](https://discord.js.org/#/)
[![Node.js Version](https://img.shields.io/badge/node.js-v18+-green.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-brightgreen.svg)](LICENSE)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://github.com/Ardiendo/Yumi1.5x/graphs/commit-activity) [![GitHub Issues](https://img.shields.io/github/issues/Ardiendo/Yumi1.5x.svg)](https://github.com/Ardiendo/Yumi1.5x/issues) [![GitHub Pull Requests](https://img.shields.io/github/issues-pr/Ardiendo/Yumi1.5x.svg)](https://github.com/Ardiendo/Yumi1.5x/pulls)

¡Yumi es un bot de Discord versátil y en constante evolución, diseñado para mejorar tu experiencia en el servidor! Con una amplia gama de comandos, desde moderación hasta información útil, Yumi está aquí para ayudarte a administrar tu comunidad y mantener a tus miembros entretenidos. Yumi está construida con Node.js y Discord.js v14, y utiliza MongoDB para el almacenamiento de datos (opcional).

## 🆕 Nuevas Características v1.5.0

* **🌤️ Sistema de Clima:** Comando `/clima` para obtener información meteorológica en tiempo real
* **📊 Encuestas Interactivas:** Sistema completo de encuestas con `/encuesta` (rápidas y personalizadas)
* **🌐 Traducción:** Comando `/traducir` para traducir texto a más de 40 idiomas
* **💰 Economía Virtual:** Sistema completo de economía con `/economia` (monedas, banco, trabajo, tienda)
* **😂 Generador de Memes:** Comando `/meme` con categorías y memes aleatorios
* **🎵 Sistema de Música:** Comando `/musica` para reproducir música en canales de voz
* **📊 Sistema de Niveles:** Comando `/nivel` con XP, rangos y logros automáticos
* **🎮 Minijuegos Mejorados:** Más juegos y mejor interfaz en `/minijuegos`
* **🛠️ Optimizaciones:** Mejor rendimiento, manejo de errores y estabilidad

## ✨ Características Principales

* **🛡️ Moderación Poderosa:** Comandos como `/ban`, `/kick`, `/mute`, `/unmute`, `/warn`, `/warnings`, y `/clear` para mantener tu servidor seguro. Incluye un sistema de advertencias completo.
* **ℹ️ Información Útil:** Comandos como `/serverinfo`, `/userinfo`, `/roleinfo`, `/infyumi`, `/avatar` y `/help` proporcionan información detallada sobre el servidor, usuarios, roles, y el propio bot.
* **❓ Ayuda Interactiva:** `/help` ofrece una lista completa de comandos con descripciones, categorías, paginación y un menú desplegable interactivo.
* **⚙️ Configuración Avanzada (Privada):** `/priv` (solo para el desarrollador) permite controlar el bot: reinicio, apagado, actualización de comandos, e información del sistema.
* **📝 Sistema de Logs Completo:** Registra *todas* las acciones importantes en un canal de registro, facilitando la depuración.
* **🚀 Actualizaciones Constantes:** Nuevas características y mejoras añadidas regularmente.
* **🎨 Diseño Personalizable:** Colores de embeds, textos, e imágenes configurables a través de `config.js`.
* **🌐 Código Abierto y Modular:** Arquitectura modular para facilitar la contribución y personalización.
* **🗂️ Sistema de Tickets (Opcional):** Funcionalidad de sistema de tickets (requiere configuración adicional).

## 🚀 Comandos

Usa `/help` en Discord para una lista completa y actualizada. Aquí hay un resumen:

### 🛡️ Moderación

* `/ban`, `/kick`, `/mute`, `/unmute`, `/clear`
* `/warn`, `/warnings`, `/unwarn`
* `/configembed` (para embeds personalizados)
* `/reglas`, `/reglasen` (muestra reglas desde un embed configurable)

### ℹ️ Información

* `/serverinfo`, `/userinfo`, `/roleinfo`, `/infyumi`, `/avatar`
* `/help`, `/svrolelist`

### 🆕 Nuevas Características v1.5.0

* `/clima` - Información meteorológica en tiempo real
* `/encuesta` - Sistema de encuestas interactivas
* `/traducir` - Traducción a múltiples idiomas
* `/economia` - Sistema de economía virtual completo
* `/meme` - Generador de memes aleatorios
* `/musica` - Sistema de música para servidores
* `/nivel` - Sistema de niveles y experiencia

### 🎮 Entretenimiento

* `/minijuegos` - Juegos interactivos (Blackjack, PPT, Ahorcado, Trivia, etc.)
* `/afk` - Sistema de estado AFK mejorado

### 🔧 Utilidad

* `/ping`, `/invite`
* `/sugerencias` - Sistema de sugerencias del servidor

### ⚙️ Configuración (Solo Desarrollador)

* `/priv` (panel de control privado)

## ⚙️ Instalación y Configuración

1. **Requisitos Previos:**
    * Node.js (v18 o superior)
    * npm (Node Package Manager)
    * Una cuenta de Discord y un token de bot
    * (Opcional) MongoDB (para funciones como las advertencias)

2. **Clonar el Repositorio:**

    ```bash
    git clone https://github.com/Ardiendo/Yumi1.4x.git
    cd Yumi1.4x
    ```

3. **Instalar Dependencias:**

    ```bash
    npm install
    ```

4. **Configurar el Bot:**
    * Crea un archivo `.env` en la raíz del proyecto (¡nunca lo subas a un repositorio público!).
    * Añade las siguientes variables de entorno en `.env` (reemplaza los valores de ejemplo):

        ```
        DISCORD_TOKEN=TuTokenDeDiscordAqui
        DEVELOPER_ID=TuIDDeDiscordAqui
        DATABASE_URI=tu_uri_de_mongodb_aqui  # Solo si usas MongoDB
        ```

    * Copia `config.js.example` a `config.js` y edítalo. Ajusta *todos* los valores:
        * `bot.developerId`: Tu ID de Discord.
        * `links.invite`: El enlace de invitación de *tu* bot (reemplaza `YOUR_BOT_ID`).
        * `logging.logServerId` y `logging.logChannelId`.
        * `database.uri`: Si usas MongoDB.
        * `images`: URLs de las imágenes.

5. **Ejecutar el Bot:**

    ```bash
    node Yumi.js  # O el nombre de tu archivo principal
    ```

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas! Abre un *issue* o envía un *pull request*.

## 📝 Licencia

Este proyecto está bajo la Licencia MIT. Consulta el archivo `LICENSE`.

## ❓ Soporte

Únete a nuestro servidor de soporte: [Enlace al servidor de soporte](https://discord.gg/vZyQ3u5re2)

---

**Notas Importantes:**

* **Reemplaza los placeholders:** Reemplaza `YOUR_BOT_ID`, URLs de imágenes, IDs de servidor/canal, etc.
* **Seguridad:** *Nunca* compartas tu token de bot públicamente. Usa variables de entorno (`.env`).
* **Permisos:** Asegúrate de que el bot tenga los permisos necesarios.
* **Actualizaciones:** Mantén tu bot actualizado.