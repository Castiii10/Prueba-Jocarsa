# EcoDespensa

Aplicación web Full Stack para gestionar una despensa digital, controlar fechas de caducidad y obtener recetas de aprovechamiento que reduzcan el desperdicio de alimentos.

---

## 1. Objetivo del proyecto

**EcoDespensa** permite:
- Registrar productos fácilmente mediante escaneo de código de barras.
- Controlar qué productos tienes, en qué cantidad y cuándo caducan.
- Obtener sugerencias de recetas que priorizan los productos que están a punto de caducar.

**Problema que resuelve:**
- Falta de control sobre lo que hay en la nevera o despensa.
- Caducidad de productos sin consumir, con el consiguiente desperdicio de comida y dinero.
- Dificultad para decidir qué cocinar con lo que ya se tiene.

EcoDespensa centraliza la información de la despensa y se apoya en APIs externas para rellenar datos de productos y sugerir recetas, facilitando decisiones más sostenibles en la cocina.

---

## 2. Tecnologías utilizadas

### 2.1. Frontend

**Framework principal**
- Angular 21
  - `@angular/core`, `@angular/common`, `@angular/forms`, `@angular/platform-browser`, `@angular/router`
  - SSR: `@angular/platform-server`, `@angular/ssr`

**UI / Componentes**
- PrimeNG `^21.0.2`
- PrimeIcons `^7.0.0`
- Temas Prime: `@primeuix/themes` `^2.0.2`
- Lucide Angular (iconos SVG) `^0.562.0`
- SweetAlert2 `^11.26.17`

**Escáner de códigos**
- `@zxing/ngx-scanner` `^21.0.0`
- `@zxing/library`

**Reactividad y red**
- RxJS `~7.8.0`
- `@angular/common/http` para llamadas HTTP

**Tooling**
- Angular CLI / build:
  - `@angular/cli` `^21.0.4`
  - `@angular/build` `^21.0.4`
  - `@angular/compiler` y `@angular/compiler-cli` `^21.0.0`
- TypeScript `~5.9.2`
- Vitest `^4.0.8`
- jsdom `^27.1.0`
- Tipados: `@types/node`, `@types/express`

### 2.2. Backend

**Runtime / Framework**
- Node.js
- Express `^5.2.1`

**Base de datos**
- MongoDB mediante Mongoose `^9.1.2`

**Autenticación y seguridad**
- JWT: `jsonwebtoken` `^9.0.3`
- Hash de contraseñas: `bcryptjs` `^3.0.3`
- CORS: `cors` `^2.8.5`
- Variables de entorno: `dotenv` `^17.2.3`

**Tooling**
- Nodemon `^3.1.11` (desarrollo)

---

## 3. Instalación y ejecución

### 3.1. Requisitos previos

- Node.js (versión LTS recomendada)
- npm
- MongoDB en ejecución (local o remoto)

### 3.2. Backend (Node.js / Express)

Desde la raíz del proyecto:

```bash
cd backend
npm install
```

Configura el archivo `.env` en la carpeta `backend`:

```env
MONGODB_URI=mongodb://localhost:27017/ecodespensa
JWT_SECRET=un_token_secreto_seguro
PORT=3000
```

Arrancar en desarrollo (con recarga automática):

```bash
npm run dev
```

Arrancar en modo simple:

```bash
npm start
```

El backend quedará disponible en:

```text
http://localhost:3000
```

### 3.3. Frontend (Angular)

En otra terminal, desde la raíz:

```bash
cd frontend
npm install
```

Arrancar en desarrollo:

```bash
npm start
```

La aplicación Angular se servirá en:

```text
http://localhost:4200
```

Build de producción:

```bash
npm run build
```

---

## 4. Endpoints de la API (Node.js)

El backend expone las rutas bajo `/api`. Todas las rutas de productos requieren un token JWT válido en el header `x-auth-token`.

### 4.1. Autenticación (`/api/auth`)

| Método | URL                   | Body esperado                                          | Respuesta 200                                         |
|--------|-----------------------|--------------------------------------------------------|-------------------------------------------------------|
| POST   | `/api/auth/register`  | `{ name, email, password }`                           | `{ token, user: { id, name, email } }`                |
| POST   | `/api/auth/login`     | `{ email, password }`                                 | `{ token, user: { id, name, email } }`                |

Errores típicos:
- 400: usuario existente o credenciales inválidas
- 500: error interno de servidor

### 4.2. Productos (`/api/products`)

