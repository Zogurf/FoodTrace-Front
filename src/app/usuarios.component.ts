import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

import { FieldErrorComponent } from './field-error.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [FormsModule, FieldErrorComponent, RouterLink],
  template: `
    <main class="shell">
      <header class="topbar">
        <a class="brand brand-link" [routerLink]="adminMode ? '/home' : '/login'"><span class="brand-mark small">FT</span><strong>FoodTrace</strong></a>
        @if (adminMode) {
          <div class="user-area"><span>{{ auth.session?.username }} · ADMIN</span><button class="ghost-button" (click)="logout()">Salir</button></div>
        } @else { <a class="secondary-link" routerLink="/login">Iniciar sesión</a> }
      </header>
      <section class="page-heading">
        <div><p class="eyebrow">{{ adminMode ? 'ADMINISTRACIÓN' : 'REGISTRO' }}</p>
          <h1>{{ adminMode ? 'Crear usuario' : 'Crear cuenta' }}</h1>
          <p class="muted">{{ adminMode ? 'Registra un usuario y asigna su rol.' : 'Tu cuenta se creará con el rol Supervisor.' }}</p>
        </div>
        @if (adminMode) { <a class="secondary-link" routerLink="/home">← Volver al inicio</a> }
      </section>
      <form #userForm="ngForm" class="panel user-form" (ngSubmit)="userForm.valid && submit(userForm)">
        <fieldset [disabled]="saving">
          <div class="two-fields">
            <label>Nombres<input name="nombres" [(ngModel)]="user.nombres" required autocomplete="given-name" pattern="[\\s\\S]*\\S[\\s\\S]*"
              #nombresField="ngModel"
              [attr.aria-invalid]="(nombresField.dirty || nombresField.touched) && (nombresField.invalid) ? true : null" aria-describedby="nombres-error">
              <app-field-error id="nombres-error" [control]="nombresField" requiredMessage="Ingresa los nombres." patternMessage="Ingresa al menos un carácter distinto de un espacio." />
            </label>
            <label>Apellidos<input name="apellidos" [(ngModel)]="user.apellidos" required autocomplete="family-name" pattern="[\\s\\S]*\\S[\\s\\S]*"
              #apellidosField="ngModel"
              [attr.aria-invalid]="(apellidosField.dirty || apellidosField.touched) && (apellidosField.invalid) ? true : null" aria-describedby="apellidos-error">
              <app-field-error id="apellidos-error" [control]="apellidosField" requiredMessage="Ingresa los apellidos." patternMessage="Ingresa al menos un carácter distinto de un espacio." />
            </label>
          </div>
          <label>Usuario<input name="username" [(ngModel)]="user.username" required minlength="4" maxlength="80" autocomplete="username" [pattern]="usernamePattern"
            #usernameField="ngModel"
            [attr.aria-invalid]="(usernameField.dirty || usernameField.touched) && (usernameField.invalid) ? true : null" aria-describedby="username-error">
            <app-field-error id="username-error" [control]="usernameField" requiredMessage="Ingresa un usuario." patternMessage="Ingresa al menos 4 caracteres sin contar los espacios de los extremos." />
          </label>
          <p class="muted form-hint">Entre 4 y 80 caracteres.</p>
          <label>Contraseña<input name="password" type="password" [(ngModel)]="user.password" required minlength="8" maxlength="120" autocomplete="new-password" pattern="[\\s\\S]*\\S[\\s\\S]*"
            #passwordField="ngModel"
            [attr.aria-invalid]="(passwordField.dirty || passwordField.touched) && (passwordField.invalid) ? true : null" aria-describedby="password-error">
            <app-field-error id="password-error" [control]="passwordField" requiredMessage="Ingresa una contraseña." patternMessage="Ingresa al menos un carácter distinto de un espacio." />
          </label>
          <p class="muted form-hint">Entre 8 y 120 caracteres.</p>
          <label>Confirmar contraseña<input name="confirmation" type="password" [(ngModel)]="confirmation" required autocomplete="new-password"
            #confirmationField="ngModel"
            [attr.aria-invalid]="(confirmationField.dirty || confirmationField.touched) && (confirmationField.invalid || (confirmation && confirmation !== user.password ? 'Las contraseñas no coinciden.' : '')) ? true : null" aria-describedby="confirmation-error">
            <app-field-error id="confirmation-error" [control]="confirmationField" requiredMessage="Confirma la contraseña." [extraMessage]="confirmation && confirmation !== user.password ? 'Las contraseñas no coinciden.' : ''" />
          </label>
          @if (adminMode) {
            <label>Rol<select name="rol" [(ngModel)]="rol" required
              #rolField="ngModel"
              [attr.aria-invalid]="(rolField.dirty || rolField.touched) && (rolField.invalid) ? true : null" aria-describedby="rol-error"><option value="SUPERVISOR">Supervisor</option><option value="ADMIN">Administrador</option></select>
              <app-field-error id="rol-error" [control]="rolField" requiredMessage="Selecciona un rol." />
            </label>
          }
        </fieldset>
        @if (error) { <p class="error" role="alert">{{ error }}</p> }
        @if (message) { <p class="success" role="status">{{ message }}</p> }
        <button type="submit" [disabled]="saving || userForm.invalid || confirmation !== user.password">{{ saving ? 'Guardando...' : adminMode ? 'Crear usuario' : 'Crear mi cuenta' }}</button>
      </form>
    </main>
  `
})
export class UsuariosComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly adminMode = inject(ActivatedRoute).snapshot.data['adminMode'] === true;
  user = { nombres: '', apellidos: '', username: '', password: '' };
  confirmation = '';
  rol: 'ADMIN' | 'SUPERVISOR' = 'SUPERVISOR';
  readonly usernamePattern = /^\s*\S(?:[\s\S]{2,}\S)\s*$/;
  saving = false; error = ''; message = '';

  submit(form: NgForm): void {
    if (this.saving || form.invalid || this.user.password !== this.confirmation) return;
    if (this.adminMode && !this.auth.isAdmin) return;
    const request = { ...this.user, nombres: this.user.nombres.trim(), apellidos: this.user.apellidos.trim(), username: this.user.username.trim() };
    this.error = ''; this.message = '';
    if (!request.nombres || !request.apellidos || request.username.length < 4) {
      this.error = 'Completa nombres, apellidos y un usuario de al menos 4 caracteres.'; return;
    }
    this.saving = true;
    const action = this.adminMode ? this.auth.createUser({ ...request, rol: this.rol }) : this.auth.register(request);
    action.subscribe({
      next: response => {
        this.saving = false;
        if (!this.adminMode) { this.router.navigateByUrl('/home'); return; }
        this.message = `Usuario ${response.username} creado con rol ${response.rol}.`;
        this.user = { nombres: '', apellidos: '', username: '', password: '' };
        this.confirmation = ''; this.rol = 'SUPERVISOR';
        form.resetForm({ ...this.user, confirmation: '', rol: this.rol });
      },
      error: response => {
        this.saving = false;
        this.error = response.error?.error ?? response.error?.message ?? 'No se pudo crear el usuario.';
      }
    });
  }

  logout(): void { this.auth.logout(); this.router.navigateByUrl('/login'); }
}
