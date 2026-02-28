-- Tabla para almacenar información sobre los servidores de Discord
CREATE TABLE IF NOT EXISTS servers (
    id INT AUTO_INCREMENT PRIMARY KEY,                  -- ID interno incremental
    guild_id VARCHAR(32) NOT NULL UNIQUE,               -- ID del servidor de Discord, único
    suggestion_channel_id VARCHAR(32),                  -- Canal de sugerencias
    logs_channel_id VARCHAR(32),                        -- Canal de logs
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP        -- Fecha de creación del registro
);

-- Tabla para almacenar información sobre los usuarios
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(32) NOT NULL UNIQUE,
    username VARCHAR(100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla para almacenar las sugerencias
CREATE TABLE IF NOT EXISTS suggestions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guild_id VARCHAR(32) NOT NULL,
    user_id VARCHAR(32) NOT NULL,
    suggestion TEXT NOT NULL,
    message_id VARCHAR(32),
    status ENUM('pending','approved','rejected') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guild_id) REFERENCES servers(guild_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Tabla para almacenar configuraciones específicas de cada servidor
CREATE TABLE IF NOT EXISTS server_config (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guild_id VARCHAR(32) NOT NULL UNIQUE,
    suggestion_channel_id VARCHAR(32),
    logs_channel_id VARCHAR(32),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guild_id) REFERENCES servers(guild_id)
);

-- Índices para mejorar el rendimiento de las consultas
CREATE INDEX idx_suggestions_guild_id ON suggestions (guild_id);
CREATE INDEX idx_suggestions_user_id ON suggestions (user_id);
CREATE INDEX idx_users_user_id ON users (user_id);
CREATE INDEX idx_servers_guild_id ON servers (guild_id);