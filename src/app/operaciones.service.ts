import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface OperacionResponse {
  id?: number;
  codigo?: string;
  estado?: string;
}

export interface ControlCalidad {
  id: number;
  responsable: string;
  evidencia: string | null;
  observacion: string;
  fecha: string;
  dictamen: 'APROBADO' | 'RECHAZADO';
}

@Injectable({ providedIn: 'root' })
export class OperacionesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api';

  recibir(value: {
    proveedorId: number;
    materiaPrimaId: number;
    fechaVencimiento: string;
    cantidad: number;
  }): Observable<OperacionResponse> {
    return this.http.post<OperacionResponse>(`${this.apiUrl}/trazabilidad/recepciones`, value);
  }

  producir(value: {
    productoId: number;
    codigo: string;
    cantidad: number;
    fechaProduccion: string;
    consumos: Array<{ loteEntradaId: number; cantidadConsumida: number }>;
  }): Observable<OperacionResponse> {
    return this.http.post<OperacionResponse>(`${this.apiUrl}/trazabilidad/producciones`, value);
  }

  historial(tipo: 'produccion' | 'entrada', id: number): Observable<ControlCalidad[]> {
    const ruta = tipo === 'entrada' ? 'entrada' : 'lote';
    return this.http.get<ControlCalidad[]>(`${this.apiUrl}/calidad/controles/${ruta}/${id}`);
  }

  controlarEntrada(value: {
    loteEntradaId: number; evidencia: string; observacion: string;
    dictamen: 'APROBADO' | 'RECHAZADO';
  }): Observable<ControlCalidad> {
    return this.http.post<ControlCalidad>(`${this.apiUrl}/calidad/controles/entrada`, value);
  }

  controlarCalidad(value: {
    loteProduccionId: number;
    evidencia?: string;
    observacion: string;
    dictamen: 'APROBADO' | 'RECHAZADO';
  }): Observable<ControlCalidad> {
    return this.http.post<ControlCalidad>(`${this.apiUrl}/calidad/controles`, value);
  }
}
