// Página de solicitudes
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Solicitud } from '../core/modelos';
import { Pagina } from '../core/pagina';

@Component({
  selector: 'app-solicitudes',
  imports: [FormsModule],
  template: `
    <h2>Solicitudes</h2>
    @if (aviso()) {
      <p class="aviso">{{ aviso() }}</p>
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    <!-- Formulario para editar una solicitud pendiente -->
    @if (edicion) {
      <form class="tarjeta" #f="ngForm" (ngSubmit)="guardar()">
        <h3>Editar solicitud de {{ edicion.equipo }}</h3>
        <label>Motivo <input name="motivo" [(ngModel)]="edicion.motivo" required maxlength="255" /></label>
        <label>
          Devolución estimada
          <input name="fecha" type="date" [(ngModel)]="edicion.fechaDevolucionEstimada" required />
        </label>
        <button [disabled]="f.invalid">Guardar</button>
        <button type="button" class="secundario" (click)="edicion = null">Cerrar</button>
      </form>
    }

    <!-- Listado de solicitudes -->
    <table>
      <thead>
        <tr><th>Equipo</th><th>Solicitante</th><th>Motivo</th><th>Devolver el</th><th>Estado</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        @for (s of solicitudes(); track s.id) {
          <tr>
            <td>{{ s.equipo }}</td>
            <td>{{ s.solicitante }}</td>
            <td>{{ s.motivo }}</td>
            <td>{{ s.fechaDevolucionEstimada }}</td>
            <td><span class="estado">{{ s.estado }}</span></td>
            <td>
              <!-- Botones del dueño del equipo -->
              @if (s.estado === 'PENDIENTE' && s.encargadoId === auth.usuario()?.id) {
                <button (click)="accion(s, 'aprobar')">Aprobar</button>
                <button class="peligro" (click)="accion(s, 'rechazar')">Rechazar</button>
              }
              <!-- Botones de quien hizo la solicitud -->
              @if (s.estado === 'PENDIENTE' && s.solicitanteId === auth.usuario()?.id) {
                <button class="secundario" (click)="editar(s)">Editar</button>
                <button class="peligro" (click)="accion(s, 'cancelar')">Cancelar</button>
              }
            </td>
          </tr>
        } @empty {
          <tr><td colspan="6">No hay solicitudes.</td></tr>
        }
      </tbody>
    </table>
  `,
})
export class Solicitudes extends Pagina {
  // Datos de la tabla y solicitud en edición
  solicitudes = signal<Solicitud[]>([]);
  edicion: Solicitud | null = null;

  constructor() {
    super();
    // Pide las solicitudes a la API
    this.cargar();
  }

  cargar() {
    this.api
      .solicitudes()
      .subscribe({ next: (d) => this.solicitudes.set(d), error: this.mostrarError });
  }

  editar(s: Solicitud) {
    this.edicion = { ...s };
  }

  // Guarda los cambios
  guardar() {
    this.ejecutar(this.api.guardarSolicitud(this.edicion!), 'Solicitud actualizada', () => {
      this.edicion = null;
    });
  }

  // Aprobar, rechazar o cancelar
  accion(s: Solicitud, accion: 'aprobar' | 'rechazar' | 'cancelar') {
    this.ejecutar(this.api.accionSolicitud(s.id, accion), 'Listo');
  }
}
