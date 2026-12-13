// Préstamos: se crean al aprobar; aquí solo se consultan y avanzan de estado
const router = require('express').Router();
const pool = require('../db');
const { ErrorHttp, id } = require('../http');

// Listar préstamos propios o de mis equipos
router.get('/', async (req, res) => {
  const admin = req.usuario.rol === 'ADMINISTRADOR';
  const [filas] = await pool.query(
    `SELECT p.*, e.nombre AS equipo, u.nombre AS solicitante, s.fechaDevolucionEstimada
       FROM prestamos p
       JOIN equipos e ON e.id = p.equipoId
       JOIN usuarios u ON u.id = p.solicitanteId
       JOIN solicitudes_prestamo s ON s.id = p.solicitudId
      ${admin ? '' : 'WHERE p.solicitanteId = ? OR p.encargadoId = ?'}
      ORDER BY p.id DESC`,
    admin ? [] : [req.usuario.id, req.usuario.id],
  );
  res.json(filas);
});

// Cambia préstamo y equipo juntos, validando el estado anterior
async function avanzar(req, desde, hacia, columnaFecha, estadoEquipo) {
  const prestamoId = id(req.params.id);
  await pool.transaccion(async (con) => {
    const [[p]] = await con.query('SELECT * FROM prestamos WHERE id=? FOR UPDATE', [prestamoId]);
    // Validaciones: existe, es mi equipo y está en el estado correcto
    if (!p) throw new ErrorHttp(404, 'Préstamo no encontrado');
    if (p.encargadoId !== req.usuario.id) {
      throw new ErrorHttp(403, 'Solo el encargado del equipo puede registrar esto');
    }
    if (p.estado !== desde) {
      throw new ErrorHttp(409, `El préstamo está ${p.estado}; se requiere ${desde}`);
    }
    // columnaFecha la define el código, nunca el usuario
    await con.query(`UPDATE prestamos SET estado=?, ${columnaFecha}=NOW() WHERE id=?`, [
      hacia,
      p.id,
    ]);
    // El equipo cambia en la misma transacción que el préstamo
    await con.query('UPDATE equipos SET estado=? WHERE id=?', [estadoEquipo, p.equipoId]);
  });
}

// RN14
router.patch('/:id/retiro', async (req, res) => {
  await avanzar(req, 'PENDIENTE_RETIRO', 'EN_CURSO', 'fechaRetiro', 'PRESTADO');
  res.json({ mensaje: 'Retiro confirmado' });
});

// RN15
router.patch('/:id/devolucion', async (req, res) => {
  await avanzar(req, 'EN_CURSO', 'DEVUELTO', 'fechaDevolucionReal', 'DISPONIBLE');
  res.json({ mensaje: 'Devolución registrada' });
});

module.exports = router;
