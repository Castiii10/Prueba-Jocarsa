import { Routes } from '@angular/router';
import { ScanPageComponent } from './components/scan-page/scan-page.component';
import { PantryListComponent } from './components/pantry-list/pantry-list.component';
import { RecipeRecommendationsComponent } from './components/recipe-recommendations/recipe-recommendations.component';
import { ShoppingListComponent } from './components/shopping-list/shopping-list.component';
import { EcoDashboardComponent } from './components/eco-dashboard/eco-dashboard.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { AuthGuard } from './auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'pantry', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'scan', component: ScanPageComponent, canActivate: [AuthGuard] },
  { path: 'pantry', component: PantryListComponent, canActivate: [AuthGuard] },
  { path: 'recipes', component: RecipeRecommendationsComponent, canActivate: [AuthGuard] },
  { path: 'shopping-list', component: ShoppingListComponent, canActivate: [AuthGuard] },
  { path: 'eco', component: EcoDashboardComponent, canActivate: [AuthGuard] }
];
