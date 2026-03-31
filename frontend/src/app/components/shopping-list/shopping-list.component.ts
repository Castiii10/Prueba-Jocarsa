import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ShoppingListService, ShoppingItem } from '../../services/shopping-list.service';
import { MessageService } from 'primeng/api';

// PrimeNG Imports
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';

@Component({
  selector: 'app-shopping-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    CheckboxModule,
    ToastModule,
    ToolbarModule,
    DialogModule,
    SelectModule
  ],
  providers: [MessageService],
  template: `
    <div class="card p-4">
      <p-toast></p-toast>
      <p-toolbar styleClass="mb-4 gap-2">
          <ng-template pTemplate="left">
             <h2 class="m-0 text-green-700 font-bold"><i class="pi pi-shopping-cart mr-2"></i> Lista de la Compra</h2>
          </ng-template>
          <ng-template pTemplate="right">
              <button pButton pRipple label="Nuevo Ítem" icon="pi pi-plus" class="p-button-success mr-2" (click)="openNew()"></button>
              <button pButton pRipple label="Limpiar Completados" icon="pi pi-trash" class="p-button-danger" (click)="deleteCompleted()" [disabled]="!hasCompletedItems()"></button>
          </ng-template>
      </p-toolbar>

      <p-table [value]="items" [tableStyle]="{'min-width': '50rem'}" [loading]="loading">
          <ng-template pTemplate="header">
              <tr>
                  <th style="width: 4rem"></th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                  <th>Categoría</th>
                  <th>Acciones</th>
              </tr>
          </ng-template>
          <ng-template pTemplate="body" let-item>
              <tr [ngClass]="{'row-completed': item.isChecked}">
                  <td>
                      <p-checkbox [(ngModel)]="item.isChecked" [binary]="true" (onChange)="toggleCheck(item)"></p-checkbox>
                  </td>
                  <td class="font-bold text-lg">
                      <span [ngClass]="{'line-through text-gray-500': item.isChecked}">{{item.name}}</span>
                  </td>
                  <td>
                      <span [ngClass]="{'text-gray-500': item.isChecked}">{{item.amount}} {{item.unit}}</span>
                  </td>
                  <td>
                      <span class="category-badge">{{item.category}}</span>
                  </td>
                  <td>
                      <button pButton pRipple icon="pi pi-pencil" class="p-button-rounded p-button-text p-button-warning mr-2" (click)="editItem(item)"></button>
                      <button pButton pRipple icon="pi pi-trash" class="p-button-rounded p-button-text p-button-danger" (click)="deleteItem(item)"></button>
                  </td>
              </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
                <td colspan="5" class="text-center p-4">
                    <div class="flex flex-column align-items-center">
                        <i class="pi pi-shopping-bag text-5xl text-gray-300 mb-3"></i>
                        <span class="text-xl text-gray-500">Tu lista de la compra está vacía.</span>
                    </div>
                </td>
            </tr>
        </ng-template>
      </p-table>

      <p-dialog [(visible)]="itemDialog" [style]="{width: '450px'}" header="Detalles del Producto" [modal]="true" styleClass="p-fluid">
          <ng-template pTemplate="content">
              <div class="field">
                  <label for="name">Nombre</label>
                  <input type="text" pInputText id="name" [(ngModel)]="item.name" required autofocus />
                  <small class="p-error" *ngIf="submitted && !item.name">El nombre es obligatorio.</small>
              </div>
              <div class="formgrid grid">
                  <div class="field col">
                      <label for="amount">Cantidad</label>
                      <p-inputNumber id="amount" [(ngModel)]="item.amount" [min]="0"></p-inputNumber>
                  </div>
                  <div class="field col">
                      <label for="unit">Unidad</label>
                      <p-select id="unit" [(ngModel)]="item.unit" [options]="units" appendTo="body"></p-select>
                  </div>
              </div>
              <div class="field">
                  <label for="category">Categoría</label>
                  <p-select id="category" [(ngModel)]="item.category" [options]="categories" [editable]="true" placeholder="Selecciona o escribe" appendTo="body"></p-select>
              </div>
          </ng-template>

          <ng-template pTemplate="footer">
              <button pButton pRipple label="Cancelar" icon="pi pi-times" class="p-button-text" (click)="hideDialog()"></button>
              <button pButton pRipple label="Guardar" icon="pi pi-check" class="p-button-text" (click)="saveItem()"></button>
          </ng-template>
      </p-dialog>
    </div>
  `,
  styles: [`
    .row-completed {
        background-color: #f8f9fa;
    }
    .line-through {
        text-decoration: line-through;
    }
    .text-gray-500 {
        color: #6c757d;
    }
    .category-badge {
        background: #e9ecef;
        color: #495057;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-size: 0.875rem;
    }
    :host ::ng-deep .p-dialog .p-button {
        min-width: 6rem;
    }
  `]
})
export class ShoppingListComponent implements OnInit {
  items: ShoppingItem[] = [];
  item: ShoppingItem = this.createEmptyItem();
  itemDialog: boolean = false;
  submitted: boolean = false;
  loading: boolean = true;

