// Solicitudes de préstamo: aquí están la mayoría de las reglas de negocio
const router = require('express').Router();
const pool = require('../db');
const { ErrorHttp, texto, id, fechaFutura } = require('../http');

// Listar solicitudes según quién consulta
router.get('/', async (req, res) => {
  // Cada uno ve sus solicitudes y las de sus equipos; el administrador ve todo
  const admin = req.usuario.rol === 'ADMINISTRADOR';
  const [filas] = await pool.query(
    `SELECT s.*, e.nombre AS equipo, e.encargadoId, u.nombre AS solicitante
       FROM solicitudes_prestamo s
       JOIN equipos e ON e.id = s.equipoId
       JOIN usuarios u ON u.id = s.solicitanteId
      ${admin ? '' : 'WHERE s.solicitanteId = ? OR e.encargadoId = ?'}
      ORDER BY s.id DESC`,
    admin ? [] : [req.usuario.id, req.usuario.id],
  );
  res.json(filas);
});

// Crear solicitud: primero se validan los datos, después las reglas
router.post('/', async (req, res) => {
  const equipoId = id(req.body.equipoId);
  const motivo = texto(req.body.motivo, 'motivo', 255);
  // El motivo debe explicar para qué se pide el equipo
  if (motivo.length < 10) {
    throw new ErrorHttp(400, 'El motivo debe tener al menos 10 caracteres');
  }
  const fecha = fechaFutura(req.body.fechaDevolucionEstimada);

  const nuevoId = await pool.transaccion(async (con) => {
    // FOR UPDATE: bloquea el equipo para que dos peticiones no choquen
    const [[equipo]] = await con.query('SELECT * FROM equipos WHERE id=? FOR UPDATE', [equipoId]);
    if (!equipo) throw new ErrorHttp(404, 'Equipo no encontrado');
    if (equipo.encargadoId === req.usuario.id) {
      throw new ErrorHttp(409, 'No puedes solicitar tu propio equipo'); // RN03
    }
    if (equipo.estado !== 'DISPONIBLE') {
      throw new ErrorHttp(409, `El equipo está ${equipo.estado} y no recibe solicitudes`); // RN04, RN12
    }
    const [repetidas] = await con.query(
      "SELECT id FROM solicitudes_prestamo WHERE equipoId=? AND solicitanteId=? AND estado='PENDIENTE'",
      [equipoId, req.usuario.id],
    );
    if (repetidas.length) {
      throw new ErrorHttp(409, 'Ya tienes una solicitud pendiente para este equipo'); // RN05
    }
    // Pasó todas las reglas: se guarda como PENDIENTE
    const [r] = await con.query(
      'INSERT INTO solicitudes_prestamo (equipoId, solicitanteId, motivo, fechaDevolucionEstimada) VALUES (?,?,?,?)',
      [equipoId, req.usuario.id, motivo, fecha],
    );
    return r.insertId;
  });
  res.status(201).json({ id: nuevoId });
});

// Ejecuta una acción sobre una solicitud PENDIENTE, con el equipo bloqueado
async function sobrePendiente(solicitudId, accion) {
  const [[previa]] = await pool.query('SELECT equipoId FROM solicitudes_prestamo WHERE id=?', [
    solicitudId,
  ]);
  if (!previa) throw new ErrorHttp(404, 'Solicitud no encontrada');
  return pool.transaccion(async (con) => {
    const [[equipo]] = await con.query('SELECT * FROM equipos WHERE id=? FOR UPDATE', [
      previa.equipoId,
    ]);
    const [[solicitud]] = await con.query(
      'SELECT * FROM solicitudes_prestamo WHERE id=? FOR UPDATE',
      [solicitudId],
    );
    if (solicitud.estado !== 'PENDIENTE') {
      throw new ErrorHttp(409, `La solicitud ya está ${solicitud.estado}`);
    }
    await accion(con, solicitud, equipo);
  });
}

// Permiso: la solicitud debe ser del usuario
const soloSolicitante = (solicitud, usuario) => {
  if (solicitud.solicitanteId !== usuario.id) {
    throw new ErrorHttp(403, 'Solo quien hizo la solicitud puede cambiarla');
  }
};

// Permiso: el equipo debe ser del usuario (RN07)
const soloPropietario = (equipo, usuario) => {
  if (equipo.encargadoId !== usuario.id) {
    throw new ErrorHttp(403, 'Solo el encargado propietario puede resolver esta solicitud'); // RN07
  }
};

// Actualiza el estado de una solicitud
const cambiarEstado = (con, solicitudId, estado) =>
  con.query('UPDATE solicitudes_prestamo SET estado=? WHERE id=?', [estado, solicitudId]);

/// Editar motivo o fecha mientras esté pendiente
router.put('/:id', async (req, res) => {
  const motivo = texto(req.body.motivo, 'motivo', 255);
  // El motivo debe explicar para qué se pide el equipo
  if (motivo.length < 10) {
    throw new ErrorHttp(400, 'El motivo debe tener al menos 10 caracteres');
  }
  const fecha = fechaFutura(req.body.fechaDevolucionEstimada);
  await sobrePendiente(id(req.params.id), async (con, s) => {
    soloSolicitante(s, req.usuario);
    await con.query(
      'UPDATE solicitudes_prestamo SET motivo=?, fechaDevolucionEstimada=? WHERE id=?',
      [motivo, fecha, s.id],
    );
  });
  res.json({ mensaje: 'Solicitud actualizada' });
});

// Cancelar (RN16)
router.patch('/:id/cancelar', async (req, res) => {
  await sobrePendiente(id(req.params.id), async (con, s) => {
    soloSolicitante(s, req.usuario); // RN16
    await cambiarEstado(con, s.id, 'CANCELADA');
  });
  res.json({ mensaje: 'Solicitud cancelada' });
});

// Rechazar (RN07)
router.patch('/:id/rechazar', async (req, res) => {
  await sobrePendiente(id(req.params.id), async (con, s, equipo) => {
    soloPropietario(equipo, req.usuario);
    await cambiarEstado(con, s.id, 'RECHAZADA');
  });
  res.json({ mensaje: 'Solicitud rechazada' });
});

// Aprobar: todo ocurre en una sola transacción (RN08 a RN11)
router.patch('/:id/aprobar', async (req, res) => {
  await sobrePendiente(id(req.params.id), async (con, s, equipo) => {
    soloPropietario(equipo, req.usuario);
    if (equipo.estado !== 'DISPONIBLE') {
      throw new ErrorHttp(409, 'El equipo ya no está disponible'); // RN08
    }
    await cambiarEstado(con, s.id, 'APROBADA');
    // RN10: las demás pendientes del equipo se rechazan
    await con.query(
      "UPDATE solicitudes_prestamo SET estado='RECHAZADA' WHERE equipoId=? AND estado='PENDIENTE'",
      [equipo.id],
    );
    // RN09: el equipo queda reservado
    await con.query("UPDATE equipos SET estado='RESERVADO' WHERE id=?", [equipo.id]);
    // RN11: se crea el préstamo (nace PENDIENTE_RETIRO)
    await con.query(
      'INSERT INTO prestamos (equipoId, solicitudId, encargadoId, solicitanteId) VALUES (?,?,?,?)',
      [equipo.id, s.id, equipo.encargadoId, s.solicitanteId],
    );
  });
  res.json({ mensaje: 'Solicitud aprobada y préstamo creado' });
});

module.exports = router;
