import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';
import { CatalogService, Materia, Producto, Proveedor } from './catalog.service';
import { ControlCalidad, OperacionesService } from './operaciones.service';

type OperationTab = 'recepcion' | 'produccion' | 'calidad';

@Component({
  selector: 'app-operaciones',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <main class="shell">
      <header class="topbar">
        <a class="brand brand-link" routerLink="/home"><span class="brand-mark small">FT</span><strong>FoodTrace</strong></a>
        <div class="user-area"><span>{{ auth.session?.username }} · {{ auth.session?.rol }}</span><button class="ghost-button" (click)="logout()">Salir</button></div>
      </header>
      <section class="page-heading">
        <div><p class="eyebrow">OPERACIÓN</p><h1>Registrar actividad</h1><p class="muted">Registra movimientos y controles para mantener la trazabilidad.</p></div>
        <a class="secondary-link" routerLink="/home">← Volver al inicio</a>
      </section>
      <nav class="tabs">
        <button [class.active]="tab === 'recepcion'" (click)="tab = 'recepcion'">Recepción</button>
        <button [class.active]="tab === 'produccion'" (click)="tab = 'produccion'">Producción</button>
        @if (auth.session?.rol === 'SUPERVISOR') {
          <button [class.active]="tab === 'calidad'" (click)="tab = 'calidad'">Control de calidad</button>
        }
      </nav>
      <section class="operation-layout">
        <form #operationForm="ngForm" class="panel operation-form" (ngSubmit)="operationForm.valid && submit()">
          @if (tab === 'recepcion') {
            <p class="eyebrow">NUEVA RECEPCIÓN</p><h2>Registrar lote de entrada</h2>
            <label>Proveedor<select name="proveedorId" [(ngModel)]="reception.proveedorId" required><option [ngValue]="0" disabled>Selecciona un proveedor</option>@for (item of proveedores; track item.id) { <option [ngValue]="item.id">{{ item.nombre }}</option> }</select></label>
            <label>Materia prima<select name="materiaId" [(ngModel)]="reception.materiaPrimaId" required><option [ngValue]="0" disabled>Selecciona una materia</option>@for (item of materias; track item.id) { <option [ngValue]="item.id">{{ item.nombre }} ({{ item.unidadMedida }})</option> }</select></label>
            <label>Cantidad<input name="cantidadRecepcion" type="number" min="0.01" step="0.01" [(ngModel)]="reception.cantidad" required></label>
            <label>Fecha de vencimiento<input name="vencimiento" type="date" [(ngModel)]="reception.fechaVencimiento" required></label>
          } @else if (tab === 'produccion') {
            <p class="eyebrow">NUEVA PRODUCCIÓN</p><h2>Registrar lote producido</h2>
            <label>Producto<select name="productoId" [(ngModel)]="production.productoId" required><option [ngValue]="0" disabled>Selecciona un producto</option>@for (item of productos; track item.id) { <option [ngValue]="item.id">{{ item.nombre }}</option> }</select></label>
            <label>Código del lote<input name="codigo" [(ngModel)]="production.codigo" placeholder="Ej. LOTE-2026-002" required></label>
            <label>Cantidad producida<input name="cantidadProduccion" type="number" min="0.01" step="0.01" [(ngModel)]="production.cantidad" required></label>
            <label>Fecha de producción<input name="fechaProduccion" type="date" [(ngModel)]="production.fechaProduccion" required></label>
            @for (consumo of production.consumos; track $index; let i = $index) {
              <fieldset class="consumo-row">
                <legend>Insumo {{ i + 1 }}</legend>
                <div class="two-fields">
                  <label>ID lote de entrada<input [name]="'loteEntradaId' + i" type="number" min="1" step="1" [(ngModel)]="consumo.loteEntradaId" required></label>
                  <label>Cantidad consumida<input [name]="'cantidadConsumida' + i" type="number" min="0.01" step="0.01" [(ngModel)]="consumo.cantidadConsumida" required></label>
                </div>
                <button type="button" class="ghost-button" (click)="removeConsumo(i)" [disabled]="saving || production.consumos.length === 1">Quitar insumo</button>
              </fieldset>
            }
            <button type="button" class="ghost-button" (click)="addConsumo()" [disabled]="saving">Agregar insumo</button>
          } @else {
            <p class="eyebrow">NUEVO CONTROL</p><h2>Evaluar lote</h2>
            <label>Tipo de lote<select name="qualityTarget" [(ngModel)]="qualityTarget" (ngModelChange)="history = []"><option value="entrada">Entrada de materia prima</option><option value="produccion">Producción</option></select></label>
            <label>ID del lote<input name="loteProduccionId" type="number" min="1" [(ngModel)]="quality.loteProduccionId" (ngModelChange)="history = []" required></label>
            <label>Dictamen<select name="dictamen" [(ngModel)]="quality.dictamen"><option value="APROBADO">Aprobado</option><option value="RECHAZADO">Rechazado</option></select></label>
            <label>Observación<textarea name="observacion" [(ngModel)]="quality.observacion" required placeholder="Describe el resultado del control"></textarea></label>
            <label>Evidencia {{ quality.dictamen === 'APROBADO' ? '(obligatoria)' : '(opcional)' }}<input name="evidencia" [(ngModel)]="quality.evidencia" [required]="quality.dictamen === 'APROBADO'" maxlength="255" placeholder="URL o referencia"></label>
          }
          @if (message) { <p class="success">{{ message }}</p> }
          @if (error) { <p class="error">{{ error }}</p> }
          <button type="submit" [disabled]="saving || operationForm.invalid">{{ saving ? 'Enviando...' : 'Guardar operación' }}</button>
        </form>
        <aside class="panel help-panel">
          @if (tab === 'calidad') {
            <button type="button" (click)="loadHistory()" [disabled]="loadingHistory || quality.loteProduccionId < 1">Consultar historial</button>
            <p role="status">{{ historyError }}</p>
            @for (control of history; track control.id) {
              <article class="quality-history">
                <strong>{{ control.dictamen }}</strong>
                <p>{{ control.fecha | date:'short' }} · {{ control.responsable }}</p>
                <p>{{ control.observacion }}</p>
                <p>Evidencia: {{ control.evidencia || 'Sin evidencia' }}</p>
              </article>
            }
          }
          <span class="help-icon">i</span><h2>{{ helpTitle }}</h2><p class="muted">{{ helpText }}</p>
          <div class="workflow"><span>01</span><p>{{ stepOne }}</p><span>02</span><p>{{ stepTwo }}</p><span>03</span><p>{{ stepThree }}</p></div>
        </aside>
      </section>
    </main>
  `
})
export class OperacionesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly operations = inject(OperacionesService);
  private readonly router = inject(Router);
  tab: OperationTab = 'recepcion';
  proveedores: Proveedor[] = [];
  materias: Materia[] = [];
  productos: Producto[] = [];
  reception = { proveedorId: 0, materiaPrimaId: 0, fechaVencimiento: '', cantidad: 0 };
  production = { productoId: 0, codigo: '', cantidad: 0, fechaProduccion: '', consumos: [{ loteEntradaId: 0, cantidadConsumida: 0 }] };
  quality = { loteProduccionId: 0, evidencia: '', observacion: '', dictamen: 'APROBADO' as 'APROBADO' | 'RECHAZADO' };
  qualityTarget: 'entrada' | 'produccion' = 'entrada';
  history: ControlCalidad[] = [];
  loadingHistory = false; historyError = '';
  saving = false; error = ''; message = '';

  ngOnInit(): void {
    this.catalog.proveedores.subscribe({ next: (items) => this.proveedores = items, error: () => this.error = 'No se pudieron cargar los proveedores.' });
    this.catalog.materias.subscribe({ next: (items) => this.materias = items, error: () => this.error = 'No se pudieron cargar las materias primas.' });
    this.catalog.productos.subscribe({ next: (items) => this.productos = items, error: () => this.error = 'No se pudieron cargar los productos.' });
  }

  get helpTitle(): string { return this.tab === 'recepcion' ? 'Entrada de materia prima' : this.tab === 'produccion' ? 'Transformación' : 'Liberación de lote'; }
  get helpText(): string { return this.tab === 'recepcion' ? 'El lote se crea en CUARENTENA. Un supervisor debe aprobarlo con evidencia antes de usarlo en producción.' : this.tab === 'produccion' ? 'Usa un lote de entrada LIBERADO, vigente y con cantidad disponible. Su consumo se descuenta automáticamente.' : 'Aprobar libera el lote y exige evidencia. Rechazar impide su uso y conserva los controles anteriores en el historial.'; }
  get stepOne(): string { return this.tab === 'recepcion' ? 'Selecciona proveedor y materia prima.' : this.tab === 'produccion' ? 'Selecciona el producto final.' : 'Indica el lote que será evaluado.'; }
  get stepTwo(): string { return this.tab === 'recepcion' ? 'Indica cantidad y vencimiento.' : this.tab === 'produccion' ? 'Escribe un código único y cantidad.' : 'Elige el dictamen del control.'; }
  get stepThree(): string { return this.tab === 'recepcion' ? 'Guarda para iniciar la cuarentena.' : this.tab === 'produccion' ? 'Vincula un lote de entrada.' : 'Registra la observación del responsable.'; }

  loadHistory(): void {
    const id = this.quality.loteProduccionId;
    const target = this.qualityTarget;
    if (id < 1) return;
    this.loadingHistory = true; this.historyError = ''; this.history = [];
    this.operations.historial(target, id).subscribe({
      next: items => {
        if (target === this.qualityTarget && id === this.quality.loteProduccionId) {
          this.history = items;
          if (!items.length) this.historyError = 'Sin controles registrados.';
        }
        this.loadingHistory = false;
      },
      error: () => { this.loadingHistory = false; this.historyError = 'No se pudo consultar el historial.'; }
    });
  }

  addConsumo(): void {
    this.production.consumos.push({ loteEntradaId: 0, cantidadConsumida: 0 });
  }

  removeConsumo(index: number): void {
    if (this.production.consumos.length > 1) this.production.consumos.splice(index, 1);
  }

  submit(): void {
    if (this.saving) return;
    if (this.tab === 'calidad' && (this.auth.session?.rol !== 'SUPERVISOR' ||
        (this.quality.dictamen === 'APROBADO' && !this.quality.evidencia.trim()))) {
      this.error = 'Se requiere un supervisor y evidencia para aprobar.'; return;
    }
    if (this.tab === 'produccion') {
      const consumos = this.production.consumos;
      if (!consumos.length || consumos.some(c => !Number.isSafeInteger(c.loteEntradaId) || c.loteEntradaId < 1 ||
          !Number.isFinite(c.cantidadConsumida) || c.cantidadConsumida <= 0)) {
        this.error = 'Cada insumo necesita un ID de lote válido y una cantidad positiva.'; return;
      }
      if (new Set(consumos.map(c => c.loteEntradaId)).size !== consumos.length) {
        this.error = 'No puedes repetir el mismo lote de entrada.'; return;
      }
    }
    this.saving = true; this.error = ''; this.message = '';
    const done = (text: string): void => { this.saving = false; this.message = text; };
    const failed = (response: { error?: { error?: string } }): void => { this.saving = false; this.error = response.error?.error ?? 'No se pudo guardar la operación.'; };
    if (this.tab === 'recepcion') {
      this.operations.recibir(this.reception).subscribe({ next: (result) => done(`Recepción creada${result.id ? ` con ID ${result.id}` : ''}.`), error: failed });
    } else if (this.tab === 'produccion') {
      this.operations.producir({ productoId: this.production.productoId, codigo: this.production.codigo, cantidad: this.production.cantidad, fechaProduccion: this.production.fechaProduccion, consumos: this.production.consumos.map(c => ({ ...c })) }).subscribe({ next: (result) => done(`Producción creada${result.id ? ` con ID ${result.id}` : ''}.`), error: failed });
    } else {
      const request = this.qualityTarget === 'entrada'
        ? this.operations.controlarEntrada({ loteEntradaId: this.quality.loteProduccionId, evidencia: this.quality.evidencia, observacion: this.quality.observacion, dictamen: this.quality.dictamen })
        : this.operations.controlarCalidad(this.quality);
      request.subscribe({ next: () => { done('Control de calidad registrado correctamente.'); this.loadHistory(); }, error: failed });
    }
  }
  logout(): void { this.auth.logout(); this.router.navigateByUrl('/login'); }
}