| Método | URL                            | Parámetros / Body                                                                                                    | Respuesta OK                                                  |
|--------|--------------------------------|----------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|
| GET    | `/api/products`               | Header `x-auth-token`                                                                                                | Lista de productos activos del usuario                        |
| POST   | `/api/products`               | Body: `name, barcode, quantity, unit, expirationDate, category, imageUrl, nutriscore, brands`                        | 201: producto creado, o 200: producto actualizado (suma qty)  |
| GET    | `/api/products/check/:barcode`| Params: `barcode`, header `x-auth-token`                                                                             | Lista de productos activos con ese código                     |
| GET    | `/api/products/:id`           | Params: `id`, header `x-auth-token`                                                                                  | Producto con ese `id`                                         |
| PUT    | `/api/products/:id`           | Params: `id`, body con campos a actualizar, header `x-auth-token`                                                    | Producto actualizado                                          |
| DELETE | `/api/products/:id`           | Params: `id`, header `x-auth-token`                                                                                  | `{ message: 'Producto eliminado' }`                           |

---

## 5. Flujo de datos: de escanear un producto a mostrar recetas

### 5.1. Escaneo del producto

1. El usuario accede a la ruta `/scan` (protegida por `AuthGuard` en Angular).
2. El componente `ScannerComponent` utiliza `@zxing/ngx-scanner` para leer el código de barras con la cámara.
3. Cuando se obtiene un código, `ScanPageComponent` recibe el valor y ejecuta `handleScan(barcode)`.

### 5.2. Verificación en la despensa (backend)

4. `ScanPageComponent` llama al servicio `ProductService.checkProductByBarcode(barcode)`.
5. El frontend hace una petición `GET /api/products/check/:barcode` al backend con el token JWT.
6. Si ya existe el producto en la base de datos:
   - Se reutiliza la misma unidad (por ejemplo, `g`, `kg`, `ud`) para el formulario.
   - Se muestra un mensaje informativo mediante PrimeNG `MessageService`.

### 5.3. Consulta a OpenFoodFacts

7. `ScanPageComponent` llama al servicio `OpenFoodFactsService.getProduct(barcode)`.
8. Este servicio consulta la API pública de OpenFoodFacts:
   - `GET https://world.openfoodfacts.org/api/v2/product/{barcode}`
9. Si la respuesta contiene producto:
   - Se rellenan automáticamente nombre, imagen, marca, Nutriscore, categorías, etc.
   - El usuario solo debe completar cantidad, fecha de caducidad y otros detalles.
10. Si no se encuentra el producto o hay error:
    - La pantalla pasa a modo manual y el usuario introduce los datos desde cero.

### 5.4. Guardado del producto en MongoDB

11. Cuando el usuario confirma el formulario, `ScanPageComponent` llama a `ProductService.addProduct(...)`.
12. El servicio realiza un `POST /api/products` con la información del producto.
13. En el backend:
    - El middleware `auth` valida el JWT a través de `x-auth-token`.
    - Se comprueba si ya existe un producto activo con el mismo `barcode`, `unit` y fecha de caducidad normalizada.
    - Si existe, se suma la cantidad al registro actual.
    - Si no existe, se crea un nuevo documento `Product` en MongoDB.

### 5.5. Listado de la despensa

14. En la ruta `/pantry`, `PantryListComponent` llama a `ProductService.getProducts()`.
15. `GET /api/products` devuelve todos los productos activos ordenados por fecha de caducidad.
16. El usuario puede ver, editar cantidades y marcar productos como consumidos/eliminados a través de los endpoints correspondientes.

### 5.6. Obtención de recetas (Spoonacular + MyMemory)

17. En la ruta `/recipes`, `RecipeRecommendationsComponent` vuelve a llamar a `ProductService.getProducts()` para obtener la lista de productos del usuario.
18. Se llama a `RecipeService.getRecipes(products)` pasando la lista completa de productos.
19. El servicio:
    - Limpia los nombres de los productos en español eliminando palabras ruido (marcas, adjetivos, etc.).
    - Traduce la lista de ingredientes de español a inglés usando MyMemory (ES → EN).
    - Llama a Spoonacular con los ingredientes en inglés:
      - `GET https://api.spoonacular.com/recipes/findByIngredients?ingredients=...&number=10&ranking=1&ignorePantry=true&apiKey=API_KEY`
    - Enriquece cada receta con información de:
      - Ingredientes realmente utilizados de la despensa.
      - Ingredientes faltantes.
      - Prioridad por productos que caducan pronto.
    - Traduce los ingredientes faltantes de nuevo a español (EN → ES) usando MyMemory, en lotes para no superar los límites de la API.

