// Conexión a MySQL y ayuda para transacciones
const mysql = require('mysql2/promise');

// Un pool reutiliza conexiones; los datos vienen del .env
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'labbook',
  // Las fechas llegan como texto, sin cambios de zona horaria
  dateStrings: true,
});

// Ejecuta varias consultas como una sola operación:
// o se guardan todas (commit) o ninguna (rollback)
pool.transaccion = async (trabajo) => {
  // Se usa una sola conexión para toda la transacción
  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    const resultado = await trabajo(con);
    // Todo salió bien: se guardan los cambios
    await con.commit();
    return resultado;
  } catch (e) {
    // Algo falló: se deshacen todos los cambios
    await con.rollback();
    throw e;
  } finally {
    // Devuelve la conexión al pool
    con.release();
  }
};

module.exports = pool;
