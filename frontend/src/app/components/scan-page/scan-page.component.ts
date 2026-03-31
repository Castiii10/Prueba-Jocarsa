import { Component, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ScannerComponent } from '../scanner/scanner.component';
import { OpenFoodFactsService, ProductData } from '../../services/open-food-facts';
import { ProductService, Product } from '../../services/product.service';
import { NotificationService } from '../../services/notification.service';
import { LucideAngularModule, Apple, Carrot, Beef, Fish, Croissant, Egg, Milk } from 'lucide-angular';

// PrimeNG Imports
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-scan-page',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    ScannerComponent, 
    LucideAngularModule,
    InputNumberModule,
    ToastModule,
    CardModule,
    ButtonModule
  ],
  providers: [MessageService],
  template: `
    <p-toast></p-toast>
    <!-- 1. ESCÁNER: Se muestra si no hay producto, no carga y no estamos en manual -->
    <div class="scanner-section" *ngIf="!scannedProduct && !isLoading && !showManualForm">
      <app-scanner (scanSuccess)="handleScan($event)"></app-scanner>
      
      <!-- NUEVA SECCIÓN: Productos sin código -->
      <div class="no-code-section">
        <h3>Productos sin código</h3>
        <div class="category-buttons">
          <button class="cat-btn" (click)="openCategoryForm('Fruta')">
            <div class="icon-circle"><lucide-icon [img]="icons.Apple" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Fruta</span>
          </button>
          <button class="cat-btn" (click)="openCategoryForm('Verdura')">
            <div class="icon-circle"><lucide-icon [img]="icons.Carrot" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Verdura</span>
          </button>
          <button class="cat-btn" (click)="openCategoryForm('Carne')">
            <div class="icon-circle"><lucide-icon [img]="icons.Beef" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Carne</span>
          </button>
          <button class="cat-btn" (click)="openCategoryForm('Pescado')">
            <div class="icon-circle"><lucide-icon [img]="icons.Fish" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Pescado</span>
          </button>
          <button class="cat-btn" (click)="openCategoryForm('Panadería')">
            <div class="icon-circle"><lucide-icon [img]="icons.Croissant" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Panadería</span>
          </button>
          <button class="cat-btn" (click)="openCategoryForm('Huevos')">
            <div class="icon-circle"><lucide-icon [img]="icons.Egg" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Huevos</span>
          </button>
          <button class="cat-btn" (click)="openCategoryForm('Lácteos')">
            <div class="icon-circle"><lucide-icon [img]="icons.Milk" [strokeWidth]="1.5"></lucide-icon></div>
            <span>Lácteos</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 2. FORMULARIO MANUAL (Producto No Encontrado o Sin Código) -->
    <div class="manual-form-container" *ngIf="showManualForm">
      <button class="back-btn" (click)="resetScan()">← Cancelar</button>
      
      <p-card styleClass="manual-card">
        <ng-template pTemplate="title">
            <span *ngIf="!isCategoryMode">📝 Añadir Nuevo Producto</span>
            <span *ngIf="isCategoryMode">📸 Añadir {{ manualCategory }}</span>
        </ng-template>

        <div class="alert-box" *ngIf="!isCategoryMode">
          ⚠️ <strong>Producto no encontrado</strong>
          <p>No hemos encontrado este código en la base de datos. ¡Añádelo tú mismo!</p>
        </div>
        
        <div class="form-group" *ngIf="!isCategoryMode">
          <label>Código de Barras:</label>
          <input type="text" [value]="manualBarcode" disabled class="form-control disabled">
        </div>

        <div class="form-group">
          <label>Nombre del Producto:</label>
          <input type="text" [(ngModel)]="manualProductName" placeholder="Ej: Manzanas Golden" class="form-control">
        </div>

        <div class="form-group">
          <label>📸 Foto del Producto:</label>
          
          <div class="photo-upload-area" (click)="fileInput.click()">
            <img *ngIf="manualImage" [src]="manualImage" class="preview-img">
            <div *ngIf="!manualImage" class="placeholder">
              <span>📷 Toca para hacer foto</span>
            </div>
          </div>
          <!-- Input oculto para captura de cámara/archivo -->
          <input #fileInput type="file" accept="image/*" capture="environment" (change)="onFileSelected($event)" style="display: none">
        </div>

        <div class="form-row">
          <div class="form-group half">
            <label>Cantidad:</label>
            <div class="input-group-prime">
              <p-inputNumber [(ngModel)]="quantity" [showButtons]="true" buttonLayout="horizontal" 
                inputId="horizontal" spinnerMode="horizontal" [step]="1" [min]="0"
                decrementButtonClass="p-button-secondary" incrementButtonClass="p-button-secondary" 
                incrementButtonIcon="pi pi-plus" decrementButtonIcon="pi pi-minus">
              </p-inputNumber>
              <select [(ngModel)]="unit" class="form-control unit-select">
                <option value="ud">Ud</option>
                <option value="g">g</option>
                <option value="kg">kg</option>
                <option value="ml">ml</option>
                <option value="L">L</option>
              </select>
            </div>
          </div>
          <div class="form-group half">
            <label>Caducidad:</label>
            <input type="date" [(ngModel)]="expirationDate" class="form-control">
          </div>
        </div>

        <ng-template pTemplate="footer">
            <button pButton [label]="isSaving ? 'Guardando...' : '💾 Guardar Producto'" 
                (click)="saveManualProduct()" 
                [disabled]="isSaving || !manualProductName || !expirationDate"
                [loading]="isSaving"
                class="full-width-btn">
            </button>
        </ng-template>
      </p-card>
    </div>

    <!-- 3. DETALLES PRODUCTO (Encontrado en API) -->
    <div class="product-details" *ngIf="scannedProduct">
      <button class="back-btn" (click)="resetScan()">← Escanear otro</button>
      
      <p-card [header]="scannedProduct.product_name" [subheader]="scannedProduct.brands" styleClass="product-card">
        <ng-template pTemplate="header" *ngIf="scannedProduct.image_url">
            <div style="text-align: center; background: #f9f9f9; padding: 1rem;">
                <img [src]="scannedProduct.image_url" alt="Imagen del producto" style="height: 200px; object-fit: contain; max-width: 100%;">
            </div>
        </ng-template>
        
        <div class="info-content">
          <p><strong>Categoría:</strong> {{ scannedProduct.categories }}</p>
          <p><strong>Código:</strong> {{ scannedProduct._id }}</p>
          <p *ngIf="scannedProduct.nutriscore_grade">
            <strong>NutriScore:</strong> <span class="badge">{{ scannedProduct.nutriscore_grade | uppercase }}</span>
          </p>
        </div>
        
        <div class="form-section">
          <div class="form-group">
            <label>Cantidad:</label>
            <div class="input-group-prime">
              <p-inputNumber [(ngModel)]="quantity" [showButtons]="true" buttonLayout="horizontal" 
                inputId="horizontal" spinnerMode="horizontal" [step]="1" [min]="0"
                decrementButtonClass="p-button-secondary" incrementButtonClass="p-button-secondary" 
                incrementButtonIcon="pi pi-plus" decrementButtonIcon="pi pi-minus">
              </p-inputNumber>
              <select [(ngModel)]="unit" class="form-control unit-select">
                <option value="ud">Ud</option>
                <option value="g">g</option>
                <option value="kg">kg</option>
                <option value="ml">ml</option>
                <option value="L">L</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Fecha Caducidad:</label>
            <input type="date" [(ngModel)]="expirationDate" class="form-control">
          </div>
        </div>

        <ng-template pTemplate="footer">
            <button pButton label="Añadir a Despensa" icon="pi pi-check" (click)="addToPantry()" [loading]="isSaving" class="full-width-btn"></button>
        </ng-template>
      </p-card>
    </div>

    <!-- 4. ESTADOS DE CARGA Y ERROR -->
    <div class="loading" *ngIf="isLoading">
      <div class="spinner"></div>
      <p>Buscando producto...</p>
    </div>
    
    <!-- Solo mostramos error si NO estamos en modo manual -->
    <div class="error" *ngIf="errorMessage && !showManualForm">{{ errorMessage }}</div>
  `,
  styles: [`
    .back-btn {
      background: none;
      border: none;
      color: #666;
      cursor: pointer;
      font-size: 1rem;
      margin-bottom: 1rem;
    }
    .card {
      border: 1px solid #ddd;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
      background: white;
      margin-bottom: 1rem;
    }
    .card img {
      width: 100%;
      height: 200px;
      object-fit: contain;
      background: #f9f9f9;
      padding: 1rem;
    }
    .info {
      padding: 1rem;
      border-bottom: 1px solid #eee;
    }
    .form-section {
      padding: 1rem;
      background: #f8f9fa;
    }
    .form-group {
      margin-bottom: 1rem;
    }
    .form-row {
      display: flex;
      gap: 15px; /* Aumentado espacio entre columnas */
      flex-wrap: wrap;
    }
    .form-group.half {
      flex: 1;
      min-width: 250px; /* Aumentado para forzar wrap antes */
    }
    
    /* Media query para móviles */
    @media (max-width: 600px) {
      .form-row {
        flex-direction: column;
        gap: 1rem;
      }
      .form-group.half {
        width: 100%;
        min-width: 0; /* Reset min-width en móvil */
      }
    }

    .input-group {
      display: flex;
      gap: 5px;
      width: 100%;
      align-items: center;
      position: relative;
      z-index: 1;
    }
    .qty-btn {
      background-color: #e9ecef;
      border: 1px solid #ced4da;
      color: #495057;
      font-weight: bold;
      width: 40px;
      height: 38px; /* Match form-control height approx */
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      border-radius: 4px;
      font-size: 1.2rem;
      padding: 0;
      z-index: 2;
    }
    .qty-btn:active {
      background-color: #dde2e6;
    }
    .input-group input {
      flex: 1;
      min-width: 50px;
      text-align: center;
      -moz-appearance: textfield; /* Remove browser spinners */
      z-index: 2;
    }
    .input-group input::-webkit-outer-spin-button,
    .input-group input::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    .form-control.unit-select {
      width: 80px;
      flex: 0 0 auto;
    }
    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: bold;
    }
    .form-control {
      width: 100%;
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 1rem;
      box-sizing: border-box; /* Importante para padding */
    }
    .form-control.disabled {
      background: #e9ecef;
      color: #6c757d;
    }
    .badge {
      background: #eee;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: bold;
    }
    .actions {
      margin-top: 1rem;
      text-align: center;
    }
    .add-btn {
      background-color: #007bff;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 4px;
      font-size: 1.1rem;
      cursor: pointer;
      width: 100%;
    }
    .add-btn:disabled {
      background-color: #ccc;
    }
    .error {
      color: #dc3545;
      text-align: center;
      margin-top: 1rem;
      padding: 1rem;
      background: #ffe6e6;
      border-radius: 4px;
    }
    .loading {
      text-align: center;
      margin-top: 2rem;
      color: #666;
    }
    .spinner {
      border: 4px solid #f3f3f3;
      border-top: 4px solid #3498db;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto 1rem auto;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    
    /* Estilos Manuales */
    .manual-card {
      padding: 1.5rem;
    }
    .alert-box {
      background: #fff3cd;
      color: #856404;
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
    }
    .photo-upload-area {
      border: 2px dashed #ccc;
      border-radius: 8px;
      height: 150px;
      display: flex;
      justify-content: center;
      align-items: center;
      cursor: pointer;
      background: #f8f9fa;
      overflow: hidden;
      position: relative;
    }
    .photo-upload-area:hover {
      background: #e9ecef;
      border-color: #aaa;
    }
    .preview-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .placeholder {
      color: #666;
      font-weight: bold;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
    }

    /* Estilos para Productos sin código */
    .no-code-section {
      margin-top: 2rem;
      text-align: center;
    }
    .no-code-section h3 {
      margin-bottom: 1rem;
      color: #333;
      font-size: 1.1rem;
    }
    .category-buttons {
      display: flex;
      justify-content: center;
      gap: 15px;
      flex-wrap: wrap;
      padding-bottom: 1rem;
    }
    .cat-btn {
      background: none;
      border: none;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      transition: transform 0.2s;
      padding: 0;
    }
    .cat-btn:active {
      transform: scale(0.95);
    }
    .icon-circle {
      width: 50px;
      height: 50px;
      background-color: #fff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #555;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      border: 1px solid #eee;
      transition: all 0.2s;
    }
    .cat-btn:hover .icon-circle {
      border-color: #007bff;
      color: #007bff;
      box-shadow: 0 4px 12px rgba(0,123,255,0.2);
    }
    .cat-btn span {
      font-size: 0.85rem;
      color: #666;
      font-weight: 500;
    }
    
    /* PrimeNG Customizations */
    .input-group-prime {
      display: flex;
      gap: 10px;
      align-items: center;
      width: 100%;
    }
    ::ng-deep .p-inputnumber-input {
        width: 60px !important;
        text-align: center;
    }
    ::ng-deep .p-inputnumber {
        width: auto !important;
    }
    .full-width-btn {
        width: 100%;
    }
    .info-content {
        padding: 1rem;
    }
    ::ng-deep .manual-card .p-card-body,
    ::ng-deep .product-card .p-card-body {
        padding: 1rem;
    }
    ::ng-deep .manual-card .p-card-content,
    ::ng-deep .product-card .p-card-content {
        padding-top: 0;
    }
  `]
})
export class ScanPageComponent {
  @ViewChild('fileInput') fileInput!: ElementRef;
  
