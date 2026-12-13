// Interceptor y guards
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

// Agrega el token a cada petición y vuelve al login si la sesión venció
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  if (token) req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  // Envía la petición y observa si vuelve un error
  return next(req).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && token) {
        auth.cerrar();
        router.navigateByUrl('/login');
      }
      return throwError(() => e);
    }),
  );
};

// Los guards solo ordenan la navegación; la seguridad real está en el backend
export const conSesion: CanActivateFn = () =>
  inject(AuthService).usuario() ? true : inject(Router).parseUrl('/login');

// Guard para la página de usuarios
export const soloAdmin: CanActivateFn = () =>
  inject(AuthService).usuario()?.rol === 'ADMINISTRADOR'
    ? true
    : inject(Router).parseUrl('/equipos');
