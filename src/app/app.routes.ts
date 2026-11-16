import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './auth.guard';
import { UsuariosComponent } from './usuarios.component';
import { HomeComponent } from './home.component';
import { LoginComponent } from './login.component';
import { CatalogosComponent } from './catalogos.component';
import { TrazabilidadComponent } from './trazabilidad.component';
import { OperacionesComponent } from './operaciones.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'login', component: LoginComponent },
  { path: 'registro', component: UsuariosComponent },
  { path: 'usuarios', component: UsuariosComponent, data: { adminMode: true }, canActivate: [adminGuard] },
  { path: 'home', component: HomeComponent, canActivate: [authGuard] },
  { path: 'catalogos', component: CatalogosComponent, canActivate: [authGuard] },
  { path: 'trazabilidad', component: TrazabilidadComponent, canActivate: [authGuard] },
  { path: 'operaciones', component: OperacionesComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'home' }
];
