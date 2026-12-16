import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import {
  SolicitudReporteRequest,
  SolicitudReporteResponse
} from '../models/solicitud-reporte.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class SolicitudReporteService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url =
    `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.SOLICITUD_REPORTE}`;

  crear(request: SolicitudReporteRequest): Observable<SolicitudReporteResponse> {
    return this.http.post<SolicitudReporteResponse>(this.url, request, {
      headers: this.auth.obtenerHeadersAutenticacion()
    }).pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST));
  }

  obtenerPendientes(): Observable<SolicitudReporteResponse[]> {
    return this.http.get<SolicitudReporteResponse[]>(`${this.url}/pendientes`, {
      headers: this.auth.obtenerHeadersAutenticacion()
    }).pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST));
  }

  obtenerTodas(): Observable<SolicitudReporteResponse[]> {
    return this.http.get<SolicitudReporteResponse[]>(this.url, {
      headers: this.auth.obtenerHeadersAutenticacion()
    }).pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST));
  }

  aceptar(idSolicitud: number): Observable<SolicitudReporteResponse> {
    return this.http.post<SolicitudReporteResponse>(
      `${this.url}/${idSolicitud}/aceptar`,
      null,
      { headers: this.auth.obtenerHeadersAutenticacion() }
    ).pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST));
  }

  rechazar(idSolicitud: number): Observable<SolicitudReporteResponse> {
    return this.http.post<SolicitudReporteResponse>(
      `${this.url}/${idSolicitud}/rechazar`,
      null,
      { headers: this.auth.obtenerHeadersAutenticacion() }
    ).pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST));
  }
}
