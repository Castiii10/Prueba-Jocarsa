import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService, Product, ProductAlerts } from '../../services/product.service';
import { NotificationService } from '../../services/notification.service';
import { ShoppingListService } from '../../services/shopping-list.service';
import { StatsService } from '../../services/stats.service';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';

@Component({
  selector: 'app-pantry-list',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule, TagModule, MessageModule],
  template: `
    <div class="pantry-container">
      <h2>Mi Despensa</h2>

      <div class="alerts-container" *ngIf="!loading">
        <p-message
          *ngIf="expiredCount > 0"
          severity="error"
          text="Tienes {{ expiredCount }} producto(s) caducado(s).">
        </p-message>

        <p-message
          *ngIf="upcomingCount > 0"
          severity="warn"
          text="Tienes {{ upcomingCount }} producto(s) que caducan en los próximos días.">
        </p-message>
      </div>

      <div *ngIf="loading" class="loading">Cargando productos...</div>
      
      <div *ngIf="!loading && products.length === 0" class="empty-state">
        <p>Tu despensa está vacía. ¡Escanea algunos productos!</p>
      </div>

      <div class="product-grid" *ngIf="!loading && products.length > 0">
        <div class="p-col" *ngFor="let product of products">
            <p-card [style]="{ width: '100%', overflow: 'hidden' }" styleClass="pantry-card">
                <ng-template pTemplate="header">
                    <div class="card-image-wrapper">
                        <img [src]="product.imageUrl || 'assets/no-image.png'" alt="{{ product.name }}" class="product-img"/>
                    </div>
                </ng-template>
                
                <ng-template pTemplate="title">
                    <div class="card-title">{{ product.name }}</div>
                </ng-template>
                
                <ng-template pTemplate="subtitle">
                    {{ product.brands }}
                </ng-template>
                
                <ng-template pTemplate="content">
                    <div class="product-details">
                        <div class="detail-row">
                            <i class="pi pi-box detail-icon"></i>
                            <p-tag [value]="product.quantity + ' ' + product.unit" severity="info" [rounded]="true"></p-tag>
                            <button pButton icon="pi pi-pencil" class="p-button-text p-button-sm p-button-rounded edit-btn-prime" (click)="editQuantity(product)"></button>
                        </div>
                        <div class="detail-row expiration-row" [ngClass]="getExpirationClass(product.expirationDate)">
                            <i class="pi pi-calendar detail-icon"></i>
                            <span class="expiration-date">{{ product.expirationDate | date:'dd/MM/yyyy' }}</span>
                        </div>
                    </div>
                </ng-template>
                
                <ng-template pTemplate="footer">
                    <div class="card-actions">
                        <p-button label="Consumir" icon="pi pi-check" [rounded]="true" styleClass="p-button-success consume-btn" (click)="consumeProduct(product._id!)"></p-button>
                        <p-button icon="pi pi-trash" [rounded]="true" severity="danger" (click)="deleteProduct(product._id!)"></p-button>
                    </div>
                </ng-template>
            </p-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pantry-container {
      padding: 1rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    h2 {
      text-align: center;
      color: #28a745;
      margin-bottom: 2rem;
    }
    .product-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.5rem;
    }
    
    /* PrimeNG Customization */
    :host ::ng-deep .pantry-card {
        height: 100%;
        display: flex;
        flex-direction: column;
    }
    :host ::ng-deep .pantry-card .p-card-body {
        flex-grow: 1;
        display: flex;
        flex-direction: column;
        padding: 1rem;
    }
    :host ::ng-deep .pantry-card .p-card-content {
        padding: 0;
        flex-grow: 1;
    }

    .card-image-wrapper {
        height: 180px;
        background: #f9f9f9;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
    }
    .product-img {
        max-height: 100%;
        max-width: 100%;
        object-fit: contain;
        padding: 10px;
    }
    
    .card-title {
        font-size: 1.2rem;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .product-details {
        margin-top: 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
    }
    
    .detail-row {
        display: flex;
        align-items: center;
        gap: 8px;
    }
    
    .detail-icon {
        font-size: 1.2rem;
        color: #6c757d;
    }
    
    .edit-btn-prime {
        width: 2rem;
        height: 2rem;
        color: #6c757d;
    }
    
    .expiration-row {
        font-weight: 500;
    }
    .expiration-row.expired { color: #dc3545; }
    .expiration-row.warning { color: #ffc107; }
    .expiration-row.good { color: #28a745; }
    
    .card-actions {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        margin-top: 1rem;
    }
    
    .consume-btn {
        flex-grow: 1;
        width: 100%;
    }
    
    /* Ajuste para que el botón consumir ocupe el espacio */
    :host ::ng-deep .consume-btn {
        width: 100%;
    }
    :host ::ng-deep .consume-btn .p-button {
        width: 100%;
    }

    .loading, .empty-state {
      text-align: center;
      padding: 2rem;
      color: #666;
    }
  `]
})
export class PantryListComponent implements OnInit {
  products: Product[] = [];
  loading = true;
  expiredCount = 0;
  upcomingCount = 0;