  units = ['ud', 'g', 'kg', 'ml', 'L'];
  categories = ['Frutas y Verduras', 'Carnicería', 'Pescadería', 'Lácteos', 'Panadería', 'Bebidas', 'Limpieza', 'Higiene', 'General'];

  constructor(
    private shoppingService: ShoppingListService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    this.loadItems();
  }

  loadItems() {
    this.loading = true;
    this.shoppingService.getItems().subscribe({
      next: (data) => {
        this.items = data;
        this.loading = false;
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar la lista' });
        this.loading = false;
      }
    });
  }

  createEmptyItem(): ShoppingItem {
    return {
      name: '',
      amount: 1,
      unit: 'ud',
      isChecked: false,
      category: 'General'
    };
  }

  openNew() {
    this.item = this.createEmptyItem();
    this.submitted = false;
    this.itemDialog = true;
  }

  editItem(item: ShoppingItem) {
    this.item = { ...item };
    this.itemDialog = true;
  }

  deleteItem(item: ShoppingItem) {
    if (item._id) {
        this.shoppingService.deleteItem(item._id).subscribe(() => {
            this.items = this.items.filter(val => val._id !== item._id);
            this.messageService.add({ severity: 'success', summary: 'Eliminado', detail: 'Ítem eliminado de la lista' });
        });
    }
  }

  hideDialog() {
    this.itemDialog = false;
    this.submitted = false;
  }

  saveItem() {
    this.submitted = true;

    if (this.item.name?.trim()) {
        if (this.item._id) {
            // Update
            this.shoppingService.updateItem(this.item._id, this.item).subscribe(updatedItem => {
                const index = this.items.findIndex(i => i._id === updatedItem._id);
                this.items[index] = updatedItem;
                this.messageService.add({ severity: 'success', summary: 'Actualizado', detail: 'Ítem actualizado' });
                this.itemDialog = false;
            });
        } else {
            // Create
            this.shoppingService.addItem(this.item).subscribe(newItem => {
                this.items.unshift(newItem); // Add to top
                this.messageService.add({ severity: 'success', summary: 'Creado', detail: 'Ítem añadido a la lista' });
                this.itemDialog = false;
            });
        }
    }
  }

  toggleCheck(item: ShoppingItem) {
    if (item._id) {
        this.shoppingService.updateItem(item._id, { isChecked: item.isChecked }).subscribe({
            error: () => {
                // Revert if error
                item.isChecked = !item.isChecked;
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el estado' });
            }
        });
    }
  }

  deleteCompleted() {
    this.shoppingService.deleteCompleted().subscribe(res => {
        this.items = this.items.filter(i => !i.isChecked);
        this.messageService.add({ severity: 'success', summary: 'Limpieza', detail: `${res.count} ítems completados eliminados` });
    });
  }

  hasCompletedItems(): boolean {
      return this.items.some(i => i.isChecked);
  }
}
