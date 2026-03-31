import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, forkJoin } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';
import { Product } from './product.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RecipeService {
  // ⚠️ IMPORTANTE: Reemplaza esto con tu API Key de Spoonacular
  // Puedes obtenerla gratis en https://spoonacular.com/food-api/console#Profile
  private apiKey = environment.apiKeySpoonacular; 
  private apiUrlComplex = `${environment.spoonacularUrl}/complexSearch`;
  private apiUrlFindByIng = `${environment.spoonacularUrl}/findByIngredients`;

  // Estado en memoria para persistencia entre navegaciones
  private state = {
    recipes: [] as any[],
    hasSearched: false,
    productsExpiringSoon: [] as any[] // Opcional: guardar también qué productos generaron la búsqueda
  };

  constructor(private http: HttpClient) {}

  // Métodos para gestionar el estado
  setRecipesState(recipes: any[], hasSearched: true, products: any[] = []) {
    this.state = { recipes, hasSearched, productsExpiringSoon: products };
  }

  getRecipesState() {
    return this.state;
  }

  clearRecipesState() {
    this.state = { recipes: [], hasSearched: false, productsExpiringSoon: [] };
  }

  // Ahora acepta objetos Product para calcular prioridad
  getRecipes(products: Product[]): Observable<any[]> {
    // 1. Extraer nombres limpios
    const productNames = products.map(p => this.cleanIngredientName(p.name));
    const ingredientsStr = productNames
      .filter(i => i.length > 2)
      .join(',');

    console.log('Traduciendo ingredientes para búsqueda global...');

    // 2. Siempre traducir primero (ES -> EN)
    return this.translateText(ingredientsStr, 'es|en').pipe(
      switchMap(translatedStr => {
        console.log('Ingredientes traducidos:', translatedStr);
        // Guardamos los nombres traducidos para comparar luego
        const translatedIngredients = translatedStr.split(',').map(s => s.trim().toLowerCase());
        
        // 3. Buscar en Spoonacular con ingredientes en Inglés
        return this.searchByIngredients(translatedStr).pipe(
          switchMap(recipes => {
            // 4. Post-procesado inteligente:
            // Usamos las traducciones para marcar qué ingredientes tenemos realmente
            const enrichedRecipes = this.enrichRecipesWithPantryMatches(recipes, products, translatedIngredients);
            
            // FILTRO: Solo quedarnos con recetas que usan al menos 1 producto (evitar sugerencias vacías)
            const filteredRecipes = enrichedRecipes.filter(r => r.usedIngredientCount > 0);

            // 5. TRADUCCIÓN INVERSA (EN -> ES) de los ingredientes faltantes
            // Recolectamos todos los nombres de ingredientes faltantes únicos
            const missingIngredients = new Set<string>();
            filteredRecipes.forEach(r => {
              r.missedIngredients.forEach((ing: any) => {
                if (ing.originalName) missingIngredients.add(ing.originalName);
                if (ing.name) missingIngredients.add(ing.name);
              });
            });

            const missingList = Array.from(missingIngredients);
            if (missingList.length === 0) return of(filteredRecipes);

            // Limitamos la traducción dividiendo en lotes para no saturar la API
            // MyMemory tiene límite de chars por request.
            const chunkSize = 8; // Lotes pequeños para asegurar URL corta
            const chunks: string[][] = [];
            for (let i = 0; i < missingList.length; i += chunkSize) {
              chunks.push(missingList.slice(i, i + chunkSize));
            }

            // Creamos observables para cada lote
            const translationRequests = chunks.map(chunk => {
              const textToTranslate = chunk.join(' ||| ');
              return this.translateText(textToTranslate, 'en|es').pipe(
                map(translatedText => ({ original: chunk, translated: translatedText }))
              );
            });

            return forkJoin(translationRequests).pipe(
              map(results => {
                const translationMap = new Map<string, string>();
                
                results.forEach(res => {
                  const translatedTerms = res.translated.split(' ||| ').map(s => s.trim());
                  res.original.forEach((term, idx) => {
                    if (translatedTerms[idx]) {
                      translationMap.set(term.toLowerCase(), translatedTerms[idx]);
                    }
                  });
                });

                // Aplicamos las traducciones a las recetas
                filteredRecipes.forEach(r => {
                  r.missedIngredients.forEach((ing: any) => {
                    const original = (ing.originalName || ing.name || '').toLowerCase();
                    // Intentamos buscar coincidencia exacta o parcial
                    let translated = translationMap.get(original);
                    
                    if (!translated) {
                         // Si no hay match exacto, buscamos si alguna clave del mapa está contenida
                         for (const [key, val] of translationMap.entries()) {
                             if (original.includes(key) || key.includes(original)) {
                                 translated = val;
                                 break;
                             }
                         }
                    }

                    if (translated) {
                      // Guardamos el nombre original en inglés por si acaso y mostramos el español
                      ing.englishName = ing.originalName;
                      ing.originalName = translated;
                      ing.name = translated; // Para visualización consistente
                    }
                  });
                });

                return filteredRecipes;
              })
            );
          })
        );
      })
    );
  }

  // Nueva lógica centralizada de emparejamiento
  private enrichRecipesWithPantryMatches(recipes: any[], products: Product[], translatedIngredients: string[]): any[] {
    const ENGLISH_STOP_WORDS = [
      'oz', 'clove', 'cloves', 'bag', 'cup', 'cups', 'salt', 'water', 'tbsp', 'tsp', 'g', 'kg', 'lb', 'pound', 'pounds',
      'slice', 'slices', 'pinch', 'large', 'medium', 'small', 'diced', 'chopped', 'minced', 'fresh', 'dried'
    ];

    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    // Helper para ver si un producto caduca pronto
    const isExpiring = (index: number) => {
      if (index < 0 || index >= products.length) return false;
      const expDate = new Date(products[index].expirationDate);
      return expDate <= nextWeek;
    };

    return recipes.map(recipe => {
      let expiringScore = 0;
      const realUsed: any[] = [];
      const realMissed: any[] = [];

      // Unimos ambas listas para re-evaluar todo desde cero con nuestra lógica relajada
      const allIngredients = [...(recipe.usedIngredients || []), ...(recipe.missedIngredients || [])];

      allIngredients.forEach(ing => {
        const apiName = (ing.name || '').toLowerCase();
        const apiOriginal = (ing.originalName || '').toLowerCase();
        
        // Limpiar el nombre de la API de stop words para la comparación
        const cleanApiTokens = apiName.split(/\s+/).filter((w: string) => !ENGLISH_STOP_WORDS.includes(w));
        const cleanApiName = cleanApiTokens.join(' ');

        // Buscar coincidencia en la lista traducida
        // Lógica RELAJADA: .some() y .includes()
        const matchIndex = translatedIngredients.findIndex(translatedTerm => {
          if (!translatedTerm || translatedTerm.length < 2) return false;
          const term = translatedTerm.toLowerCase();
          
          // 1. El término traducido está contenido en el nombre del ingrediente de la API
          // Ej: "chicken" (mi despensa) está en "chicken breast" (receta)
          if (cleanApiName.includes(term) || apiOriginal.includes(term)) return true;

          // 2. El nombre del ingrediente de la API está contenido en mi término (menos común pero posible)
          if (term.includes(cleanApiName)) return true;

          return false;
        });

        if (matchIndex !== -1) {
          // ¡Coincidencia encontrada!
          // Usamos el nombre original en Español de nuestro producto para mostrarlo
          ing.originalName = products[matchIndex].name;
          ing.name = products[matchIndex].name;
          
          realUsed.push(ing);
          if (isExpiring(matchIndex)) {
            expiringScore++;
          }
        } else {
          realMissed.push(ing);
        }
      });

      return {
        ...recipe,
        usedIngredients: realUsed,
        missedIngredients: realMissed,
        usedIngredientCount: realUsed.length,
        missedIngredientCount: realMissed.length,
        expiringScore: expiringScore
      };
    }).sort((a, b) => {
      // Ordenar: Mayor puntuación de caducidad primero, luego mayor uso de ingredientes
      if (b.expiringScore !== a.expiringScore) {
        return b.expiringScore - a.expiringScore;
      }
      return (b.usedIngredientCount || 0) - (a.usedIngredientCount || 0);
    });
  }

  private searchByIngredients(ingredientsStr: string): Observable<any[]> {
    const params = new HttpParams()
      .set('ingredients', ingredientsStr)
      .set('number', '10') // Aumentamos un poco para tener variedad al ordenar
      .set('ranking', '1') // 1 = Maximize used ingredients, 2 = Minimize missing
      .set('ignorePantry', 'true')
      .set('apiKey', this.apiKey);

    return this.http.get<any[]>(this.apiUrlFindByIng, { params });
  }

  public translateText(text: string, langpair: string = 'es|en'): Observable<string> {
    // Usamos MyMemory API para traducción gratuita
    const url = environment.myMemoryUrl;
    const params = new HttpParams()
      .set('q', text)
      .set('langpair', langpair);

    return this.http.get<any>(url, { params }).pipe(
      map(res => {
        if (res && res.responseData && res.responseData.translatedText) {
          return res.responseData.translatedText;
        }
        return text;
      }),
      catchError(err => {
        console.warn(`Error en traducción ${langpair} (fallback a original):`, err);
        return of(text);
      })
    );
  }

  private fallbackToFindByIngredients(ingredientsStr: string): Observable<any[]> {
    // Legacy method maintained for compatibility if needed, but redirects to searchByIngredients
    return this.searchByIngredients(ingredientsStr);
  }

  // Helper para traducir listas de ingredientes (usado en detalles)
  private translateIngredientsList(ingredients: any[]): Observable<any[]> {
    if (!ingredients || ingredients.length === 0) return of([]);

    // Identificar nombres únicos para traducir (evitar duplicados)
    const uniqueNames = Array.from(new Set(ingredients.map(i => i.originalName || i.name || '')));
    const validNames = uniqueNames.filter(n => n && n.trim().length > 0);

    if (validNames.length === 0) return of(ingredients);

    // Chunking
    const chunkSize = 10;
    const chunks = [];
    for (let i = 0; i < validNames.length; i += chunkSize) {
      chunks.push(validNames.slice(i, i + chunkSize));
    }

    const requests = chunks.map(chunk => {
      const textToTranslate = chunk.join(' ||| ');
      return this.translateText(textToTranslate, 'en|es').pipe(
        map(translatedText => ({ original: chunk, translated: translatedText }))
      );
    });

    return forkJoin(requests).pipe(
      map(results => {
        const translationMap = new Map<string, string>();
        results.forEach(res => {
          const parts = res.translated.split(' ||| ');
          res.original.forEach((orig, idx) => {
            if (parts[idx]) {
                translationMap.set(orig.toLowerCase(), parts[idx].trim());
            }
          });
        });

        // Aplicar traducciones a una copia de los ingredientes
        return ingredients.map(ing => {
          const newIng = { ...ing };
          const key = (ing.originalName || ing.name || '').toLowerCase();
          
          if (translationMap.has(key)) {
            const translated = translationMap.get(key);
            newIng.englishName = ing.originalName; // Backup
            newIng.originalName = translated;
            newIng.name = translated;
          }
          return newIng;
        });
      })
    );
  }

  getRecipeDetails(id: number, contextIngredients: { used?: any[], missed?: any[] } = {}): Observable<any> {
    const url = `${environment.spoonacularUrl}/${id}/information`;
    const params = new HttpParams()
      .set('includeNutrition', 'false')
      .set('language', 'es') // Intentamos pedir detalles en español siempre
      .set('apiKey', this.apiKey);
      
    return this.http.get<any>(url, { params }).pipe(
      switchMap(recipe => {
        // Observables paralelos: Instrucciones + Ingredientes de contexto
        
        // 1. Lógica de traducción de instrucciones (encapsulada en un Observable)
        const instructionObs = new Observable<any>(observer => {
            // Prioridad 1: analyzedInstructions (Pasos estructurados)
            if (recipe.analyzedInstructions?.length > 0) {
                // Aplanar todos los pasos de todas las partes (ej: masa + relleno)
                let allSteps: string[] = [];
                recipe.analyzedInstructions.forEach((part: any) => {
                    if (part.steps) {
                        part.steps.forEach((s: any) => allSteps.push(s.step));
                    }
                });

                if (allSteps.length > 0) {
                    // Chunking para no saturar la API de traducción
                    const chunkSize = 4;
                    const chunks: string[][] = [];
                    for (let i = 0; i < allSteps.length; i += chunkSize) {
                        chunks.push(allSteps.slice(i, i + chunkSize));
                    }

                    const translationRequests = chunks.map(chunk => {
                        const textToTranslate = chunk.join(' ||| ');
                        return this.translateText(textToTranslate, 'en|es').pipe(
                            map(translatedText => translatedText.split(' ||| '))
                        );
                    });

                    forkJoin(translationRequests).pipe(
                        map(results => {
                            const translatedSteps = results.reduce((acc, val) => acc.concat(val), []);
                            let html = '<ol class="instructions-list">';
                            translatedSteps.forEach((step: string) => {
                                html += `<li>${step.trim()}</li>`;
                            });
                            html += '</ol>';
                            recipe.instructions = html;
                            return recipe;
                        })
                    ).subscribe({
                        next: (r) => { observer.next(r); observer.complete(); },
                        error: (e) => { observer.error(e); }
                    });
                    return;
                }
            }
            
            // Prioridad 2: instructions (Bloque de texto)
            if (recipe.instructions) {
                 this.translateText(recipe.instructions, 'en|es').pipe(
                    map(translated => {
                        recipe.instructions = translated;
                        return recipe;
                    })
                ).subscribe({
                    next: (r) => { observer.next(r); observer.complete(); },
                    error: (e) => { observer.error(e); }
                });
                return;
            }

            // Prioridad 3: summary (Resumen)
            if (recipe.summary) {
                 this.translateText(recipe.summary, 'en|es').pipe(
                    map(translated => {
                        recipe.instructions = translated;
                        return recipe;
                    })
                ).subscribe({
                    next: (r) => { observer.next(r); observer.complete(); },
                    error: (e) => { observer.error(e); }
                });
                return;
            }
            
            // Fallback
            observer.next(recipe);
            observer.complete();
        });

        // 2. Preparar tareas paralelas
        const tasks: any = {
            recipe: instructionObs
        };

        if (contextIngredients.used && contextIngredients.used.length > 0) {
            tasks.translatedUsed = this.translateIngredientsList(contextIngredients.used);
        }

        if (contextIngredients.missed && contextIngredients.missed.length > 0) {
            tasks.translatedMissed = this.translateIngredientsList(contextIngredients.missed);
        }

        // 3. Ejecutar todo y combinar
        return forkJoin(tasks).pipe(
            map((results: any) => {
                const finalRecipe = results.recipe;
                if (results.translatedUsed) finalRecipe.usedIngredients = results.translatedUsed;
                if (results.translatedMissed) finalRecipe.missedIngredients = results.translatedMissed;
                return finalRecipe;
            })
        );
      })
    );
  }

  public cleanIngredientName(name: string): string {
    // 0. Normalizar: minúsculas y quitar paréntesis con su contenido
    let clean = name.toLowerCase().replace(/\(.*?\)/g, ' ').trim();

    // 1. Eliminar prefijos comunes de "marketing" o descripción
    const prefixRegex = /^(sabor\s+a|aroma\s+de|estilo|tipo|receta)\s+/i;
    clean = clean.replace(prefixRegex, '');

    // 2. Eliminar cantidades y unidades al inicio usando Regex
    // Ej: "1kg Arroz", "500g Pasta", "1L Leche", "Pack 3 Latas", "1/2 sandía"
    const quantityRegex = /^(\d+[\.,/]?\d*\s*(g|gr|gramos|kg|kilo|kilos|ml|cl|l|litro|litros|oz|lb|pack|uds|unidades|pieza|piezas|x)\b\s*)+/i;
    clean = clean.replace(quantityRegex, '');

    // 2.5. Eliminar números sueltos al inicio
    clean = clean.replace(/^\d+\s+/, '');

    // 3. Quitar todo lo que venga después de una coma, guion o ' con '
    // Ej: "Atún, en aceite", "Leche - Entera", "Yogur con fresas" -> "Atún", "Leche", "Yogur"
    clean = clean.split(/[,-]|\s+con\s+/)[0];

    // 4. Dividir en palabras
    let words = clean.split(/\s+/);

    // 5. Lista de palabras a ignorar (Stop Words)
    const stopWords = new Set([
      // Preposiciones, artículos y conectores
      'de', 'del', 'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'y', 'o', 'con', 'sin', 'para', 'por', 'en', 'al',
      // Marcas comunes y supermercados (España)
      'hacendado', 'carrefour', 'dia', 'lidl', 'aldi', 'eroski', 'auchan', 'mercadona', 'hipercor', 'alcampo', 'consum',
      'nestle', 'danone', 'bimbo', 'gallo', 'campofrio', 'elpozo', 'pascual', 'puleva', 'asturiana', 'central', 'lechera',
      'fanta', 'coca-cola', 'pepsi', 'mahou', 'cruzcampo', 'san', 'miguel', 'heineken', 'schweppes', 'font', 'vella',
      'knorr', 'maggi', 'avecrem', 'gallina', 'blanca', 'hero', 'litoral', 'orlando', 'solis',
      // Adjetivos comerciales y de calidad
      'bio', 'eco', 'ecologico', 'organico', 'natural', 'fresco', 'artesano', 'tradicional', 'casero',
      'premium', 'gourmet', 'selection', 'calidad', 'extra', 'super', 'plus', 'ahorro', 'oferta', 'promo',
      'nuevo', 'nueva', 'original', 'autentico', 'puro', 'integral', '100%',
      // Dietético
      'desnatado', 'desnatada', 'semidesnatado', 'semidesnatada', 'entero', 'entera',
      'light', 'zero', 'bajo', 'baja', 'grasa', 'azucar', 'sal', 'gluten', 'lactosa', 'vegano', 'vegetariano',
      // Formatos y estados
      'pack', 'botella', 'lata', 'bote', 'caja', 'bolsa', 'tarro', 'envase', 'bandeja',
      'rodajas', 'lonchas', 'filetes', 'trozos', 'dados', 'rallado', 'picado', 'molido', 'en', 'polvo',
      'congelado', 'congelada', 'ultracongelado', 'refrigerado', 'cocido', 'asado', 'frito', 'crudo',
      // Colores y variedades comunes (para simplificar búsqueda)
      'blanco', 'blanca', 'negro', 'negra', 'rojo', 'roja', 'verde', 'amarillo', 'amarilla', 'azul',
      'dulce', 'amargo', 'picante', 'suave', 'fuerte', 'maduro'
    ]);

    // Filtrar palabras
    words = words.filter(w => !stopWords.has(w) && w.length > 1);

    // 6. Tomar las primeras palabras significativas
    const limit = (words.length > 0 && words[0].length < 4) ? 2 : 2;
    
    if (words.length > 0) {
      return words.slice(0, limit).join(' ');
    }
    
    return clean.split(' ')[0] || name;
  }
}
