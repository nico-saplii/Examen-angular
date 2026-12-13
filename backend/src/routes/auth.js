// Ruta de inicio de sesión
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { ErrorHttp, texto } = require('../http');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const correo = texto(req.body.correo, 'correo', 120);
  const password = texto(req.body.password, 'password', 72);
  const [[u]] = await pool.query('SELECT * FROM usuarios WHERE correo = ?', [correo]);
  // Mismo mensaje para correo o clave incorrectos: no revela qué correos existen
  if (!u || u.estado !== 'ACTIVO' || !(await bcrypt.compare(password, u.password))) {
    throw new ErrorHttp(401, 'Correo o contraseña incorrectos');
  }
  // El token guarda el id del usuario y dura 8 horas
  const token = jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, usuario: { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol } });
});

module.exports = router;