  scannedProduct: ProductData | null = null;
  isLoading = false;
  errorMessage = '';
  
  quantity: number = 1;
  unit: 'ud' | 'g' | 'kg' | 'ml' | 'L' = 'ud';
  expirationDate: string = '';
  isSaving = false;

  // Variables para modo manual
  showManualForm = false;
  manualBarcode = '';
  manualProductName = '';
  manualImage: string | null = null;

  // Variables para modo categoría (sin código)
  isCategoryMode = false;
  manualCategory = '';
  icons = { Apple, Carrot, Beef, Fish, Croissant, Egg, Milk };

  constructor(
    private offService: OpenFoodFactsService,
    private productService: ProductService,
    private notificationService: NotificationService,
    private messageService: MessageService
  ) {}

  handleScan(barcode: string) {
    this.isLoading = true;
    this.errorMessage = '';
    this.showManualForm = false;
    this.unit = 'ud'; // Reset unit default
    
    // Verificar si ya tenemos este producto para sugerir la unidad
    this.productService.checkProductByBarcode(barcode).subscribe({
      next: (products) => {
        if (products && products.length > 0) {
          // Tomamos la unidad del primer producto encontrado (asumiendo consistencia o el más reciente)
          const existingUnit = products[0].unit;
          if (existingUnit) {
            this.unit = existingUnit;
            this.messageService.add({ severity: 'info', summary: 'Unidad sugerida', detail: `Ya tienes este producto registrado en '${existingUnit}'.` });
          }
        }
      },
      error: (err) => console.log('Error verificando producto existente:', err)
    });

    this.offService.getProduct(barcode).subscribe({
      next: (product) => {
        this.isLoading = false;
        if (product) {
          this.scannedProduct = product;
          this.quantity = 1;
          this.expirationDate = '';
        } else {
          // PRODUCTO NO ENCONTRADO -> MODO MANUAL
          this.activateManualMode(barcode);
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error al escanear:', err);
        // Si falla la red, también podemos ofrecer manual
        this.activateManualMode(barcode);
      }
    });
  }

  activateManualMode(barcode: string) {
    this.showManualForm = true;
    this.isCategoryMode = false; // Asegurar que no es modo categoría
    this.manualBarcode = barcode;
    this.manualProductName = '';
    this.manualImage = null;
    this.quantity = 1;
    this.expirationDate = '';
    console.log('Activando modo manual para:', barcode);
  }

  openCategoryForm(category: string) {
    this.isCategoryMode = true;
    this.manualCategory = category;
    this.showManualForm = true;
    
    // Reset inputs
    this.manualBarcode = '';
    this.manualProductName = '';
    this.manualImage = null;
    this.quantity = 1;
    this.expirationDate = '';

    // Activar cámara automáticamente
    setTimeout(() => {
      if (this.fileInput) {
        this.fileInput.nativeElement.click();
      }
    }, 100);
  }

  resetScan() {
    this.scannedProduct = null;
    this.showManualForm = false;
    this.errorMessage = '';
    this.quantity = 1;
    this.unit = 'ud';
    this.expirationDate = '';
    this.manualImage = null;
    
    // Reset category mode
    this.isCategoryMode = false;
    this.manualCategory = '';
  }

  // Manejo de Fotos
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.compressImage(file);
    }
  }

  compressImage(file: File) {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event: any) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Redimensionar a máx 800px
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Comprimir a JPEG calidad 0.7
        this.manualImage = canvas.toDataURL('image/jpeg', 0.7);
      };
    };
  }

  // Guardar desde modo manual
  saveManualProduct() {
    if (!this.manualProductName || !this.expirationDate) return;
    
    this.isSaving = true;

    // Lógica para barcode y categoría
    const barcode = this.isCategoryMode ? Date.now().toString() : this.manualBarcode;
    const category = this.isCategoryMode ? this.manualCategory : 'Manual';
    const brands = this.isCategoryMode ? 'Sin Código' : 'Marca Blanca / Desconocida';

    const newProduct: Product = {
      name: this.manualProductName,
      barcode: barcode,
      expirationDate: this.expirationDate,
      quantity: this.quantity,
      unit: this.unit,
      category: category,
      imageUrl: this.manualImage || undefined, // Enviar Base64
      brands: brands,
      nutriscore: ''
    };

    this.saveToBackend(newProduct);
  }

  // Guardar desde modo automático
  addToPantry() {
    if (!this.scannedProduct) return;
    
    if (!this.expirationDate) {
      this.messageService.add({ severity: 'warn', summary: 'Fecha requerida', detail: 'Por favor, introduce la fecha de caducidad del producto.' });
      return;
    }

    const newProduct: Product = {
      name: this.scannedProduct.product_name,
      barcode: this.scannedProduct._id,
      expirationDate: this.expirationDate,
      quantity: this.quantity,
      unit: this.unit,
      category: this.scannedProduct.categories?.split(',')[0] || 'General',
      imageUrl: this.scannedProduct.image_url,
      nutriscore: this.scannedProduct.nutriscore_grade,
      brands: this.scannedProduct.brands
    };

    this.saveToBackend(newProduct);
  }

  private saveToBackend(product: Product) {
    this.isSaving = true;
    this.productService.addProduct(product).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.messageService.add({ severity: 'success', summary: 'Guardado', detail: 'Producto añadido a tu despensa' });
        this.resetScan();
      },
      error: (err) => {
        this.isSaving = false;
        console.error('Error guardando producto:', err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar el producto. Inténtalo de nuevo.' });
      }
    });
  }
}