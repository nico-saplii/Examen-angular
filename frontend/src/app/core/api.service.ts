// Todas las llamadas HTTP a la API están en este archivo
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Equipo, Prestamo, Sesion, Solicitud, Usuario } from './modelos';

export const API = 'http://localhost:3000/api';

// Convierte un error HTTP en un mensaje entendible
export function mensajeError(e: HttpErrorResponse): string {
  if (e.status === 0) return 'No se pudo conectar con la API. ¿Está encendido el backend?';
  return e.error?.mensaje ?? 'Ocurrió un error inesperado';
}

// Servicio único que comparten todas las páginas
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  // Inicio de sesión
  login(correo: string, password: string) {
    return this.http.post<Sesion>(`${API}/auth/login`, { correo, password });
  }

  // Equipos: listar, guardar y eliminar
  equipos() {
    return this.http.get<Equipo[]>(`${API}/equipos`);
  }
  // Con id se edita (PUT); sin id se crea (POST)
  guardarEquipo(e: Partial<Equipo>) {
    return e.id
      ? this.http.put(`${API}/equipos/${e.id}`, e)
      : this.http.post(`${API}/equipos`, e);
  }
  eliminarEquipo(id: number) {
    return this.http.delete<{ mensaje: string }>(`${API}/equipos/${id}`);
  }

  // Solicitudes: listar, guardar y cambiar estado
  solicitudes() {
    return this.http.get<Solicitud[]>(`${API}/solicitudes`);
  }
  guardarSolicitud(s: Partial<Solicitud>) {
    return s.id
      ? this.http.put(`${API}/solicitudes/${s.id}`, s)
      : this.http.post(`${API}/solicitudes`, s);
  }
  accionSolicitud(id: number, accion: 'aprobar' | 'rechazar' | 'cancelar') {
    return this.http.patch<{ mensaje: string }>(`${API}/solicitudes/${id}/${accion}`, {});
  }

  // Préstamos: listar, retiro y devolución
  prestamos() {
    return this.http.get<Prestamo[]>(`${API}/prestamos`);
  }
  accionPrestamo(id: number, accion: 'retiro' | 'devolucion') {
    return this.http.patch<{ mensaje: string }>(`${API}/prestamos/${id}/${accion}`, {});
  }

  // Usuarios: solo administrador
  usuarios() {
    return this.http.get<Usuario[]>(`${API}/usuarios`);
  }
  guardarUsuario(u: Partial<Usuario>) {
    return u.id ? this.http.put(`${API}/usuarios/${u.id}`, u) : this.http.post(`${API}/usuarios`, u);
  }
  desactivarUsuario(id: number) {
    return this.http.delete(`${API}/usuarios/${id}`);
  }
}
