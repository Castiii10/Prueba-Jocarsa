import { Injectable, PLATFORM_ID, Inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Swal, { SweetAlertIcon } from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  constructor(@Inject(PLATFORM_ID) private platformId: Object) { }

  private showAlert(title: string, text: string, icon: SweetAlertIcon) {
    if (isPlatformBrowser(this.platformId)) {
      Swal.fire({
        title,
        text,
        icon,
        confirmButtonColor: '#4CAF50', // Color primario de la app (verde)
        confirmButtonText: 'Aceptar',
        heightAuto: false // Evita saltos extraños en el layout
      });
    }
  }

  success(message: string, title: string = '¡Éxito!') {
    this.showAlert(title, message, 'success');
  }

  error(message: string, title: string = 'Error') {
    this.showAlert(title, message, 'error');
  }

  warning(message: string, title: string = 'Atención') {
    this.showAlert(title, message, 'warning');
  }

  info(message: string, title: string = 'Información') {
    this.showAlert(title, message, 'info');
  }

  // Para confirmaciones (Promise)
  confirm(title: string, text: string, confirmButtonText: string = 'Sí, continuar'): Promise<boolean> {
    if (isPlatformBrowser(this.platformId)) {
      return Swal.fire({
        title,
        text,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#4CAF50',
        cancelButtonColor: '#d33',
        confirmButtonText,
        cancelButtonText: 'Cancelar',
        heightAuto: false
      }).then((result) => {
        return result.isConfirmed;
      });
    }
    return Promise.resolve(false);
  }

  // Para input numérico
  promptNumber(title: string, text: string, initialValue: number): Promise<number | null> {
    if (isPlatformBrowser(this.platformId)) {
      return Swal.fire({
        title,
        text,
        input: 'number',
        inputValue: initialValue.toString(),
        showCancelButton: true,
        confirmButtonColor: '#4CAF50',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        inputValidator: (value) => {
          if (!value || parseFloat(value) <= 0) {
            return 'Por favor ingresa una cantidad válida mayor a 0';
          }
          return null;
        }
      }).then((result) => {
        if (result.isConfirmed && result.value) {
          return parseFloat(result.value);
        }
        return null;
      });
    }
    return Promise.resolve(null);
  }
}
