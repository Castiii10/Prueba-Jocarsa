import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';
import { LucideAngularModule, Leaf, ScanBarcode, Package, ChefHat, ShoppingCart, LogOut, Sprout } from 'lucide-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, LucideAngularModule],
  template: `
    <header>
      <a routerLink="/" class="brand-link">
        <lucide-icon [img]="LeafIcon" class="brand-icon" stroke="white"></lucide-icon>
        <h1>
          <ng-container *ngIf="authService.currentUser$ | async as user; else defaultTitle">
            <span class="brand-text">EcoDespensa</span> <span class="user-text">de {{ user.name }}</span>
          </ng-container>
          <ng-template #defaultTitle><span class="brand-text">EcoDespensa</span></ng-template>
        </h1>
      </a>
      <nav *ngIf="authService.isAuthenticated$ | async">
        <a routerLink="/scan" routerLinkActive="active">
          <lucide-icon [img]="ScanIcon" size="18"></lucide-icon> Escanear
        </a>
        <a routerLink="/pantry" routerLinkActive="active">
          <lucide-icon [img]="PantryIcon" size="18"></lucide-icon> Mi Despensa
        </a>
        <a routerLink="/recipes" routerLinkActive="active">
          <lucide-icon [img]="RecipeIcon" size="18"></lucide-icon> Recetas
        </a>
        <a routerLink="/shopping-list" routerLinkActive="active">
          <lucide-icon [img]="ListIcon" size="18"></lucide-icon> Lista
        </a>
        <a routerLink="/eco" routerLinkActive="active">
          <lucide-icon [img]="EcoIcon" size="18"></lucide-icon> Eco
        </a>
        <a (click)="logout()" class="logout-btn" title="Cerrar Sesión">
          <lucide-icon [img]="LogoutIcon" size="18"></lucide-icon>
        </a>
      </nav>
    </header>
    
    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    header {
      background: linear-gradient(90deg, #28a745, #20c997);
      color: white;
      height: 70px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 2rem;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .brand-link {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: inherit;
      cursor: pointer;
    }
    .brand-icon {
      display: flex;
      align-items: center;
    }
    h1 {
      margin: 0;
      font-size: 1.5rem;
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .brand-text {
      font-weight: 800;
      letter-spacing: 0.5px;
    }
    .user-text {
      font-weight: 400;
      font-style: italic;
      font-size: 0.85em;
      opacity: 0.9;
    }
    nav {
      display: flex;
      gap: 1rem;
      align-items: center;
    }
    nav a {
      color: white;
      text-decoration: none;
      padding: 8px 16px;
      border-radius: 20px;
      background-color: rgba(255,255,255,0.2);
      transition: all 0.2s;
      cursor: pointer;
      font-size: 0.9rem;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    nav a:hover {
      background-color: rgba(255,255,255,0.3);
      transform: translateY(-1px);
    }
    nav a.active {
      background-color: white;
      color: #28a745;
      font-weight: bold;
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    .logout-btn {
      background-color: rgba(220, 53, 69, 0.2) !important;
      color: white; /* Mantener blanco para contraste o usar rojo si fondo es claro */
      padding: 0 !important;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50% !important;
      border: 1px solid rgba(255, 255, 255, 0.3);
      font-size: 1.2rem !important;
    }
    .logout-btn:hover {
      background-color: #dc3545 !important;
      border-color: #dc3545;
      transform: scale(1.05);
    }
    main {
      padding: 2rem 1rem;
      max-width: 1200px;
      margin: 0 auto;
    }
  `]
})
export class App {
  readonly LeafIcon = Leaf;
  readonly ScanIcon = ScanBarcode;
  readonly PantryIcon = Package;
  readonly RecipeIcon = ChefHat;
  readonly ListIcon = ShoppingCart;
  readonly EcoIcon = Sprout;
  readonly LogoutIcon = LogOut;

  constructor(public authService: AuthService) {}

  logout() {
    this.authService.logout();
  }
}
