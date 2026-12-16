import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, TimeoutError, catchError, map, timeout, throwError } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { ErrorAuth, RegistroRequest, RegistroResponse } from '../models/registrar';
import { LoginRequest, LoginResponse } from '../models/login';
import { SolicitarRecuperacionRequest, ConfirmarRecuperacionRequest, RecuperacionResponse } from '../models/recuperar-contrasena';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);

  private usuarioActual = signal<LoginResponse | null>(
    this.obtenerUsuarioGuardado()
  );
  private readonly urlRegistro =
    `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_REGISTER}`;  

  private readonly urlLogin =
  `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_LOGIN}`;

  private obtenerUsuarioGuardado(): LoginResponse | null {
    const usuarioGuardado = localStorage.getItem('usuario');

    if (!usuarioGuardado) {
      return null;
    }

    try {
      return JSON.parse(usuarioGuardado) as LoginResponse;
    } catch {
      localStorage.removeItem('usuario');
      return null;
    }
  }

  guardarUsuario(usuario: LoginResponse): void {
    this.usuarioActual.set(usuario);
    localStorage.setItem('usuario', JSON.stringify(usuario));
  }

  obtenerUsuario(): LoginResponse | null {
    return this.usuarioActual();
  }

  tieneSesionValida(): boolean {
    const token = this.usuarioActual()?.accessToken;
    if (!token) return false;

    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
    } catch {
      return false;
    }
  }

  tieneRolAdministrador(): boolean {
    const token = this.usuarioActual()?.accessToken;
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return payload.role === "ADMIN";
    } catch {
      return false;
    }
  }

  obtenerHeadersAutenticacion(): HttpHeaders {
    const token = this.usuarioActual()?.accessToken;
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return token ? headers.set('Authorization', `Bearer ${token}`) : headers;
  }


  obtenerUsuarioSignal() {
    return this.usuarioActual.asReadonly();
  }

  cerrarSesion(): void {
      this.usuarioActual.set(null);
      localStorage.removeItem('usuario');
  }

  private postAutenticacion<TRespuesta, TSolicitud>(
    url: string,
    datos: TSolicitud
  ): Observable<TRespuesta> {
    return this.http
      .post<TRespuesta>(url, datos, {
        headers: { 'Content-Type': 'application/json' }
      })
      .pipe(
        timeout(APP_CONFIG.TIMEOUTS.API_REQUEST),
        catchError((error: unknown) =>
          throwError(() => mapearErrorHttp(error))
        )
      );
  }

  registerUser(datos: RegistroRequest): Observable<RegistroResponse> {
    return this.postAutenticacion<RegistroResponse, RegistroRequest>(
      this.urlRegistro,
      datos
    );
  }

  loginUser(datos: LoginRequest): Observable<LoginResponse> {
    return this.postAutenticacion<LoginResponse, LoginRequest>(
      this.urlLogin,
      datos
    );
  }

  solicitarRecuperacion(datos: SolicitarRecuperacionRequest): Observable<RecuperacionResponse> {
    return this.postAutenticacion<RecuperacionResponse, SolicitarRecuperacionRequest>(
      `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_SOLICITAR_RECUPERACION}`, datos
    );
  }

  confirmarRecuperacion(datos: ConfirmarRecuperacionRequest): Observable<RecuperacionResponse> {
    return this.postAutenticacion<RecuperacionResponse, ConfirmarRecuperacionRequest>(
      `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_CONFIRMAR_RECUPERACION}`, datos
    );
  }

  actualizarUsuario(
    id: number,
    datos: {
      nombre: string;
      telefono: string;
      carrera: string;
    }
  ): Observable<LoginResponse> {

    const url = `${APP_CONFIG.API.BASE_URL}/estudiantes/${id}`;
    return this.http
      .put<LoginResponse>(url, datos, {
        headers: this.obtenerHeadersAutenticacion()
      })
      .pipe(
        map((response): LoginResponse => ({
          ...response,
          accessToken: response.accessToken ?? this.usuarioActual()?.accessToken,
          tokenType: response.tokenType ?? this.usuarioActual()?.tokenType,
          expiresIn: response.expiresIn ?? this.usuarioActual()?.expiresIn
        })),
        timeout(APP_CONFIG.TIMEOUTS.API_REQUEST),
        catchError((error: unknown) =>
          throwError(() => mapearErrorHttp(error))
        )
      );
  }
}

export function mapearErrorHttp(error: unknown): ErrorAuth {
  if (error instanceof TimeoutError) {
    return { codigo: 'TIEMPO_AGOTADO', estado: 0 };
  }

  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return { codigo: 'SIN_CONEXION', estado: 0 };
      case 400:
        if (esCorreoDuplicado(error.error)) {
          return { codigo: 'CORREO_DUPLICADO', estado: 400 };
        }
        return { codigo: 'VALIDACION', estado: 400, campos: extraerErroresPorCampo(error.error) };
      case 409:
        return { codigo: 'CORREO_DUPLICADO', estado: 409 };
      default:
        return { codigo: 'SERVIDOR', estado: error.status };
    }
  }

  return { codigo: 'SERVIDOR', estado: 0 };
}

function esCorreoDuplicado(cuerpo: unknown): boolean {
  const mensaje =
    typeof cuerpo === 'string'
      ? cuerpo
      : cuerpo !== null && typeof cuerpo === 'object'
        ? Object.values(cuerpo).filter(
            (valor): valor is string => typeof valor === 'string'
          ).join(' ')
        : '';

  const normalizado = mensaje
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  return /(?:correo|email)/.test(normalizado)
    && /(?:ya\s+(?:esta\s+)?registrad|already\s+(?:exists|registered)|duplicad)/.test(normalizado);
}

function extraerErroresPorCampo(cuerpo: unknown): Record<string, string> | undefined {
  const errores = (cuerpo as { errores?: unknown } | null)?.errores;
  if (!errores || typeof errores !== 'object') return undefined;

  const campos = Object.fromEntries(
    Object.entries(errores).filter(([, mensaje]) => typeof mensaje === 'string')
  ) as Record<string, string>;

  return Object.keys(campos).length > 0 ? campos : undefined;
}
