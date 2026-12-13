// Código común de las páginas: mostrar mensajes y recargar después de una acción
import { HttpErrorResponse } from '@angular/common/http';
import { Directive, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService, mensajeError } from './api.service';
import { AuthService } from './auth.service';

@Directive()
export abstract class Pagina {
  protected api = inject(ApiService);
  protected auth = inject(AuthService);
  // Mensajes que se muestran en pantalla
  error = signal('');
  aviso = signal('');

  // Cada página define cómo cargar sus datos
  abstract cargar(): void;

  // Convierte el error de la API en un mensaje
  mostrarError = (e: HttpErrorResponse) => this.error.set(mensajeError(e));

  // Ejecuta una acción, muestra el resultado y recarga la lista
  ejecutar(peticion: Observable<unknown>, exito: string, despues?: () => void) {
    this.error.set('');
    this.aviso.set('');
    // subscribe envía la petición y espera la respuesta
    peticion.subscribe({
      next: (r) => {
        this.aviso.set((r as { mensaje?: string })?.mensaje ?? exito);
        despues?.();
        this.cargar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarError(e);
        this.cargar(); // los datos pueden haber cambiado
      },
    });
  }
}
