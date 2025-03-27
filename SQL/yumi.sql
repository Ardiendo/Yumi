-- Tabla para almacenar información sobre los servidores
CREATE TABLE IF NOT EXISTS servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL UNIQUE,
    suggestion_channel_id TEXT,
    logs_channel_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla para almacenar información sobre los usuarios
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL UNIQUE,
    username TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla para almacenar las sugerencias
CREATE TABLE IF NOT EXISTS suggestions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    suggestion TEXT NOT NULL,
    message_id TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guild_id) REFERENCES servers(guild_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Tabla para almacenar configuraciones específicas de cada servidor
CREATE TABLE IF NOT EXISTS server_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL UNIQUE,
    suggestion_channel_id TEXT,
    logs_channel_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guild_id) REFERENCES servers(guild_id)
);

-- Índices para mejorar el rendimiento de las consultas
CREATE INDEX IF NOT EXISTS idx_suggestions_guild_id ON suggestions (guild_id);
CREATE INDEX IF NOT EXISTS idx_suggestions_user_id ON suggestions (user_id);
CREATE INDEX IF NOT EXISTS idx_users_user_id ON users (user_id);
CREATE INDEX IF NOT EXISTS idx_servers_guild_id ON servers (guild_id);