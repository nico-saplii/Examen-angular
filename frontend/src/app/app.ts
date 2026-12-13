import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

// Componente principal: barra superior y zona de páginas
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <!-- Barra superior -->
    <header>
      <strong>LabBook IPVG</strong>
      <!-- El menú solo aparece con sesión iniciada -->
      @if (auth.usuario(); as u) {
        <nav>
          <a routerLink="/equipos" routerLinkActive="activo">Equipos</a>
          <a routerLink="/solicitudes" routerLinkActive="activo">Solicitudes</a>
          <a routerLink="/prestamos" routerLinkActive="activo">Préstamos</a>
          @if (u.rol === 'ADMINISTRADOR') {
            <a routerLink="/usuarios" routerLinkActive="activo">Usuarios</a>
          }
        </nav>
        <span>{{ u.nombre }} ({{ u.rol }})</span>
        <button class="secundario" (click)="salir()">Salir</button>
      }
    </header>
    <!-- Aquí se dibuja la página de la ruta actual -->
    <main><router-outlet /></main>
  `,
})
export class App {
  auth = inject(AuthService);
  private router = inject(Router);

  // Cierra la sesión y vuelve al login
  salir() {
    this.auth.cerrar();
    this.router.navigateByUrl('/login');
  }
}
