import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService, Product } from '../../services/product.service';
import { RecipeService } from '../../services/recipe.service';
import { ShoppingListService } from '../../services/shopping-list.service';
import { MessageService } from 'primeng/api'; // Asegúrate de tener ToastModule en imports o app.config

// PrimeNG Imports
import { CardModule } from 'primeng/card';
import { SkeletonModule } from 'primeng/skeleton';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { ToastModule } from 'primeng/toast';
import { LucideAngularModule, ChefHat } from 'lucide-angular';

@Component({
  selector: 'app-recipe-recommendations',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    SkeletonModule,
    DialogModule,
    TagModule,
    ButtonModule,
    DividerModule,
    ToastModule,
    LucideAngularModule
  ],
  providers: [MessageService],
  template: `
    <div class="recipes-container">
      <p-toast></p-toast>
      <div class="header">
        <h2>
          <lucide-icon [img]="RecipeIcon" size="32" class="title-icon" stroke="#e67e22"></lucide-icon>
          Recetas de Aprovechamiento
        </h2>
        <p>Sugerencias para salvar tus productos próximos a caducar.</p>
        <button *ngIf="hasSearched" pButton label="Limpiar Búsqueda" icon="pi pi-refresh" (click)="clearSearch()" class="p-button-secondary p-button-rounded"></button>
      </div>

      <div *ngIf="!hasSearched && !loading" class="initial-state">
        <p>Descubre qué cocinar con tus productos a punto de caducar.</p>
        <button pButton label="Sugerir Recetas" icon="pi pi-search" (click)="startSearch()" class="p-button-success p-button-rounded p-button-lg"></button>
      </div>

      <!-- Loading Skeletons -->
      <div *ngIf="loading" class="recipe-grid">
        <p-card *ngFor="let i of [1,2,3,4,5,6]" styleClass="h-full">
            <ng-template pTemplate="header">
                <p-skeleton height="200px"></p-skeleton>
            </ng-template>
            <div class="p-3">
                <p-skeleton width="80%" styleClass="mb-3"></p-skeleton>
                <div class="flex justify-content-between mb-3">
                    <p-skeleton width="45%" height="40px"></p-skeleton>
                    <p-skeleton width="45%" height="40px"></p-skeleton>
                </div>
                <p-skeleton height="2.5rem" borderRadius="20px"></p-skeleton>
            </div>
        </p-card>
      </div>
      
      <div *ngIf="!loading && apiKeyMissing" class="warning-box">
        ⚠️ <strong>Falta configuración:</strong> Por favor, añade tu API Key de Spoonacular en <code>src/app/services/recipe.service.ts</code>.
      </div>

      <div *ngIf="errorMessage" class="error-box">
        ❌ {{ errorMessage }}
      </div>

      <div *ngIf="hasSearched && !loading && !apiKeyMissing && recipes.length === 0 && productsExpiringSoon.length === 0" class="empty-state">
        <p>¡Todo en orden! No tienes productos a punto de caducar (menos de 7 días).</p>
        <button pButton label="Cocinar con toda mi despensa" (click)="searchAll()" class="p-button-rounded"></button>
      </div>

      <div class="recipe-grid" *ngIf="recipes.length > 0 && !loading">
        <p-card *ngFor="let recipe of recipes" styleClass="h-full recipe-card-custom" [style]="{overflow: 'hidden'}">
            <ng-template pTemplate="header">
                <div class="card-img-wrapper">
                    <img [src]="recipe.image" [alt]="recipe.title" class="card-img">
                    <div class="likes-badge">
                        <p-tag icon="pi pi-heart-fill" [value]="recipe.likes.toString()" severity="danger"></p-tag>
                    </div>
                </div>
            </ng-template>
            <ng-template pTemplate="title">
                <div class="recipe-title" [title]="recipe.title">{{ recipe.title }}</div>
            </ng-template>
            <ng-template pTemplate="content">
                 <div class="stats-container">
                    <div class="stat-box used">
                        <span class="stat-count text-green-700">{{ recipe.usedIngredientCount }}</span>
                        <span class="stat-label">De tu despensa</span>
                    </div>
                    <div class="stat-box missing">
                        <span class="stat-count text-red-700">{{ recipe.missedIngredientCount }}</span>
                        <span class="stat-label">Faltan</span>
                    </div>
                </div>
            </ng-template>
            <ng-template pTemplate="footer">
                <button pButton label="Ver Receta Completa" icon="pi pi-eye" (click)="openRecipe(recipe)" class="p-button-outlined p-button-rounded w-full"></button>
            </ng-template>
        </p-card>
      </div>
      
      <!-- Modal Detalle Receta (p-dialog) -->
      <p-dialog 
        [(visible)]="modalOpen" 
        [modal]="true" 
        [header]="selectedRecipe?.title" 
        [style]="{width: '90vw', maxWidth: '900px'}" 
        [draggable]="false" 
        [resizable]="false"
        [maximizable]="false"
        [closable]="false"
        (onHide)="closeModal()">
        
          <div *ngIf="loadingDetails" class="loading-details">
            <div class="spinner"></div>
            <p>Cargando instrucciones...</p>
          </div>

          <div *ngIf="!loadingDetails && selectedRecipe" class="dialog-content">
             <div class="recipe-hero">
                <img [src]="selectedRecipe.image" class="dialog-img">
                <div class="recipe-meta-tags">
                     <p-tag icon="pi pi-clock" [value]="selectedRecipe.readyInMinutes + ' min'" severity="info" styleClass="mr-2"></p-tag>
                     <p-tag icon="pi pi-users" [value]="selectedRecipe.servings + ' personas'" severity="warn"></p-tag>
                </div>
             </div>

             <div class="tabs-container mb-3 flex gap-2">
                <button type="button" pButton label="Ingredientes" icon="pi pi-shopping-cart" [outlined]="activeTab !== 'ingredients'" (click)="setActiveTab('ingredients')" class="p-button-sm"></button>
                <button type="button" pButton label="Instrucciones" icon="pi pi-book" [outlined]="activeTab !== 'instructions'" (click)="setActiveTab('instructions')" class="p-button-sm"></button>
             </div>

             <div class="tab-content">
                <div *ngIf="activeTab === 'ingredients'" class="ingredients-section">
                    <div class="ing-group mb-4">
                        <h4 class="flex align-items-center gap-2 mb-3">
                            <i class="pi pi-check-circle text-green-500"></i> 
                            Tienes en casa:
                        </h4>
                        <div class="flex flex-wrap gap-2">
                            <p-tag *ngFor="let ing of selectedRecipe.usedIngredients" severity="success" [value]="ing.originalName" styleClass="text-base px-3 py-2"></p-tag>
                        </div>
                    </div>

                    <p-divider></p-divider>

                    <div class="ing-group mt-4">
                        <div class="flex justify-content-between align-items-center mb-3">
                            <h4 class="m-0 flex align-items-center gap-2">
                                <i class="pi pi-times-circle text-red-500"></i> 
                                Te falta:
                            </h4>
                            <button pButton label="Añadir a Lista" icon="pi pi-plus" class="p-button-sm p-button-outlined p-button-danger" 
                                (click)="addMissingToShoppingList()" 
                                *ngIf="selectedRecipe.missedIngredients && selectedRecipe.missedIngredients.length > 0">
                            </button>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <p-tag *ngFor="let ing of selectedRecipe.missedIngredients" severity="danger" [value]="ing.originalName + (ing.amount ? ' (' + ing.amount + ' ' + ing.unit + ')' : '')" styleClass="text-base px-3 py-2"></p-tag>
                        </div>
                    </div>
                </div>
                
                <div *ngIf="activeTab === 'instructions'" class="instructions-content instructions-list">
                    <div [innerHTML]="selectedRecipe.instructions || selectedRecipe.summary || 'No hay instrucciones detalladas disponibles.'"></div>
                </div>
             </div>
          </div>
          
          <ng-template pTemplate="footer">
            <button pButton label="Cerrar" icon="pi pi-times" (click)="closeModal()" class="p-button-text"></button>
          </ng-template>
      </p-dialog>
    </div>
  `,
  styles: [`
    .recipes-container {
      padding: 1rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
    }
    .header h2 {
      color: #e67e22; /* Color naranja temático de comida/recetas */
      margin-bottom: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    .title-icon {
      display: flex;
      align-items: center;
    }
    .header p {
      color: #666;
      margin-bottom: 1rem;
    }
    .initial-state, .empty-state, .loading-details {
      text-align: center;
      padding: 3rem;
    }
    .initial-state {
        background: #f8f9fa;
        border-radius: 12px;
    }
    .warning-box {
      background: #fff3cd;
      color: #856404;
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1rem;
      text-align: center;
    }
    .error-box {
      background: #f8d7da;
      color: #721c24;
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1rem;
      text-align: center;
    }
    
    /* Grid Layout */
    .recipe-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.5rem;
    }

    /* Card Customization */
    .card-img-wrapper {
        position: relative;
        height: 200px;
        overflow: hidden;
    }
    .card-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.3s;
    }
    .recipe-card-custom:hover .card-img {
        transform: scale(1.05);
    }
    .likes-badge {
        position: absolute;
        top: 10px;
        right: 10px;
    }
    .recipe-title {
        font-size: 1.1rem;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .stats-container {
        display: flex;
        gap: 1rem;
        margin-bottom: 0.5rem;
    }
    .stat-box {
        flex: 1;
        background: #f8f9fa;
        padding: 0.5rem;
        border-radius: 8px;
        text-align: center;
        display: flex;
        flex-direction: column;
    }
    .stat-box.used { background: #d1e7dd; }
    .stat-box.missing { background: #f8d7da; }
    
    .stat-count { font-weight: bold; font-size: 1.2rem; }
    .stat-label { font-size: 0.8rem; color: #555; }
    
    .w-full { width: 100%; }

    /* Dialog Styles */
    .dialog-img {
        width: 100%;
        height: 250px;
        object-fit: cover;
        border-radius: 12px;
        margin-bottom: 1rem;
    }
    .recipe-hero {
        position: relative;
    }
    .recipe-meta-tags {
        display: flex;
        gap: 0.5rem;
        margin-top: 0.5rem;
    }
    
    .text-success { color: #198754; }
    .text-danger { color: #dc3545; }
    .flex-wrap { flex-wrap: wrap; }
    .flex { display: flex; }
    .gap-2 { gap: 0.5rem; }
    .mr-2 { margin-right: 0.5rem; }
    .mb-2 { margin-bottom: 0.5rem; }
    
    /* Instructions List Style from previous task */
    ::ng-deep .instructions-list {
        padding-left: 1.5rem;
        line-height: 1.6;
        color: #444;
    }
    ::ng-deep .instructions-list li {
        margin-bottom: 0.8rem;
    }
    
    /* Spinner for modal */
    .spinner {
      border: 4px solid rgba(0, 0, 0, 0.1);
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border-left-color: #09f;
      animation: spin 1s ease infinite;
      margin: 0 auto 1rem;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class RecipeRecommendationsComponent implements OnInit {
  recipes: any[] = [];
  productsExpiringSoon: Product[] = [];
  allProducts: Product[] = []; // Para búsqueda global
  loading = false;
  apiKeyMissing = false;
  hasSearched = false;
  errorMessage = ''; // Nuevo campo para errores
  
  // Variables para Modal
  selectedRecipe: any = null;
  modalOpen = false;
  loadingDetails = false;
  activeTab: 'ingredients' | 'instructions' = 'ingredients';

  readonly RecipeIcon = ChefHat;

  constructor(
    private productService: ProductService,
    private recipeService: RecipeService,
    private shoppingService: ShoppingListService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  setActiveTab(tab: 'ingredients' | 'instructions') {
    this.activeTab = tab;
    this.cdr.detectChanges();
  }

  closeModal() {
    console.log('Ejecutando closeModal');
    this.modalOpen = false;
    this.selectedRecipe = null;
    this.cdr.detectChanges();
  }

  onBackdropClick() {
    console.log('Click en backdrop');
    this.closeModal();
  }

  onContentClick(event: Event) {
    // Detener la propagación para que no llegue al backdrop
    event.stopPropagation();
  }

  openRecipe(recipe: any) {
    this.selectedRecipe = recipe;
    this.modalOpen = true;
    this.loadingDetails = true;
    
    this.recipeService.getRecipeDetails(recipe.id, {
      used: recipe.usedIngredients,
      missed: recipe.missedIngredients
    }).subscribe({
      next: (details) => {
        // Mezclar detalles con la info básica que ya teníamos
        this.selectedRecipe = { ...this.selectedRecipe, ...details };
        this.loadingDetails = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error cargando detalles:', err);
        this.loadingDetails = false;
        this.cdr.detectChanges();
      }
    });
  }

  ngOnInit() {
    // Restaurar estado si existe
    const state = this.recipeService.getRecipesState();
    if (state.hasSearched) {
      this.recipes = state.recipes;
      this.hasSearched = true;
      this.productsExpiringSoon = state.productsExpiringSoon;
    }
  }

  startSearch() {
    this.hasSearched = true;
    this.errorMessage = '';
    this.checkProducts();
  }

  clearSearch() {
    this.hasSearched = false;
    this.recipes = [];
    this.productsExpiringSoon = [];
    this.recipeService.clearRecipesState();
  }

  checkProducts() {
    this.loading = true;
    
    this.productService.getProducts().subscribe({
      next: (products) => {
        this.allProducts = products; // Guardamos todos para el matching

        // Filtrar productos que caducan en 7 días o menos para mostrar en la UI si es necesario
        const today = new Date();
        const nextWeek = new Date();
        nextWeek.setDate(today.getDate() + 7);

        this.productsExpiringSoon = products.filter(p => {
          const expDate = new Date(p.expirationDate);
          return expDate <= nextWeek;
        });

        // ENVIAMOS TODOS LOS PRODUCTOS AL SERVICIO
        // El servicio se encarga de traducir y priorizar los que caducan
        if (products.length > 0) {
          this.fetchRecipes(products);
        } else {
          this.loading = false;
          this.recipeService.setRecipesState([], true, []); 
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Error al obtener productos:', err);
        this.errorMessage = 'Error al cargar tus productos.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  addMissingToShoppingList() {
    if (!this.selectedRecipe || !this.selectedRecipe.missedIngredients) return;

    let addedCount = 0;
    const total = this.selectedRecipe.missedIngredients.length;

    this.selectedRecipe.missedIngredients.forEach((ing: any) => {
      this.shoppingService.addItem({
        name: ing.originalName,
        amount: Math.ceil(ing.amount || 1),
        unit: ing.unit || 'ud',
        isChecked: false,
        category: ing.aisle || 'General'
      }).subscribe({
        next: () => {
          addedCount++;
          if (addedCount === total) {
            this.messageService.add({severity: 'success', summary: 'Lista Actualizada', detail: `${addedCount} ingredientes añadidos a la lista de la compra`});
          }
        },
        error: () => {
             this.messageService.add({severity: 'error', summary: 'Error', detail: `Error al añadir ${ing.originalName}`});
        }
      });
    });
  }

  searchAll() {
    this.loading = true;
    this.errorMessage = '';
    this.productService.getProducts().subscribe(products => {
      this.fetchRecipes(products);
    });
  }

  fetchRecipes(products: Product[]) {
    // Ya no extraemos nombres aquí, pasamos los objetos completos
    this.recipeService.getRecipes(products).subscribe({
      next: (data) => {
        // Ahora confiamos en el servicio para la identificación de ingredientes
        // El servicio ya ha hecho el trabajo duro de comparar Inglés (API) vs Traducido (Despensa)
        this.recipes = data; // data ya viene ordenado y filtrado
        
        // Guardar estado
        this.recipeService.setRecipesState(data, true, products);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching recipes', err);
        this.loading = false;
        if (err.status === 401) {
          this.apiKeyMissing = true;
        } else {
          this.errorMessage = `Error de Spoonacular: ${err.message || 'Desconocido'}`;
        }
        this.cdr.detectChanges();
      }
    });
  }

  // Versión auxiliar que acepta la lista de productos explícita
  findPantryMatchInList(apiIngredientName: string, products: Product[]): string | null {
    if (!products || products.length === 0) return null;

    const apiClean = this.recipeService.cleanIngredientName(apiIngredientName).toLowerCase();
    
    for (const product of products) {
      const prodClean = this.recipeService.cleanIngredientName(product.name).toLowerCase();
      
      // Tokenizamos el nombre del producto en despensa
      // Usamos las mismas reglas de stop words que el servicio si es posible, 
      // pero aquí basta con dividir por espacios y filtrar cortos.
      // cleanIngredientName ya ha eliminado stopwords comunes y normalizado.
      const prodTokens = prodClean.split(/\s+/).filter(t => t.length > 2);
      
      // Comprobación ESTRICTA solicitada por usuario:
      // "solo márcalo si el nombre del ingrediente de la receta contiene alguna de las palabras clave de mi producto"
      // Usamos \b para evitar falsos positivos (ej: "Sal" en "Salmon")
      
      const hasMatch = prodTokens.some(token => {
        // Escapar caracteres especiales en regex si fuera necesario
        const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escapedToken}\\b`, 'i');
        return regex.test(apiClean);
      });

      if (hasMatch) {
        return product.name;
      }
    }

    return null;
  }

  findPantryMatch(apiIngredientName: string): string | null {
    // Usamos allProducts en lugar de solo expiring para que marque CUALQUIER coincidencia
    return this.findPantryMatchInList(apiIngredientName, this.allProducts);
  }
}
