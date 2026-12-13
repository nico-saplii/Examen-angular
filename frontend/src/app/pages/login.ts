// Página de inicio de sesión
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, mensajeError } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <!-- El botón se desactiva si faltan datos -->
    <form class="tarjeta angosta" #f="ngForm" (ngSubmit)="entrar()">
      <h2>Iniciar sesión</h2>
      <label>Correo <input name="correo" type="email" [(ngModel)]="correo" required /></label>
      <label>
        Contraseña <input name="password" type="password" [(ngModel)]="password" required />
      </label>
      <!-- Mensaje de error de la API -->
      @if (error()) {
        <p class="error">{{ error() }}</p>
      }
      <button [disabled]="f.invalid">Entrar</button>
    </form>
  `,
})
export class Login {
  // inject entrega los servicios que se necesitan
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  correo = '';
  password = '';
  error = signal('');

  // Llama al login; si resulta, guarda la sesión y abre Equipos
  entrar() {
    this.api.login(this.correo, this.password).subscribe({
      next: (sesion) => {
        this.auth.iniciar(sesion);
        this.router.navigateByUrl('/equipos');
      },
      error: (e) => this.error.set(mensajeError(e)),
    });
  }
}
