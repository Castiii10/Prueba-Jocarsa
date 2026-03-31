import { Component, EventEmitter, Output, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { BarcodeFormat } from '@zxing/library';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-scanner',
  standalone: true,
  imports: [CommonModule, ZXingScannerModule, FormsModule],
  template: `
    <div class="scanner-container">
      <div class="scanner-card">
        <svg class="scanner-illustration" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="50" fill="#f1f8e9"/>
          <path d="M40 40h40v40h-40z" fill="#fff" stroke="#4caf50" stroke-width="2" rx="4"/>
          <path d="M48 48h4v24h-4zM56 48h2v24h-2zM62 48h6v24h-6zM72 48h2v24h-2z" fill="#333"/>
          <path d="M35 60h50" stroke="#ff5722" stroke-width="2" stroke-dasharray="4 2"/>
        </svg>
        <h2>Escanear Producto</h2>
        
        <!-- Selector de cámara (si hay múltiples) -->
        <div class="camera-select" *ngIf="availableDevices.length > 1">
          <label>Cámara: </label>
          <select (change)="onDeviceSelectChange($event)">
            <option value="" [selected]="!currentDevice">Sin cámara seleccionada</option>
            <option *ngFor="let device of availableDevices" [value]="device.deviceId" [selected]="currentDevice && device.deviceId === currentDevice.deviceId">
              {{ device.label || 'Cámara ' + (availableDevices.indexOf(device) + 1) }}
            </option>
          </select>
        </div>

        <div class="scanner-wrapper" *ngIf="isEnabled">
          <zxing-scanner
            [formats]="allowedFormats"
            [device]="currentDevice"
            [tryHarder]="true"
            (scanSuccess)="onCodeResult($event)"
            (camerasFound)="onCamerasFound($event)"
            (permissionResponse)="onHasPermission($event)"
            (scanError)="onScanError($event)"
          ></zxing-scanner>
        </div>

        <div class="controls">
          <button (click)="toggleScanner()" class="btn-primary">
            <span class="material-icons">photo_camera</span>
            {{ isEnabled ? 'Detener Escáner' : 'Iniciar Escáner' }}
          </button>
          <button class="btn-outline" (click)="toggleManualEntry()">
            {{ showManualEntry ? 'Cancelar Manual' : 'Introducir Manualmente' }}
          </button>
        </div>

        <!-- Entrada Manual -->
        <div class="manual-entry" *ngIf="showManualEntry">
          <input 
            type="text" 
            [(ngModel)]="manualBarcode" 
            placeholder="Ej: 8410000001015" 
            (keyup.enter)="submitManualCode()"
            class="manual-input"
          >
          <button (click)="submitManualCode()" class="search-btn">Buscar</button>
        </div>

        <p class="hint" *ngIf="isEnabled">
          💡 <strong>Consejos:</strong>
          <br>1. Asegúrate de tener <strong>buena iluminación</strong>.
          <br>2. Mantén el código <strong>quieto y centrado</strong> en el recuadro.
          <br>3. Evita reflejos o sombras sobre el código.
          <br>4. Acerca o aleja lentamente el producto hasta que enfoque.
        </p>

        <p *ngIf="lastResult" class="result-text">
          Último código: <strong>{{ lastResult }}</strong>
        </p>
        
        <p *ngIf="hasPermission === false" class="error-text">
          ⛔ No se ha concedido permiso para usar la cámara.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .scanner-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1rem;
    }
    .scanner-card {
      background: white;
      border-radius: 15px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.05);
      max-width: 500px;
      width: 100%;
      padding: 2rem;
      text-align: center;
    }
    .scanner-illustration {
      width: 120px;
      height: 120px;
      margin: 0 auto 1rem auto;
      display: block;
    }
    h2 {
      margin-top: 0;
      color: #333;
      font-weight: 600;
      margin-bottom: 1.5rem;
    }
    .scanner-wrapper {
      width: 100%;
      height: 300px;
      overflow: hidden;
      border-radius: 10px;
      background: #000;
      margin: 1.5rem 0;
      border: 2px solid #e9ecef;
      position: relative;
    }
    /* Guía visual para el escaneado */
    .scanner-wrapper::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 80%;
      height: 150px;
      border: 2px dashed rgba(255, 255, 255, 0.8);
      transform: translate(-50%, -50%);
      pointer-events: none;
      box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.4);
    }
    .camera-select {
      margin-bottom: 1rem;
    }
    select {
      padding: 8px;
      border-radius: 6px;
      border: 1px solid #ddd;
      width: 100%;
      max-width: 300px;
    }
    .controls {
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-top: 1rem;
    }
    .btn-primary {
      background-color: #00c853; /* Emerald green */
      color: white;
      padding: 15px 30px;
      font-size: 1.1rem;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      border: none;
      cursor: pointer;
      transition: transform 0.2s, background-color 0.2s;
      width: 100%;
      font-weight: 500;
    }
    .btn-primary:hover {
      background-color: #00b248;
      transform: translateY(-2px);
    }
    .btn-outline {
      background: transparent;
      border: 2px solid #ccc;
      color: #666;
      padding: 12px 24px;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
      width: 100%;
    }
    .btn-outline:hover {
      border-color: #999;
      color: #333;
      background-color: #f8f9fa;
    }
    .manual-entry {
      margin-top: 1.5rem;
      display: flex;
      gap: 10px;
    }
    .manual-input {
      padding: 12px;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-size: 1rem;
      flex: 1;
    }
    .search-btn {
      background-color: #007bff;
      color: white;
      border: none;
      border-radius: 8px;
      padding: 0 20px;
      font-weight: 500;
      cursor: pointer;
    }
    .result-text {
      margin-top: 1rem;
      font-size: 1.2rem;
    }
    .error-text {
      color: #dc3545;
      font-weight: bold;
    }
    .hint {
      color: #6c757d;
      font-size: 0.9rem;
      margin-top: 1.5rem;
      text-align: left;
      background: #f8f9fa;
      padding: 1rem;
      border-radius: 8px;
      border: 1px solid #e9ecef;
    }
  `]
})
export class ScannerComponent {
  @Output() scanSuccess = new EventEmitter<string>();

