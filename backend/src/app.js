// Configura Express: middlewares, rutas y manejo central de errores
const express = require('express');
const cors = require('cors');
const { autenticar, permitir } = require('./auth');

const app = express();
// CORS: permite que el frontend (puerto 4200) llame a la API
app.use(cors({ origin: 'http://localhost:4200' }));
// Convierte el cuerpo JSON en req.body
app.use(express.json());
// Si llega un POST sin cuerpo, evita que req.body sea undefined
app.use((req, res, next) => {
  req.body = req.body || {};
  next();
});

// El login es la única ruta sin autenticación
app.use('/api/auth', require('./routes/auth'));
// Las demás exigen sesión; usuarios, además, rol administrador
app.use('/api/usuarios', autenticar, permitir('ADMINISTRADOR'), require('./routes/usuarios'));
app.use('/api/equipos', autenticar, require('./routes/equipos'));
app.use('/api/solicitudes', autenticar, require('./routes/solicitudes'));
app.use('/api/prestamos', autenticar, require('./routes/prestamos'));

// Ninguna ruta coincidió: 404
app.use((req, res) => res.status(404).json({ mensaje: 'Ruta no encontrada' }));

// Todo error lanzado en una ruta termina aquí
app.use((err, req, res, next) => {
  // La base rechazó un valor UNIQUE repetido
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ mensaje: 'Ese correo o código ya está registrado' });
  }
  // Los errores 500 se registran sin mostrar detalles al usuario
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ mensaje: status === 500 ? 'Error interno del servidor' : err.message });
});

module.exports = app;
