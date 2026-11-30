import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { CatalogService, Materia, Producto, Proveedor } from './catalog.service';
import { AuthService } from './auth.service';

type Tab = 'materias' | 'productos' | 'proveedores';
type Registro = Materia | Producto | Proveedor;

import { FieldErrorComponent } from './field-error.component';

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [FormsModule, FieldErrorComponent, RouterLink],
  template: `
    <main class="shell">
      <header class="topbar">
        <a class="brand brand-link" routerLink="/home"><span class="brand-mark small">FT</span><strong>FoodTrace</strong></a>
        <div class="user-area"><span>{{ auth.session?.username }} · {{ auth.session?.rol }}</span><button class="ghost-button" (click)="logout()">Salir</button></div>
      </header>
      <section class="page-heading">
        <div><p class="eyebrow">{{ auth.isAdmin ? 'GESTIÓN' : 'CONSULTA' }}</p><h1>Catálogos</h1><p class="muted">{{ auth.isAdmin ? 'Administra la información base de tu operación.' : 'Consulta los registros activos de tu operación.' }}</p></div>
        <a class="secondary-link" routerLink="/home">← Volver al inicio</a>
      </section>
      <nav class="tabs">
        <button [disabled]="saving" [class.active]="tab === 'materias'" (click)="select('materias')">Materias primas</button>
        <button [disabled]="saving" [class.active]="tab === 'productos'" (click)="select('productos')">Productos</button>
        <button [disabled]="saving" [class.active]="tab === 'proveedores'" (click)="select('proveedores')">Proveedores</button>
      </nav>
      @if (error) { <p class="error feedback" role="alert">{{ error }}</p> }
      @if (message) { <p class="success feedback" role="status">{{ message }}</p> }
      @if (pending && auth.isAdmin) {
        <section class="panel deactivate-confirm" role="region" aria-label="Confirmar desactivación">
          <h2>Desactivar {{ pending.nombre }}</h2>
          <p>Dejará de estar disponible para nuevas operaciones. Sus relaciones e historial se conservarán.</p>
          <div class="row-actions">
            <button type="button" class="danger-button" [disabled]="saving" (click)="deactivate()">{{ saving ? 'Desactivando...' : 'Confirmar desactivación' }}</button>
            <button type="button" class="ghost-button" [disabled]="saving" (click)="pending = null">Cancelar</button>
          </div>
        </section>
      }
      <section class="catalog-layout" [class.readonly-catalog]="!auth.isAdmin">
        @if (auth.isAdmin) {
          <form #catalogForm="ngForm" class="panel compact-form" (ngSubmit)="catalogForm.valid && save(catalogForm)">
            <p class="eyebrow">{{ editingId === null ? 'NUEVO REGISTRO' : 'EDITAR REGISTRO' }}</p>
            <h2>{{ editingId === null ? 'Registrar' : 'Editar' }} {{ singular }}</h2>
            <fieldset [disabled]="saving || pending !== null">
              <label>Nombre<input name="nombre" [(ngModel)]="model.nombre" required [maxlength]="tab === 'proveedores' ? 150 : 120" pattern="[\\s\\S]*\\S[\\s\\S]*"
                #nombreField="ngModel"
                [attr.aria-invalid]="(nombreField.dirty || nombreField.touched) && (nombreField.invalid) ? true : null" aria-describedby="nombre-error">
                <app-field-error id="nombre-error" [control]="nombreField" requiredMessage="Ingresa un nombre." patternMessage="Ingresa al menos un carácter distinto de un espacio." />
              </label>
              @if (tab === 'proveedores') {
                <label>RUC<input name="ruc" type="number" min="1" step="1" [(ngModel)]="model.ruc" required pattern="[1-9][0-9]*" max="9007199254740991"
                  #rucField="ngModel"
                  [attr.aria-invalid]="(rucField.dirty || rucField.touched) && (rucField.invalid) ? true : null" aria-describedby="ruc-error">
                  <app-field-error id="ruc-error" [control]="rucField" requiredMessage="Ingresa el RUC." patternMessage="Ingresa un número entero positivo." />
                </label>
                <label>Calificación<select name="calificacion" [(ngModel)]="model.calificacion" required
                  #calificacionField="ngModel"
                  [attr.aria-invalid]="(calificacionField.dirty || calificacionField.touched) && (calificacionField.invalid) ? true : null" aria-describedby="calificacion-error">@for (rating of ratings; track rating) { <option [ngValue]="rating">{{ rating }}</option> }</select>
                  <app-field-error id="calificacion-error" [control]="calificacionField" requiredMessage="Selecciona una calificación." />
                </label>
              } @else {
                @if (tab === 'materias') {
                  <label>Unidad de medida<select name="unidad" [(ngModel)]="model.unidadMedida" required
                    #unidadField="ngModel"
                    [attr.aria-invalid]="(unidadField.dirty || unidadField.touched) && (unidadField.invalid) ? true : null" aria-describedby="unidad-error"><option value="KG">Kilogramos</option><option value="L">Litros</option><option value="UNIDAD">Unidad</option></select>
                    <app-field-error id="unidad-error" [control]="unidadField" requiredMessage="Selecciona una unidad de medida." />
                  </label>
                }
                <label>Descripción<textarea name="descripcion" [(ngModel)]="model.descripcion" [maxlength]="tab === 'materias' ? 500 : 255"
                  #descripcionField="ngModel"
                  [attr.aria-invalid]="(descripcionField.dirty || descripcionField.touched) && (descripcionField.invalid) ? true : null" aria-describedby="descripcion-error"></textarea>
                  <app-field-error id="descripcion-error" [control]="descripcionField" />
                </label>
              }
            </fieldset>
            <button type="submit" [disabled]="saving || catalogForm.invalid || pending !== null">{{ saving ? 'Guardando...' : editingId === null ? 'Guardar registro' : 'Guardar cambios' }}</button>
            @if (editingId !== null) { <button type="button" class="ghost-button cancel-edit" [disabled]="saving" (click)="reset(); catalogForm.resetForm(model)">Cancelar edición</button> }
          </form>
        }
        <section class="panel table-panel">
          <div class="panel-heading"><div><p class="eyebrow">REGISTROS ACTIVOS</p><h2>{{ title }}</h2></div><button class="refresh-button" [disabled]="loading || saving" (click)="load()">Actualizar</button></div>
          @if (loading) { <p class="muted" role="status">Cargando registros...</p> }
          @else {
            <table>
              <thead><tr><th>Nombre</th><th>{{ tab === 'proveedores' ? 'RUC' : 'Descripción' }}</th><th>{{ tab === 'proveedores' ? 'Calificación' : tab === 'materias' ? 'Unidad' : 'Estado' }}</th>@if (auth.isAdmin) { <th>Acciones</th> }</tr></thead>
              <tbody>
                @for (item of registros; track item.id) {
                  <tr>
                    <td><strong>{{ item.nombre }}</strong></td>
                    <td>{{ detail(item) }}</td>
                    <td>{{ extra(item) }}</td>
                    @if (auth.isAdmin) {
                      <td><div class="row-actions"><button type="button" class="ghost-button" [disabled]="saving || pending !== null" (click)="edit(item)">Editar</button><button type="button" class="ghost-button danger-text" [disabled]="saving || pending !== null" (click)="pending = item; error = ''; message = ''">Desactivar</button></div></td>
                    }
                  </tr>
                } @empty { <tr><td [attr.colspan]="auth.isAdmin ? 4 : 3">No hay registros activos.</td></tr> }
              </tbody>
            </table>
          }
        </section>
      </section>
    </main>
  `
})
export class CatalogosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  readonly ratings = [0, 1, 2, 3, 4, 5];
  tab: Tab = 'materias';
  registros: Registro[] = [];
  model = this.emptyModel();
  editingId: number | null = null;
  pending: Registro | null = null;
  loading = false; saving = false; error = ''; message = '';
  private loadId = 0;

  get title(): string { return this.tab === 'materias' ? 'Materias primas' : this.tab === 'productos' ? 'Productos' : 'Proveedores'; }
  get singular(): string { return this.tab === 'materias' ? 'materia prima' : this.tab === 'productos' ? 'producto' : 'proveedor'; }
  ngOnInit(): void { this.load(); }
  detail(item: Registro): string | number { return 'ruc' in item ? item.ruc : item.descripcion || 'Sin descripción'; }
  extra(item: Registro): string { return 'calificacion' in item ? `${item.calificacion}/5` : 'unidadMedida' in item ? item.unidadMedida : 'Activo'; }

  select(tab: Tab): void {
    if (this.saving) return;
    this.tab = tab; this.reset(); this.pending = null; this.error = ''; this.message = ''; this.load();
  }

  load(): void {
    const id = ++this.loadId;
    this.loading = true; this.error = '';
    const source: Observable<Registro[]> = this.tab === 'materias' ? this.catalog.materias : this.tab === 'productos' ? this.catalog.productos : this.catalog.proveedores;
    source.subscribe({
      next: items => { if (id === this.loadId) { this.registros = items; this.loading = false; } },
      error: () => { if (id === this.loadId) { this.registros = []; this.error = 'No se pudieron cargar los registros.'; this.loading = false; } }
    });
  }

  edit(item: Registro): void {
    if (!this.auth.isAdmin || this.saving) return;
    this.editingId = item.id; this.error = ''; this.message = '';
    this.model = { ...this.emptyModel(), nombre: item.nombre,
      ...('ruc' in item ? { ruc: item.ruc, calificacion: item.calificacion } : { descripcion: item.descripcion ?? '' }),
      ...('unidadMedida' in item ? { unidadMedida: item.unidadMedida } : {}) };
  }

  save(form: NgForm): void {
    if (!this.auth.isAdmin || this.saving || form.invalid || this.pending) return;
    this.error = ''; this.message = '';
    const value = { ...this.model, nombre: this.model.nombre.trim(), descripcion: this.model.descripcion.trim() };
    if (!value.nombre || (this.tab === 'proveedores' && (!Number.isSafeInteger(value.ruc) || value.ruc < 1))) {
      this.error = 'Completa un nombre y, para proveedores, un RUC positivo válido.'; return;
    }
    this.saving = true;
    const id = this.editingId;
    let request: Observable<Registro>;
    if (this.tab === 'materias') request = id === null ? this.catalog.createMateria(value) : this.catalog.updateMateria(id, value);
    else if (this.tab === 'productos') request = id === null ? this.catalog.createProducto(value) : this.catalog.updateProducto(id, value);
    else request = id === null ? this.catalog.createProveedor(value) : this.catalog.updateProveedor(id, value);
    request.subscribe({
      next: () => {
        this.saving = false; this.reset(); form.resetForm(this.model);
        this.message = id === null ? 'Registro creado.' : 'Cambios guardados.';
        this.load();
      },
      error: response => { this.saving = false; this.error = response.error?.error ?? 'No se pudo guardar el registro.'; }
    });
  }

  deactivate(): void {
    if (!this.auth.isAdmin || this.saving || !this.pending) return;
    const item = this.pending;
    this.saving = true; this.error = ''; this.message = '';
    this.catalog.deactivate(this.tab, item.id).subscribe({
      next: () => {
        this.saving = false; this.pending = null;
        if (this.editingId === item.id) this.reset();
        this.message = `${item.nombre} desactivado. El historial se conserva.`; this.load();
      },
      error: response => { this.saving = false; this.error = response.error?.error ?? 'No se pudo desactivar el registro.'; }
    });
  }

  private emptyModel() { return { nombre: '', descripcion: '', unidadMedida: 'KG', ruc: 0, calificacion: 0 }; }
  reset(): void { this.editingId = null; this.model = this.emptyModel(); }
  logout(): void { this.auth.logout(); this.router.navigateByUrl('/login'); }
}
