// Punto de entrada: carga la configuración y levanta el servidor
// Lee las variables del archivo .env
require('dotenv').config({ quiet: true });
const app = require('./src/app');

// Sin la clave secreta no se pueden firmar los tokens: se detiene
if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET: copia .env.example como .env');
  process.exit(1);
}

// Deja la API escuchando peticiones
const puerto = process.env.PORT || 3000;
app.listen(puerto, () => console.log(`API en http://localhost:${puerto}`));
