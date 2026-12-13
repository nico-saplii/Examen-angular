// Página de equipos: lógica (el diseño está en equipos.html)
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Equipo, Solicitud } from '../core/modelos';
import { Pagina } from '../core/pagina';

@Component({
  selector: 'app-equipos',
  imports: [FormsModule],
  templateUrl: './equipos.html',
})
export class Equipos extends Pagina {
  // Lista que se muestra en la tabla
  equipos = signal<Equipo[]>([]);
  // Verdadero para encargado y administrador
  gestiona = computed(() => this.auth.usuario()?.rol !== 'SOLICITANTE');
  // Fecha mínima para devolver
  hoy = new Date().toLocaleDateString('sv-SE');

  // Datos de los formularios
  formulario: Partial<Equipo> = {};
  solicitud: Partial<Solicitud> | null = null;
  nombrePedido = '';

  // Al abrir la página se cargan los equipos
  constructor() {
    super();
    this.cargar();
  }

  cargar() {
    this.api.equipos().subscribe({ next: (d) => this.equipos.set(d), error: this.mostrarError });
  }

  // ¿Soy el dueño del equipo?
  esMio(e: Equipo) {
    return e.encargadoId === this.auth.usuario()?.id;
  }

  puedeAdministrar(e: Equipo) {
    return this.esMio(e) || this.auth.usuario()?.rol === 'ADMINISTRADOR';
  }

  // Copia el equipo al formulario
  editar(e: Equipo) {
    this.formulario = { ...e }; // copia: la tabla no cambia hasta guardar
  }

  // Crea o edita y limpia el formulario
  guardar() {
    this.ejecutar(this.api.guardarEquipo(this.formulario), 'Equipo guardado', () => {
      this.formulario = {};
    });
  }

  // Pide a la API eliminar o dar de baja
  eliminar(e: Equipo) {
    this.ejecutar(this.api.eliminarEquipo(e.id), 'Equipo eliminado');
  }

  // Abre el formulario de solicitud
  pedir(e: Equipo) {
    this.solicitud = { equipoId: e.id, motivo: '', fechaDevolucionEstimada: this.hoy };
    this.nombrePedido = e.nombre;
  }

  // Envía la solicitud a la API
  enviarSolicitud() {
    this.ejecutar(this.api.guardarSolicitud(this.solicitud!), 'Solicitud enviada', () => {
      this.solicitud = null;
    });
  }
}
