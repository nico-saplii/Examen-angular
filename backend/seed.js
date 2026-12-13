// Crea los usuarios de demostración (la clave se guarda como hash)
require('dotenv').config({ quiet: true });
// bcrypt convierte la clave en un hash que no se puede revertir
const bcrypt = require('bcryptjs');
const pool = require('./src/db');

// Lista de [nombre, correo, rol]
const usuarios = [
  ['Administrador', 'admin@labbook.cl', 'ADMINISTRADOR'],
  ['Carla Encargada', 'encargado@labbook.cl', 'ENCARGADO'],
  ['Diego Encargado', 'encargado2@labbook.cl', 'ENCARGADO'],
  ['Ana Solicitante', 'ana@labbook.cl', 'SOLICITANTE'],
  ['Benja Solicitante', 'benja@labbook.cl', 'SOLICITANTE'],
];

// Genera el hash e inserta cada usuario
async function main() {
  const hash = await bcrypt.hash('123456', 10);
  for (const [nombre, correo, rol] of usuarios) {
    // INSERT IGNORE: si el correo ya existe, no lo duplica
    await pool.query(
      'INSERT IGNORE INTO usuarios (nombre, correo, password, rol) VALUES (?,?,?,?)',
      [nombre, correo, hash, rol],
    );
  }
  console.log('Usuarios de demostración listos (clave: 123456)');
  // Cierra la conexión para que el script termine
  await pool.end();
}

// Si algo falla, muestra el error y termina con código 1
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