### 5.7. Detalle de receta e instrucciones traducidas

20. Al abrir una receta, `RecipeRecommendationsComponent` llama a `RecipeService.getRecipeDetails(id, contextIngredients)`.
21. Este servicio consulta Spoonacular:
    - `GET https://api.spoonacular.com/recipes/{id}/information?includeNutrition=false&language=es&apiKey=API_KEY`
22. Las instrucciones (`analyzedInstructions` / pasos) se traducen si es necesario con MyMemory y se formatean como lista ordenada `<ol>`.
23. También se aseguran las traducciones de los ingredientes usados y faltantes.
24. El usuario ve en un modal:
    - Imagen de la receta, tiempo y raciones.
    - Ingredientes disponibles y faltantes en español.
    - Pasos de la receta en español.

---

## 6. Base de datos (MongoDB)

La conexión está definida en `backend/src/config/db.js` y utiliza la variable `MONGODB_URI`.

### 6.1. Colección `users`

Modelo `User`:
- `name`: String, requerido.
- `email`: String, requerido, único.
- `password`: String, requerido (hash de bcrypt).
- `createdAt`: Date, por defecto `Date.now`.

Se utiliza para:
- Registro de usuarios.
- Login y generación de tokens JWT.

### 6.2. Colección `products`

Modelo `Product`:
- `userId`: ObjectId (ref `User`), requerido. Propietario del producto.
- `name`: String, requerido, nombre del producto.
- `barcode`: String, requerido, código de barras.
- `quantity`: Number, por defecto 1, mínimo 0.
- `unit`: String, enum `['ud', 'g', 'kg', 'ml', 'L']`, por defecto `'ud'`.
- `expirationDate`: Date, requerido.
- `category`: String, por defecto `'General'`.
- `imageUrl`: String, opcional.
- `nutriscore`: String, opcional, almacenado en mayúsculas.
- `brands`: String, opcional.
- `status`: String, enum `['active', 'consumed', 'expired', 'discarded']`, por defecto `'active'`.
- `addedDate`: Date, por defecto `Date.now`.
- Timestamps automáticos: `createdAt`, `updatedAt`.

Índices:
- `expirationDate: 1` → ordenar/filtrar por fecha de caducidad.
- `userId: 1` → filtrar por usuario.
- `barcode: 1` → búsqueda rápida por código de barras.

---

## 7. Seguridad y variables de entorno

### 7.1. Backend

Se utiliza `dotenv` para gestionar variables de entorno en `backend/.env`:

- `MONGODB_URI` → cadena de conexión a MongoDB.
- `JWT_SECRET` → clave secreta para firmar y verificar tokens JWT.
- `PORT` → puerto HTTP del servidor Node.

La autenticación se basa en:
- Generación de JWT en `/api/auth/login` y `/api/auth/register`.
- Envío del token en el header `x-auth-token` en todas las peticiones privadas.
- Middleware `auth` que:
  - Verifica el token.
  - Añade `req.user` al objeto de petición.

### 7.2. API Keys externas

- **Spoonacular**: se utiliza una API Key para obtener recetas. Actualmente se configura en el servicio de Angular (`RecipeService`) y debería extraerse a variables de entorno / configuración segura para entornos reales.
- **MyMemory**: servicio de traducción utilizado sin API key dedicada (modo gratuito).
- **OpenFoodFacts**: API pública que no requiere clave.

Se recomienda no subir API Keys reales al repositorio y gestionarlas mediante `.env` y/o mecanismos de configuración específicos del entorno.

---

## 8. Rutas principales del Frontend

El enrutado Angular se define en `frontend/src/app/app.routes.ts`:

- `/login` → pantalla de inicio de sesión.
- `/register` → registro de usuario.
- `/scan` → escanear producto (protegida por `AuthGuard`).
- `/pantry` → listado de productos en la despensa (protegida).
- `/recipes` → sugerencias de recetas (protegida).
- `/` → redirección a `/pantry`.

---

## 9. Próximos pasos y mejoras

Algunas posibles mejoras futuras:
- Mover las API Keys al backend y exponer endpoints propios para Spoonacular y traducciones.
- Añadir más filtros de recetas (tiempo de preparación, tipo de dieta, etc.).
- Implementar tests end-to-end y cobertura más amplia en frontend y backend.
- Añadir notificaciones automáticas (email o push) cuando un producto esté a punto de caducar.

