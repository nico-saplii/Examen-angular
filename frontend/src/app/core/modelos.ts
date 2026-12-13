// Interfaces: la forma de los datos que envía la API
// Usuario del sistema
export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: 'SOLICITANTE' | 'ENCARGADO' | 'ADMINISTRADOR';
  estado: 'ACTIVO' | 'INACTIVO';
  password?: string;
}

// Respuesta del login
export interface Sesion {
  token: string;
  usuario: Usuario;
}

// Equipo que se puede prestar
export interface Equipo {
  id: number;
  nombre: string;
  descripcion: string;
  categoria: string;
  codigoInventario: string;
  estado: 'DISPONIBLE' | 'RESERVADO' | 'PRESTADO' | 'INACTIVO';
  encargadoId: number;
  encargado: string;
}

// Solicitud de préstamo
export interface Solicitud {
  id: number;
  equipoId: number;
  equipo: string;
  encargadoId: number;
  solicitanteId: number;
  solicitante: string;
  motivo: string;
  fechaSolicitud: string;
  fechaDevolucionEstimada: string;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA';
}

// Préstamo en curso o terminado
export interface Prestamo {
  id: number;
  equipo: string;
  solicitante: string;
  encargadoId: number;
  fechaRetiro: string | null;
  fechaDevolucionReal: string | null;
  fechaDevolucionEstimada: string;
  estado: 'PENDIENTE_RETIRO' | 'EN_CURSO' | 'DEVUELTO';
}
