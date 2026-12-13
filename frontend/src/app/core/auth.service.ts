// Guarda la sesión. sessionStorage permite un usuario distinto en cada pestaña
import { Injectable, computed, signal } from '@angular/core';
import { Sesion } from './modelos';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // signal: cuando cambia, la pantalla se actualiza sola
  private sesion = signal<Sesion | null>(JSON.parse(sessionStorage.getItem('sesion') ?? 'null'));
  // computed: valores que se calculan a partir de la sesión
  usuario = computed(() => this.sesion()?.usuario ?? null);
  token = computed(() => this.sesion()?.token ?? null);

  // Guarda la sesión después del login
  iniciar(sesion: Sesion) {
    sessionStorage.setItem('sesion', JSON.stringify(sesion));
    this.sesion.set(sesion);
  }

  // Borra la sesión
  cerrar() {
    sessionStorage.removeItem('sesion');
    this.sesion.set(null);
  }
}
