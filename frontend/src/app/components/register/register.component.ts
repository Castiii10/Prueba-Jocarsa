import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  user = {
    name: '',
    email: '',
    password: ''
  };
  error = '';

  constructor(private authService: AuthService, private router: Router, private notificationService: NotificationService) {}

  onSubmit() {
    this.authService.register(this.user).subscribe({
      next: (res) => {
        this.notificationService.success('¡Registro completado! Bienvenido.', 'Éxito');
        this.router.navigate(['/pantry']);
      },
      error: (err) => {
        this.error = err.error.message || 'Error al registrar usuario';
      }
    });
  }
}
