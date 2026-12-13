// Qué componente se muestra en cada dirección
import { Routes } from '@angular/router';
import { conSesion, soloAdmin } from './core/seguridad';
import { Equipos } from './pages/equipos';
import { Login } from './pages/login';
import { Prestamos } from './pages/prestamos';
import { Solicitudes } from './pages/solicitudes';
import { Usuarios } from './pages/usuarios';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'equipos', component: Equipos, canActivate: [conSesion] },
  { path: 'solicitudes', component: Solicitudes, canActivate: [conSesion] },
  { path: 'prestamos', component: Prestamos, canActivate: [conSesion] },
  // Requiere sesión y además ser administrador
  { path: 'usuarios', component: Usuarios, canActivate: [conSesion, soloAdmin] },
  // Cualquier otra dirección lleva a equipos
  { path: '**', redirectTo: 'equipos' },
];