  constructor(
    private productService: ProductService,
    private notificationService: NotificationService,
    private shoppingService: ShoppingListService,
    private statsService: StatsService
  ) {}

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.loading = true;
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
        this.calculateAlertsFromProducts();
      },
      error: (err: any) => {
        console.error('Error cargando productos', err);
        this.loading = false;
      }
    });
  }

  private calculateAlertsFromProducts() {
    let expired = 0;
    let upcoming = 0;

    const today = new Date();

    this.products.forEach(product => {
      const expDate = new Date(product.expirationDate);
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays < 0) {
        expired++;
      } else if (diffDays >= 0 && diffDays <= 3) {
        upcoming++;
      }
    });

    this.expiredCount = expired;
    this.upcomingCount = upcoming;
  }

  getExpirationClass(dateStr: string): string {
    const expDate = new Date(dateStr);
    const today = new Date();
    
    // Diferencia en días
    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

    if (diffDays < 0) return 'expired'; // Ya caducó
    if (diffDays <= 7) return 'warning'; // Menos de una semana
    return 'good'; // Más de una semana
  }

  editQuantity(product: Product) {
    this.notificationService.promptNumber('Editar cantidad', `Introduce la nueva cantidad para ${product.name}`, product.quantity)
      .then((newQuantity) => {
        if (newQuantity !== null && newQuantity !== product.quantity) {
          const oldQuantity = product.quantity;
          product.quantity = newQuantity; // Optimistic update

          this.productService.updateProduct(product).subscribe({
            next: () => {
              // Éxito silencioso
            },
            error: (err: any) => {
              console.error('Error actualizando cantidad', err);
              product.quantity = oldQuantity; // Revertir cambios
              this.notificationService.error('Error al actualizar la cantidad');
            }
          });
        }
      });
  }

  consumeProduct(id: string) {
    const product = this.products.find(p => p._id === id);
    if (!product) return;

    this.notificationService.confirm('¿Has consumido este producto?', 'Confirmar consumo', 'Sí, consumido')
      .then((confirmed) => {
        if (confirmed) {
          // Log consumption stats
          this.statsService.logConsumption({
            productId: product._id,
            productName: product.name,
            quantity: product.quantity,
            status: 'consumed'
          }).subscribe({
            error: (err: any) => console.error('Error logging consumption stats:', err)
          });

          this.deleteProduct(id, true, false); // false = not wasted (already logged as consumed)
        }
      });
  }

  deleteProduct(id: string, skipConfirm = false, isWaste = true) {
    const product = this.products.find(p => p._id === id);

    if (skipConfirm) {
      this.performDelete(id);
    } else {
      this.notificationService.confirm('¿Seguro que quieres eliminar este producto?', 'Confirmar eliminación', 'Sí, eliminar')
        .then((confirmed) => {
          if (confirmed) {
            if (isWaste && product) {
               // Log waste stats
               this.statsService.logConsumption({
                productId: product._id,
                productName: product.name,
                quantity: product.quantity,
                status: 'wasted'
              }).subscribe({
                error: (err: any) => console.error('Error logging waste stats:', err)
              });
            }
            this.performDelete(id);
          }
        });
    }
  }

  private performDelete(id: string) {
    const productToDelete = this.products.find(p => p._id === id);

    this.productService.deleteProduct(id).subscribe({
      next: () => {
        this.products = this.products.filter(p => p._id !== id);
        this.calculateAlertsFromProducts();
        this.notificationService.success('Producto eliminado correctamente');

        if (productToDelete) {
          this.notificationService.confirm(
            '¿Añadir a la lista?', 
            `¿Quieres añadir ${productToDelete.name} a tu lista de la compra?`,
            'Sí, añadir'
          ).then(shouldAdd => {
            if (shouldAdd) {
              this.shoppingService.addItem({
                name: productToDelete.name,
                amount: 1,
                unit: 'ud',
                isChecked: false,
                category: productToDelete.category || 'General'
              }).subscribe({
                next: () => this.notificationService.success('Añadido a la lista'),
                error: () => this.notificationService.error('Error al añadir a la lista')
              });
            }
          });
       }
      },
      error: (err: any) => {
        console.error('Error eliminando producto', err);
        this.notificationService.error('No se pudo eliminar el producto');
      }
    });
  }
}
