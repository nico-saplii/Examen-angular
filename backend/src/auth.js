// Middlewares de autenticación (quién eres) y autorización (qué puedes hacer)
const jwt = require('jsonwebtoken');
const pool = require('./db');
const { ErrorHttp } = require('./http');

async function autenticar(req, res, next) {
  // El token llega en la cabecera: Authorization: Bearer <token>
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  let datos;
  try {
    // Comprueba la firma y que no haya vencido
    datos = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ErrorHttp(401, 'Debes iniciar sesión');
  }
  // Se consulta la base: un usuario desactivado pierde el acceso de inmediato
  const [[usuario]] = await pool.query(
    'SELECT id, nombre, correo, rol, estado FROM usuarios WHERE id = ?',
    [datos.id],
  );
  if (!usuario || usuario.estado !== 'ACTIVO') throw new ErrorHttp(401, 'Usuario no habilitado');
  // Las rutas saben quién hace la petición gracias a req.usuario
  req.usuario = usuario;
  next();
}

// Autorización: solo deja pasar a los roles indicados
const permitir = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario.rol)) {
    throw new ErrorHttp(403, 'Tu rol no permite esta operación');
  }
  next();
};

module.exports = { autenticar, permitir };