  isEnabled = false;
  lastResult: string | null = null;
  hasPermission: boolean | null = null;
  
  showManualEntry = false;
  manualBarcode = '';

  availableDevices: MediaDeviceInfo[] = [];
  currentDevice: MediaDeviceInfo | undefined = undefined;

  // Habilitamos formatos comunes de productos de consumo
  allowedFormats = [ 
    BarcodeFormat.EAN_13, 
    BarcodeFormat.EAN_8, 
    BarcodeFormat.UPC_A, 
    BarcodeFormat.UPC_E
  ];

  constructor(private ngZone: NgZone, private notificationService: NotificationService) {}

  onCodeResult(resultString: string, fromManual = false) {
    console.log('Código escaneado:', resultString);
    
    // Ejecutar dentro de la zona de Angular para asegurar la actualización de la UI
    this.ngZone.run(() => {
      // Evitar múltiples lecturas seguidas SOLO si viene de la cámara
      if (!fromManual && !this.isEnabled) return;

      this.lastResult = resultString;
      this.isEnabled = false; 
      
      // Emitir el resultado inmediatamente
      this.scanSuccess.emit(resultString);
    });
  }

  onCamerasFound(devices: MediaDeviceInfo[]) {
    console.log('Cámaras encontradas:', devices);
    this.availableDevices = devices;
    
    // Intentar seleccionar la cámara trasera (environment) si existe
    if (devices && devices.length > 0) {
      // Buscar una cámara que diga "back" o "environment" en su etiqueta
      const rearCamera = devices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('environment'));
      this.currentDevice = rearCamera || devices[0];
    }
  }

  onDeviceSelectChange(event: Event) {
    const selectedDeviceId = (event.target as HTMLSelectElement).value;
    if (selectedDeviceId && this.availableDevices) {
      this.currentDevice = this.availableDevices.find(d => d.deviceId === selectedDeviceId);
    }
  }

  onHasPermission(has: boolean) {
    console.log('Permisos de cámara:', has);
    this.hasPermission = has;
  }

  onScanError(error: any) {
    console.warn('Error durante el escaneo (puede ser normal si no detecta nada):', error);
  }

  toggleScanner() {
    this.isEnabled = !this.isEnabled;
    if (!this.isEnabled) {
      this.lastResult = null;
    }
    // Cerrar manual si se abre escáner
    if (this.isEnabled) {
      this.showManualEntry = false;
    }
  }

  toggleManualEntry() {
    this.showManualEntry = !this.showManualEntry;
    if (this.showManualEntry) {
      this.isEnabled = false; // Apagar cámara si se abre manual
    }
  }

  submitManualCode() {
    if (this.manualBarcode && this.manualBarcode.trim().length >= 8) {
      this.onCodeResult(this.manualBarcode.trim(), true);
      this.manualBarcode = '';
      this.showManualEntry = false;
    } else {
      this.notificationService.warning('Por favor, introduce un código de barras válido.', 'Código inválido');
    }
  }
}
