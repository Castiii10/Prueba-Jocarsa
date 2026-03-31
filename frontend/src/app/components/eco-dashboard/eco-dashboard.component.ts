import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatsService, DashboardStats } from '../../services/stats.service';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { LucideAngularModule, Sprout } from 'lucide-angular';

@Component({
  selector: 'app-eco-dashboard',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule, LucideAngularModule],
  template: `
    <div class="dashboard-container fadein animation-duration-500">
      <div class="header-section">
        <h2>
          <lucide-icon [img]="EcoIcon" size="32" class="title-icon" stroke="#28a745"></lucide-icon>
          Eco Dashboard
        </h2>
        <p class="subtitle">Tu impacto positivo en el planeta</p>
      </div>

      <div *ngIf="loading" class="loading-state">
        <i class="pi pi-spin pi-spinner text-4xl text-green-500"></i>
        <p>Calculando tu huella ecológica...</p>
      </div>

      <div *ngIf="!loading && stats" class="dashboard-grid">
        
        <!-- 1. Anillo de Progreso -->
        <p-card styleClass="stat-card ring-card">
          <h3>Aprovechamiento Mensual</h3>
          <div class="progress-ring-container">
            <svg class="progress-ring" width="160" height="160">
              <circle
                class="progress-ring__circle-bg"
                stroke="#e6e6e6"
                stroke-width="12"
                fill="transparent"
                r="70"
                cx="80"
                cy="80"
              />
              <circle
                class="progress-ring__circle"
                [attr.stroke-dasharray]="circumference + ' ' + circumference"
                [attr.stroke-dashoffset]="dashOffset"
                stroke-width="12"
                fill="transparent"
                r="70"
                cx="80"
                cy="80"
              />
              <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" class="percentage-text">
                {{ stats.utilizationPercentage | number:'1.0-0' }}%
              </text>
            </svg>
          </div>
          <p class="stat-desc">Productos consumidos vs. total finalizado</p>
        </p-card>

        <!-- 2. Contador Total -->
        <p-card styleClass="stat-card counter-card">
          <h3>Has salvado</h3>
          <div class="big-number text-green-600">{{ stats.savedCountMonth }}</div>
          <p class="unit-label">Productos este mes</p>
          
          <div class="message-box" [ngClass]="getMessageClass()">
            <i class="pi" [ngClass]="getMessageIcon()"></i>
            <span>{{ dynamicMessage }}</span>
          </div>
        </p-card>

        <!-- 3. Histórico Simple -->
        <p-card styleClass="stat-card history-card">
          <h3>Histórico (4 Semanas)</h3>
          <div class="bar-chart">
            <div class="chart-row" *ngFor="let week of stats.weeklyHistory">
              <span class="week-label">{{ week.label }}</span>
              <div class="bars-container">
                <!-- Barra Salvados -->
                <div class="bar-group" *ngIf="getMaxValue() > 0">
                    <div class="bar saved" [style.width.%]="(week.saved / getMaxValue()) * 100" [title]="'Salvados: ' + week.saved"></div>
                    <span class="bar-value" *ngIf="week.saved > 0">{{ week.saved }}</span>
                </div>
                 <!-- Barra Desperdiciados (opcional visualización, user pidió solo salvados pero comparar es útil) -->
                 <!-- El usuario pidió "comparar productos salvados", así que nos enfocamos en eso, 
                      pero mostrar desperdicio da contexto. Lo dejaremos simple solo salvados como pide el requisito principal, 
                      o stacked? "compare los productos salvados" -> Solo barra verde. -->
              </div>
            </div>
            <div *ngIf="getMaxValue() === 0" class="no-data-chart">
                Sin datos suficientes
            </div>
          </div>
        </p-card>

      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      padding: 1rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    .header-section {
      margin-bottom: 2rem;
      text-align: center;
    }
    .header-section h2 {
      color: #2e7d32;
      margin-bottom: 0.5rem;
      font-size: 2rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    .title-icon {
      display: flex;
      align-items: center;
    }
    .subtitle {
      color: #6c757d;
      margin-top: 0;
    }
    .loading-state {
      text-align: center;
      padding: 3rem;
    }
    
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.5rem;
    }

    /* Progress Ring */
    .progress-ring-container {
      display: flex;
      justify-content: center;
      margin: 1.5rem 0;
    }
    .progress-ring__circle {
      transition: stroke-dashoffset 0.5s ease-in-out;
      transform: rotate(-90deg);
      transform-origin: 50% 50%;
      stroke: #4caf50;
    }
    .percentage-text {
      font-size: 2rem;
      font-weight: bold;
      fill: #333;
    }

    /* Counter Card */
    .counter-card {
        text-align: center;
    }
    .big-number {
        font-size: 5rem;
        font-weight: 800;
        line-height: 1;
        margin: 1rem 0;
    }
    .unit-label {
        font-size: 1.2rem;
        color: #666;
        margin-bottom: 1.5rem;
    }
    .message-box {
        background: #f0f9ff;
        border-radius: 8px;
        padding: 1rem;
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: left;
        border-left: 4px solid #0288d1;
    }
    .message-box.expert {
        background: #e8f5e9;
        border-left-color: #2e7d32;
        color: #1b5e20;
    }
    .message-box.warning {
        background: #fff3e0;
        border-left-color: #ef6c00;
        color: #e65100;
    }
    .message-box i {
        font-size: 1.5rem;
    }

    /* Bar Chart */
    .bar-chart {
        margin-top: 1rem;
    }
    .chart-row {
        display: flex;
        align-items: center;
        margin-bottom: 1rem;
    }
    .week-label {
        width: 80px;
        font-size: 0.9rem;
        color: #666;
    }
    .bars-container {
        flex: 1;
        background: #f5f5f5;
        height: 24px;
        border-radius: 12px;
        overflow: hidden;
        position: relative;
    }
    .bar {
        height: 100%;
        border-radius: 0 12px 12px 0;
        transition: width 1s ease-out;
    }
    .bar.saved {
        background: #66bb6a;
    }
    .bar-value {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 0.8rem;
        color: #333;
        font-weight: bold;
    }
    .no-data-chart {
        text-align: center;
        color: #999;
        font-style: italic;
        padding: 2rem;
    }
    
    ::ng-deep .stat-card .p-card {
        height: 100%;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06);
    }
    ::ng-deep .stat-card .p-card-title {
        font-size: 1.25rem;
        text-align: center;
    }
  `]
})
export class EcoDashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  loading = true;
  dynamicMessage = '';
  
  // Progress Ring config
  radius = 70;
  circumference = 2 * Math.PI * this.radius;
  dashOffset = this.circumference;
  readonly EcoIcon = Sprout;

  constructor(private statsService: StatsService) {}

  ngOnInit() {
    this.loadStats();
  }

  loadStats() {
    this.loading = true;
    this.statsService.getDashboardStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.loading = false;
        this.updateProgressRing(data.utilizationPercentage);
        this.setDynamicMessage(data);
      },
      error: (err) => {
        console.error('Error loading stats', err);
        this.loading = false;
      }
    });
  }

  updateProgressRing(percentage: number) {
    const progress = percentage / 100;
    this.dashOffset = this.circumference - (progress * this.circumference);
  }

  setDynamicMessage(data: DashboardStats) {
    if (data.savedCountWeek > 10) {
      this.dynamicMessage = '¡Héroe EcoDespensa! Has evitado un gran desperdicio esta semana.';
    } else if (data.utilizationPercentage > 80) {
      this.dynamicMessage = '¡Nivel Experto! Tu despensa está en equilibrio perfecto.';
    } else if (data.utilizationPercentage >= 50) {
      this.dynamicMessage = 'Buen trabajo, pero algunos productos se te están escapando. ¡Revisa tus alertas!';
    } else {
      this.dynamicMessage = '¡Ánimo! Intenta planificar mejor tus compras para reducir el desperdicio.';
    }
  }

  getMessageClass() {
    if (!this.stats) return '';
    if (this.stats.savedCountWeek > 10 || this.stats.utilizationPercentage > 80) return 'expert';
    if (this.stats.utilizationPercentage >= 50) return 'warning';
    return '';
  }

  getMessageIcon() {
    if (!this.stats) return 'pi-info-circle';
    if (this.stats.savedCountWeek > 10) return 'pi-star-fill';
    if (this.stats.utilizationPercentage > 80) return 'pi-check-circle';
    if (this.stats.utilizationPercentage >= 50) return 'pi-exclamation-circle';
    return 'pi-info-circle';
  }

  getMaxValue(): number {
    if (!this.stats || this.stats.weeklyHistory.length === 0) return 0;
    return Math.max(...this.stats.weeklyHistory.map(w => w.saved));
  }
}
