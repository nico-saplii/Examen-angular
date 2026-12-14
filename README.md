# LabBook IPVG

Plataforma de préstamo y reserva de equipamiento académico.

**Autor:** Nicolás Echeverría · Electivo Angular, IP Virginio Gómez

## Tecnologías
Angular 22, Node.js + Express 5, MySQL/MariaDB, JWT, bcrypt.

## Requisitos
- Node.js 24 LTS (o 22.22.3 en adelante)
- MySQL o MariaDB (por ejemplo, XAMPP)

## Instalación y ejecución
1. Base de datos: importar `database/schema.sql` (phpMyAdmin → Importar).
2. Backend:
   ```
   cd backend
   npm install
   ```
   Copiar `.env.example` como `.env`, revisar usuario y clave de la base y cambiar `JWT_SECRET`.
   ```
   npm run seed
   npm start
   ```
3. Frontend, en otra terminal:
   ```
   cd frontend
   npm install
   npm start
   ```
4. Abrir http://localhost:4200

### Usuarios de demostración (clave `123456`)
| Correo | Rol |
|---|---|
| admin@labbook.cl | ADMINISTRADOR |
| encargado@labbook.cl, encargado2@labbook.cl | ENCARGADO |
| ana@labbook.cl, benja@labbook.cl | SOLICITANTE |

## Estructura
```
database/   modelo relacional (4 tablas y claves foráneas)
backend/    API REST: src/routes (reglas), src/auth.js (sesión y roles), test/
frontend/   Angular: src/app/core (API, sesión), src/app/pages (pantallas)
```

## Funcionalidades
- Login y control de acceso por rol.
- CRUD de usuarios (administrador), equipos y solicitudes.
- Préstamos creados al aprobar, con confirmación de retiro y devolución.
- Reglas RN01 a RN18 validadas en el servidor, con transacciones para evitar aprobaciones simultáneas.
- Borrado lógico de registros con historial.

## Pruebas
Con la API encendida y `npm run seed` ejecutado:
```
cd backend
npm test
```
Son 12 pruebas: acceso sin sesión, roles, validaciones, reglas de solicitud, aprobación, retiro, devolución y borrado lógico.

## Declaración de uso de inteligencia artificial
- **Herramienta:** Claude (Anthropic).
- **Tareas:** diseño de la solución, escritura del código, pruebas, depuración y redacción de este README.
- **Partes generadas con IA:** la base completa del proyecto (modelo de datos, API, frontend, estilos y pruebas automatizadas).
- **Verificación realizada con IA:** las 12 pruebas automatizadas y un recorrido del flujo completo en el navegador.

### Modificaciones del estudiante
- Se exigió un motivo de al menos 10 caracteres en el servidor y en los formularios. El código fue propuesto por IA y yo lo apliqué.

### Verificación del estudiante
- Importé la base de datos y ejecuté la aplicación en mi computador.
- Probé el flujo: registrar, solicitar, aprobar, retirar y devolver.
- Probé un motivo de menos de 10 caracteres.