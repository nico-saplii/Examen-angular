import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { tokenInterceptor } from './core/seguridad';

// Servicios globales de la aplicación
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Navegación entre páginas
    provideRouter(routes),
    // HttpClient, pasando cada petición por el interceptor
    provideHttpClient(withInterceptors([tokenInterceptor])),
  ],
};
