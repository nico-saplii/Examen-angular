// Página de préstamos
import { Component, signal } from '@angular/core';
import { Prestamo } from '../core/modelos';
import { Pagina } from '../core/pagina';

@Component({
  selector: 'app-prestamos',
  template: `
    <h2>Préstamos</h2>
    @if (aviso()) {
      <p class="aviso">{{ aviso() }}</p>
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    <!-- Listado de préstamos -->
    <table>
      <thead>
        <tr><th>Equipo</th><th>Solicitante</th><th>Devolver el</th><th>Retiro</th><th>Devolución</th><th>Estado</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        @for (p of prestamos(); track p.id) {
          <tr>
            <td>{{ p.equipo }}</td>
            <td>{{ p.solicitante }}</td>
            <td>{{ p.fechaDevolucionEstimada }}</td>
            <td>{{ p.fechaRetiro ?? '—' }}</td>
            <td>{{ p.fechaDevolucionReal ?? '—' }}</td>
            <td><span class="estado">{{ p.estado }}</span></td>
            <td>
              <!-- Solo el encargado ve los botones, según el estado -->
              @if (p.encargadoId === auth.usuario()?.id) {
                @if (p.estado === 'PENDIENTE_RETIRO') {
                  <button (click)="accion(p, 'retiro')">Confirmar retiro</button>
                }
                @if (p.estado === 'EN_CURSO') {
                  <button (click)="accion(p, 'devolucion')">Registrar devolución</button>
                }
              }
            </td>
          </tr>
        } @empty {
          <tr><td colspan="7">No hay préstamos.</td></tr>
        }
      </tbody>
    </table>
  `,
})
export class Prestamos extends Pagina {
  // Datos de la tabla
  prestamos = signal<Prestamo[]>([]);

  constructor() {
    super();
    this.cargar();
  }

  cargar() {
    this.api.prestamos().subscribe({ next: (d) => this.prestamos.set(d), error: this.mostrarError });
  }

  // Confirma el retiro o registra la devolución
  accion(p: Prestamo, accion: 'retiro' | 'devolucion') {
    this.ejecutar(this.api.accionPrestamo(p.id, accion), 'Listo');
  }
}
