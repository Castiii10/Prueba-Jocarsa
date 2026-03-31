import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

// PrimeNG Imports
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { FloatLabelModule } from 'primeng/floatlabel';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule,
    ButtonModule,
    InputTextModule,
    PasswordModule,
    FloatLabelModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  credentials = {
    email: '',
    password: ''
  };
  error = '';

  constructor(private authService: AuthService, private router: Router, private notificationService: NotificationService) {}

  onSubmit() {
    this.authService.login(this.credentials).subscribe({
      next: (res) => {
        const userName = res.user?.name || '';
        this.notificationService.success('Has iniciado sesión correctamente.', `¡Hola de nuevo ${userName}!`);
        this.router.navigate(['/pantry']);
      },
      error: (err) => {
        this.error = err.error.message || 'Error al iniciar sesión';
      }
    });
  }
}
