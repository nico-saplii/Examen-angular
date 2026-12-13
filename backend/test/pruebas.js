// Pruebas del flujo y las reglas. Requiere la API encendida y los usuarios de `npm run seed`
const { test, before } = require('node:test');
const assert = require('node:assert');

// Dirección de la API que se prueba
const API = process.env.API_URL || 'http://localhost:3000/api';
const tokens = {};
let equipoId, solAna, solBenja, prestamoId;

// Hace una petición con el token del usuario indicado
async function pedir(quien, metodo, ruta, cuerpo) {
  const r = await fetch(API + ruta, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(quien && { Authorization: `Bearer ${tokens[quien]}` }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  return { status: r.status, datos: await r.json() };
}

// Ayudas: estado actual del equipo, fecha de mañana y solicitud de ejemplo
const equipo = async () => (await pedir('encargado', 'GET', `/equipos/${equipoId}`)).datos.estado;
const manana = new Date(Date.now() + 86400000).toLocaleDateString('sv-SE');
const solicitud = () => ({ equipoId, motivo: 'Laboratorio', fechaDevolucionEstimada: manana });

// Antes de las pruebas inicia sesión con todos los usuarios
before(async () => {
  for (const u of ['admin', 'encargado', 'encargado2', 'ana', 'benja']) {
    const r = await pedir(null, 'POST', '/auth/login', {
      correo: `${u}@labbook.cl`,
      password: '123456',
    });
    assert.equal(r.status, 200);
    tokens[u] = r.datos.token;
  }
});

// Cada test hace una petición y compara con lo esperado.
// Se ejecutan en orden porque comparten el mismo equipo.
test('sin sesión responde 401', async () => {
  assert.equal((await pedir(null, 'GET', '/equipos')).status, 401);
});

test('RN01: un solicitante no registra equipos', async () => {
  assert.equal((await pedir('ana', 'POST', '/equipos', {})).status, 403);
});

test('el encargado registra un equipo DISPONIBLE', async () => {
  const r = await pedir('encargado', 'POST', '/equipos', {
    nombre: 'Osciloscopio',
    descripcion: 'Dos canales',
    categoria: 'Electrónica',
    codigoInventario: `T-${Date.now()}`,
  });
  assert.equal(r.status, 201);
  equipoId = r.datos.id;
  assert.equal(await equipo(), 'DISPONIBLE');
});

test('validaciones: fecha pasada y equipo inexistente', async () => {
  const pasada = { ...solicitud(), fechaDevolucionEstimada: '2020-01-01' };
  assert.equal((await pedir('ana', 'POST', '/solicitudes', pasada)).status, 400);
  const nada = { ...solicitud(), equipoId: 999999 };
  assert.equal((await pedir('ana', 'POST', '/solicitudes', nada)).status, 404);
});

test('RN03: no puede solicitar su propio equipo', async () => {
  assert.equal((await pedir('encargado', 'POST', '/solicitudes', solicitud())).status, 409);
});

test('RN05 y RN06: dos solicitantes sí, duplicada no', async () => {
  const a = await pedir('ana', 'POST', '/solicitudes', solicitud());
  const b = await pedir('benja', 'POST', '/solicitudes', solicitud());
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  solAna = a.datos.id;
  solBenja = b.datos.id;
  assert.equal((await pedir('ana', 'POST', '/solicitudes', solicitud())).status, 409);
});

test('RN07: otro encargado no puede aprobar', async () => {
  const r = await pedir('encargado2', 'PATCH', `/solicitudes/${solAna}/aprobar`);
  assert.equal(r.status, 403);
});

test('RN09, RN10 y RN11: aprobar reserva, rechaza y crea préstamo', async () => {
  const r = await pedir('encargado', 'PATCH', `/solicitudes/${solAna}/aprobar`);
  assert.equal(r.status, 200);
  assert.equal(await equipo(), 'RESERVADO');
  const lista = (await pedir('encargado', 'GET', '/solicitudes')).datos;
  assert.equal(lista.find((s) => s.id === solBenja).estado, 'RECHAZADA');
  const prestamos = (await pedir('encargado', 'GET', '/prestamos')).datos;
  const p = prestamos.find((x) => x.solicitudId === solAna);
  assert.equal(p.estado, 'PENDIENTE_RETIRO');
  prestamoId = p.id;
});

test('RN12 y RN16: reservado no recibe y aprobada no se cancela', async () => {
  assert.equal((await pedir('benja', 'POST', '/solicitudes', solicitud())).status, 409);
  assert.equal((await pedir('ana', 'PATCH', `/solicitudes/${solAna}/cancelar`)).status, 409);
});

test('no se devuelve algo que no se ha retirado', async () => {
  const r = await pedir('encargado', 'PATCH', `/prestamos/${prestamoId}/devolucion`);
  assert.equal(r.status, 409);
});

test('RN14 y RN15: retiro y devolución', async () => {
  await pedir('encargado', 'PATCH', `/prestamos/${prestamoId}/retiro`);
  assert.equal(await equipo(), 'PRESTADO');
  await pedir('encargado', 'PATCH', `/prestamos/${prestamoId}/devolucion`);
  assert.equal(await equipo(), 'DISPONIBLE');
});

test('RN17: un equipo con historial queda INACTIVO', async () => {
  const r = await pedir('encargado', 'DELETE', `/equipos/${equipoId}`);
  assert.equal(r.status, 200);
  assert.equal(await equipo(), 'INACTIVO');
});
