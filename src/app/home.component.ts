import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="shell">
      <header class="topbar">
        <a class="brand brand-link" routerLink="/home"><span class="brand-mark small">FT</span><strong>FoodTrace</strong></a>
        <div class="user-area">
          <span>{{ auth.session?.username }} · {{ auth.session?.rol }}</span>
          <button class="ghost-button" (click)="logout()">Cerrar sesión</button>
        </div>
      </header>
      <section class="welcome">
        <p class="eyebrow">PANEL PRINCIPAL</p>
        <h1>Hola, {{ auth.session?.username }}</h1>
        <p class="muted">Este es el inicio de tu plataforma de trazabilidad.</p>
      </section>
      <section class="quick-actions">
        <a class="dashboard-card accent" routerLink="/catalogos"><span>01</span><h2>Catálogos</h2><p>{{ auth.isAdmin ? 'Administra materias primas, productos y proveedores.' : 'Consulta materias primas, productos y proveedores.' }}</p><b>{{ auth.isAdmin ? 'Gestionar →' : 'Consultar →' }}</b></a>
        <a class="dashboard-card" routerLink="/trazabilidad"><span>02</span><h2>Trazabilidad</h2><p>Consulta el recorrido de lotes hacia atrás o adelante.</p><b>Consultar →</b></a>
        <a class="dashboard-card" routerLink="/operaciones"><span>03</span><h2>Operaciones</h2><p>{{ auth.isAdmin ? 'Registra recepciones y producciones.' : 'Registra recepciones, producciones y controles de calidad.' }}</p><b>Registrar →</b></a>
        @if (auth.isAdmin) {
          <a class="dashboard-card" routerLink="/usuarios"><span>04</span><h2>Usuarios</h2><p>Crea cuentas de administradores y supervisores.</p><b>Crear usuario →</b></a>
        }
      </section>
    </main>
  `
})
export class HomeComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
