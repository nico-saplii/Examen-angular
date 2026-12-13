// CRUD de usuarios (solo ADMINISTRADOR, se controla en app.js)
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { ErrorHttp, texto, id } = require('../http');

// Valores permitidos
const ROLES = ['SOLICITANTE', 'ENCARGADO', 'ADMINISTRADOR'];
const ESTADOS = ['ACTIVO', 'INACTIVO'];

// Valida los datos recibidos del formulario
function datosUsuario(body) {
  const nombre = texto(body.nombre, 'nombre', 100);
  const correo = texto(body.correo, 'correo', 120);
  if (!/^\S+@\S+\.\S+$/.test(correo)) throw new ErrorHttp(400, 'Correo inválido');
  if (!ROLES.includes(body.rol)) throw new ErrorHttp(400, 'Rol inválido');
  return { nombre, correo, rol: body.rol };
}

// Valida la contraseña y devuelve su hash
function clave(valor) {
  const c = texto(valor, 'password', 72);
  if (c.length < 6) throw new ErrorHttp(400, 'La contraseña debe tener al menos 6 caracteres');
  return bcrypt.hash(c, 10);
}

// Listar: nunca se envía el campo password
router.get('/', async (req, res) => {
  const [filas] = await pool.query(
    'SELECT id, nombre, correo, rol, estado FROM usuarios ORDER BY id',
  );
  res.json(filas);
});

// Crear usuario
router.post('/', async (req, res) => {
  const u = datosUsuario(req.body);
  const [r] = await pool.query(
    'INSERT INTO usuarios (nombre, correo, password, rol) VALUES (?,?,?,?)',
    [u.nombre, u.correo, await clave(req.body.password), u.rol],
  );
  res.status(201).json({ id: r.insertId });
});

// Editar usuario
router.put('/:id', async (req, res) => {
  const uid = id(req.params.id);
  const u = datosUsuario(req.body);
  const { estado } = req.body;
  if (!ESTADOS.includes(estado)) throw new ErrorHttp(400, 'Estado inválido');
  if (uid === req.usuario.id && (estado !== 'ACTIVO' || u.rol !== 'ADMINISTRADOR')) {
    throw new ErrorHttp(409, 'No puedes desactivarte ni quitarte el rol a ti mismo');
  }
  const [r] = await pool.query(
    'UPDATE usuarios SET nombre=?, correo=?, rol=?, estado=? WHERE id=?',
    [u.nombre, u.correo, u.rol, estado, uid],
  );
  if (!r.affectedRows) throw new ErrorHttp(404, 'Usuario no encontrado');
  // La clave solo cambia si se escribió una nueva
  if (req.body.password) {
    await pool.query('UPDATE usuarios SET password=? WHERE id=?', [
      await clave(req.body.password),
      uid,
    ]);
  }
  res.json({ id: uid });
});

// Borrado lógico: el usuario puede tener historial
router.delete('/:id', async (req, res) => {
  const uid = id(req.params.id);
  if (uid === req.usuario.id) throw new ErrorHttp(409, 'No puedes desactivarte a ti mismo');
  const [r] = await pool.query("UPDATE usuarios SET estado='INACTIVO' WHERE id=?", [uid]);
  if (!r.affectedRows) throw new ErrorHttp(404, 'Usuario no encontrado');
  res.json({ mensaje: 'Usuario desactivado' });
});

module.exports = router;
