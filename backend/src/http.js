// Errores y validaciones que usan todas las rutas
// Error que además lleva el código HTTP a responder
class ErrorHttp extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

// Exige un texto no vacío y con largo máximo
function texto(valor, campo, max) {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErrorHttp(400, `El campo ${campo} es obligatorio`);
  }
  if (valor.trim().length > max) {
    throw new ErrorHttp(400, `El campo ${campo} admite hasta ${max} caracteres`);
  }
  return valor.trim();
}

// Exige un número entero positivo
function id(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new ErrorHttp(400, 'Identificador inválido');
  return n;
}

// Fecha AAAA-MM-DD válida y no anterior a hoy
function fechaFutura(valor) {
  const fecha = new Date(`${valor}T00:00:00Z`);
  const valida =
    typeof valor === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(valor) &&
    !Number.isNaN(fecha.getTime()) &&
    fecha.toISOString().startsWith(valor);
  if (!valida) throw new ErrorHttp(400, 'La fecha de devolución no es válida');
  const hoy = new Date().toLocaleDateString('sv-SE'); // fecha local AAAA-MM-DD
  if (valor < hoy) throw new ErrorHttp(400, 'La fecha de devolución no puede ser anterior a hoy');
  return valor;
}

// Se exportan para usarlas en las rutas
module.exports = { ErrorHttp, texto, id, fechaFutura };
