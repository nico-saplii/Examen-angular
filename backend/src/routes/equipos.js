// CRUD de equipos
const router = require('express').Router();
const pool = require('../db');
const { permitir } = require('../auth');
const { ErrorHttp, texto, id } = require('../http');

const gestion = permitir('ENCARGADO', 'ADMINISTRADOR'); // RN01

// JOIN: trae el nombre del encargado junto a cada equipo
const CONSULTA = `SELECT e.*, u.nombre AS encargado
  FROM equipos e JOIN usuarios u ON u.id = e.encargadoId`;

// Valida los campos y los devuelve en el orden de la consulta
const datosEquipo = (b) => [
  texto(b.nombre, 'nombre', 100),
  texto(b.descripcion, 'descripción', 255),
  texto(b.categoria, 'categoría', 60),
  texto(b.codigoInventario, 'código de inventario', 40),
];

// Busca el equipo, lo bloquea y revisa que el usuario pueda administrarlo
async function equipoPropio(con, equipoId, usuario) {
  const [[e]] = await con.query('SELECT * FROM equipos WHERE id=? FOR UPDATE', [equipoId]);
  if (!e) throw new ErrorHttp(404, 'Equipo no encontrado');
  if (e.encargadoId !== usuario.id && usuario.rol !== 'ADMINISTRADOR') {
    throw new ErrorHttp(403, 'Solo el encargado propietario puede modificar este equipo');
  }
  return e;
}

// Si el equipo se da de baja, sus solicitudes pendientes se rechazan
const rechazarPendientes = (con, equipoId) =>
  con.query(
    "UPDATE solicitudes_prestamo SET estado='RECHAZADA' WHERE equipoId=? AND estado='PENDIENTE'",
    [equipoId],
  );

// Listar equipos
router.get('/', async (req, res) => {
  // El solicitante no ve los equipos dados de baja
  const filtro = req.usuario.rol === 'SOLICITANTE' ? " WHERE e.estado <> 'INACTIVO'" : '';
  const [filas] = await pool.query(`${CONSULTA}${filtro} ORDER BY e.id DESC`);
  res.json(filas);
});

// Ver un equipo por su id
router.get('/:id', async (req, res) => {
  const [[e]] = await pool.query(`${CONSULTA} WHERE e.id=?`, [id(req.params.id)]);
  if (!e) throw new ErrorHttp(404, 'Equipo no encontrado');
  res.json(e);
});

// Registrar equipo (RN01)
router.post('/', gestion, async (req, res) => {
  // RN02: el dueño es quien lo registra; no se toma del formulario
  const [r] = await pool.query(
    'INSERT INTO equipos (nombre, descripcion, categoria, codigoInventario, encargadoId) VALUES (?,?,?,?,?)',
    [...datosEquipo(req.body), req.usuario.id],
  );
  res.status(201).json({ id: r.insertId });
});

// Editar equipo
router.put('/:id', gestion, async (req, res) => {
  const equipoId = id(req.params.id);
  const datos = datosEquipo(req.body);
  await pool.transaccion(async (con) => {
    const e = await equipoPropio(con, equipoId, req.usuario);
    const estado = req.body.estado || e.estado;
    // A mano solo se puede alternar DISPONIBLE/INACTIVO (RN13)
    if (estado !== e.estado) {
      const manual = ['DISPONIBLE', 'INACTIVO'];
      if (!manual.includes(estado) || !manual.includes(e.estado)) {
        throw new ErrorHttp(409, 'Ese cambio de estado solo ocurre mediante el flujo de préstamo');
      }
      if (estado === 'INACTIVO') await rechazarPendientes(con, equipoId);
    }
    await con.query(
      'UPDATE equipos SET nombre=?, descripcion=?, categoria=?, codigoInventario=?, estado=? WHERE id=?',
      [...datos, estado, equipoId],
    );
  });
  res.json({ id: equipoId });
});

// Eliminar equipo (RN17)
router.delete('/:id', gestion, async (req, res) => {
  const equipoId = id(req.params.id);
  const mensaje = await pool.transaccion(async (con) => {
    const e = await equipoPropio(con, equipoId, req.usuario);
    if (['RESERVADO', 'PRESTADO'].includes(e.estado)) {
      throw new ErrorHttp(409, 'No se puede eliminar un equipo reservado o prestado');
    }
    const [[h]] = await con.query(
      'SELECT COUNT(*) AS total FROM solicitudes_prestamo WHERE equipoId=?',
      [equipoId],
    );
    // Sin historial se puede borrar de verdad
    if (h.total === 0) {
      await con.query('DELETE FROM equipos WHERE id=?', [equipoId]);
      return 'Equipo eliminado';
    }
    // RN17: con historial no se borra, queda INACTIVO
    await rechazarPendientes(con, equipoId);
    await con.query("UPDATE equipos SET estado='INACTIVO' WHERE id=?", [equipoId]);
    return 'El equipo tiene historial: quedó INACTIVO';
  });
  res.json({ mensaje });
});

module.exports = router;
