import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

import { FieldErrorComponent } from './field-error.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, FieldErrorComponent, RouterLink],
  template: `
    <main class="auth-layout">
      <section class="brand-panel">
        <span class="brand-mark">FT</span>
        <p class="eyebrow">TRAZABILIDAD ALIMENTARIA</p>
        <h1>Todo el recorrido de tus alimentos, en un solo lugar.</h1>
        <p class="muted">Gestiona calidad, materias primas y productos con FoodTrace.</p>
      </section>
      <section class="form-panel">
        <div class="form-card">
          <p class="eyebrow">BIENVENIDO</p>
          <h2>Iniciar sesión</h2>
          <p class="muted">Ingresa tus credenciales para continuar.</p>
          <form #loginForm="ngForm" (ngSubmit)="loginForm.valid && submit()">
            <label for="username">Usuario</label>
            <input id="username" name="username" [(ngModel)]="username" autocomplete="username" required pattern="[\\s\\S]*\\S[\\s\\S]*"
              #usernameField="ngModel"
              [attr.aria-invalid]="(usernameField.dirty || usernameField.touched) && (usernameField.invalid) ? true : null" aria-describedby="username-error">
              <app-field-error id="username-error" [control]="usernameField" requiredMessage="Ingresa tu usuario." patternMessage="Ingresa al menos un carácter distinto de un espacio." />
            <label for="password">Contraseña</label>
            <input id="password" name="password" [(ngModel)]="password" type="password" autocomplete="current-password" required pattern="[\\s\\S]*\\S[\\s\\S]*"
              #passwordField="ngModel"
              [attr.aria-invalid]="(passwordField.dirty || passwordField.touched) && (passwordField.invalid) ? true : null" aria-describedby="password-error">
              <app-field-error id="password-error" [control]="passwordField" requiredMessage="Ingresa tu contraseña." patternMessage="Ingresa al menos un carácter distinto de un espacio." />
            @if (error) { <p class="error">{{ error }}</p> }
            <button type="submit" [disabled]="loading || loginForm.invalid">
              {{ loading ? 'Ingresando...' : 'Ingresar' }}
            </button>
          </form>
          <p class="auth-switch">¿No tienes cuenta? <a class="secondary-link" routerLink="/registro">Registrarte como supervisor</a></p>
        </div>
      </section>
    </main>
  `
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  username = '';
  password = '';
  loading = false;
  error = '';

  submit(): void {
    if (this.loading || !this.username.trim() || !this.password) return;
    this.loading = true;
    this.error = '';
    this.auth.login({ username: this.username.trim(), password: this.password }).subscribe({
      next: () => this.router.navigateByUrl('/home'),
      error: (response: { error?: { error?: string; message?: string } }) => {
        this.error = response.error?.error ?? response.error?.message ?? 'No se pudo iniciar sesión. Verifica tus datos.';
        this.loading = false;
      }
    });
  }
}
