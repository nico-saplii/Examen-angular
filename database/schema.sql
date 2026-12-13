-- LabBook IPVG: modelo de datos
-- Crea la base solo si no existe; utf8mb4 permite tildes y ñ
CREATE DATABASE IF NOT EXISTS labbook CHARACTER SET utf8mb4;
-- Las tablas siguientes se crean dentro de esta base
USE labbook;

-- Personas que usan el sistema; el rol define qué pueden hacer
CREATE TABLE usuarios (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(100) NOT NULL,
  correo    VARCHAR(120) NOT NULL UNIQUE,
  password  VARCHAR(255) NOT NULL,  -- se guarda el hash, nunca la clave
  rol       ENUM('SOLICITANTE','ENCARGADO','ADMINISTRADOR') NOT NULL,
  estado    ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO'
);

-- Recursos que se prestan; cada uno tiene un encargado (RN02)
CREATE TABLE equipos (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  nombre           VARCHAR(100) NOT NULL,
  descripcion      VARCHAR(255) NOT NULL,
  categoria        VARCHAR(60)  NOT NULL,
  codigoInventario VARCHAR(40)  NOT NULL UNIQUE,
  estado           ENUM('DISPONIBLE','RESERVADO','PRESTADO','INACTIVO')
                   NOT NULL DEFAULT 'DISPONIBLE',
  fechaRegistro    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  encargadoId      INT NOT NULL,
  FOREIGN KEY (encargadoId) REFERENCES usuarios(id)
);

-- Peticiones de préstamo: un equipo puede recibir varias (RN06)
CREATE TABLE solicitudes_prestamo (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  equipoId                INT NOT NULL,
  solicitanteId           INT NOT NULL,
  motivo                  VARCHAR(255) NOT NULL,
  fechaSolicitud          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fechaDevolucionEstimada DATE NOT NULL,
  estado                  ENUM('PENDIENTE','APROBADA','RECHAZADA','CANCELADA')
                          NOT NULL DEFAULT 'PENDIENTE',
  FOREIGN KEY (equipoId)      REFERENCES equipos(id),
  FOREIGN KEY (solicitanteId) REFERENCES usuarios(id)
);

-- Préstamo real: nace al aprobar una solicitud (RN11)
CREATE TABLE prestamos (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  equipoId            INT NOT NULL,
  solicitudId         INT NOT NULL UNIQUE,  -- una solicitud genera un solo préstamo
  encargadoId         INT NOT NULL,
  solicitanteId       INT NOT NULL,
  fechaRetiro         DATETIME NULL,        -- se llena al confirmar el retiro
  fechaDevolucionReal DATETIME NULL,        -- se llena al devolver
  estado              ENUM('PENDIENTE_RETIRO','EN_CURSO','DEVUELTO')
                      NOT NULL DEFAULT 'PENDIENTE_RETIRO',
  FOREIGN KEY (equipoId)      REFERENCES equipos(id),
  FOREIGN KEY (solicitudId)   REFERENCES solicitudes_prestamo(id),
  FOREIGN KEY (encargadoId)   REFERENCES usuarios(id),
  FOREIGN KEY (solicitanteId) REFERENCES usuarios(id)
);
