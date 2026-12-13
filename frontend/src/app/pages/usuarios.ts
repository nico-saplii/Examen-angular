// Página de usuarios (solo administrador)
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Usuario } from '../core/modelos';
import { Pagina } from '../core/pagina';

// Valores iniciales del formulario
const nuevo = (): Partial<Usuario> => ({ rol: 'SOLICITANTE', estado: 'ACTIVO' });

@Component({
  selector: 'app-usuarios',
  imports: [FormsModule],
  template: `
    <h2>Usuarios</h2>
    @if (aviso()) {
      <p class="aviso">{{ aviso() }}</p>
    }
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    <!-- Formulario para crear o editar -->
    <form class="tarjeta" #f="ngForm" (ngSubmit)="guardar()">
      <h3>{{ formulario.id ? 'Editar usuario' : 'Crear usuario' }}</h3>
      <label>Nombre <input name="nombre" [(ngModel)]="formulario.nombre" required /></label>
      <label>Correo <input name="correo" type="email" [(ngModel)]="formulario.correo" required /></label>
      <label>
        Contraseña {{ formulario.id ? '(vacía = no cambia)' : '' }}
        <input name="password" type="password" [(ngModel)]="formulario.password" [required]="!formulario.id" minlength="6" />
      </label>
      <label>
        Rol
        <select name="rol" [(ngModel)]="formulario.rol">
          <option>SOLICITANTE</option>
          <option>ENCARGADO</option>
          <option>ADMINISTRADOR</option>
        </select>
      </label>
      @if (formulario.id) {
        <label>
          Estado
          <select name="estado" [(ngModel)]="formulario.estado">
            <option>ACTIVO</option>
            <option>INACTIVO</option>
          </select>
        </label>
      }
      <button [disabled]="f.invalid">Guardar</button>
      @if (formulario.id) {
        <button type="button" class="secundario" (click)="limpiar()">Cancelar</button>
      }
    </form>

    <!-- Listado de usuarios -->
    <table>
      <thead>
        <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        @for (u of usuarios(); track u.id) {
          <tr>
            <td>{{ u.nombre }}</td>
            <td>{{ u.correo }}</td>
            <td>{{ u.rol }}</td>
            <td><span class="estado">{{ u.estado }}</span></td>
            <td>
              <button class="secundario" (click)="editar(u)">Editar</button>
              @if (u.estado === 'ACTIVO') {
                <button class="peligro" (click)="desactivar(u)">Desactivar</button>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class Usuarios extends Pagina {
  // Datos de la tabla y del formulario
  usuarios = signal<Usuario[]>([]);
  formulario = nuevo();

  constructor() {
    super();
    this.cargar();
  }

  cargar() {
    this.api.usuarios().subscribe({ next: (d) => this.usuarios.set(d), error: this.mostrarError });
  }

  // Vacía el formulario
  limpiar() {
    this.formulario = nuevo();
  }

  // Copia el usuario al formulario
  editar(u: Usuario) {
    this.formulario = { ...u };
  }

  guardar() {
    this.ejecutar(this.api.guardarUsuario(this.formulario), 'Usuario guardado', () => this.limpiar());
  }

  // No se borra: queda INACTIVO
  desactivar(u: Usuario) {
    this.ejecutar(this.api.desactivarUsuario(u.id), 'Usuario desactivado');
  }
}
