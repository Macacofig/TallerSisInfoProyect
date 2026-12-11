import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import {
  HorarioMateriaAutomaticaResponse,
  HorarioMateriaRequest,
  HorarioNormalizacionResponse,
  HorarioGeneracionRequest,
  HorarioResponse2
} from '../models/horario';

export interface CargaAutomaticaResultado {
  materiasCrudas: HorarioMateriaRequest[];
  normalizacion: HorarioNormalizacionResponse;
}

@Injectable({
  providedIn: 'root'
})
export class HorariosService {
  private readonly http = inject(HttpClient);
  private readonly api = APP_CONFIG.API;

  obtenerDatos(
    materias: HorarioMateriaRequest[],
    sessionId?: string
  ): Observable<HorarioNormalizacionResponse> {
    const params = sessionId ? new HttpParams().set('sessionId', sessionId) : undefined;

    return this.http.post<HorarioNormalizacionResponse>(
      `${this.api.BASE_URL}${this.api.ENDPOINTS.HORARIOS_OBTENER_DATOS}`,
      materias,
      { params }
    );
  }

  generarHorarios(request: HorarioGeneracionRequest): Observable<HorarioResponse2[]> {
    return this.http.post<HorarioResponse2[]>(
      `${this.api.BASE_URL}${this.api.ENDPOINTS.HORARIOS_GENERAR}`,
      request
    );
  }

  obtenerCarrerasTotales(): Observable<string[]> {
    return this.http.get<string[]>(
      `${this.api.BASE_URL}${this.api.ENDPOINTS.CARRERAS_TOTALES}`
    );
  }

  /**
   * Pide al backend las materias cursables del estudiante y sus horarios crudos,
   * y los acumula en la sesión indicada (o crea una nueva).
   */
  cargarMateriasAutomaticas(
    carreraTotal: string,
    idEstudiante: number,
    sessionId?: string
  ): Observable<CargaAutomaticaResultado> {
    const params = new HttpParams()
      .set('carreraTotal', carreraTotal)
      .set('idEstudiante', String(idEstudiante));

    return this.http.get<HorarioMateriaAutomaticaResponse[]>(
      `${this.api.BASE_URL}${this.api.ENDPOINTS.HORARIOS_MATERIAS_AUTOMATICAS}`,
      { params }
    ).pipe(
      map(materias => (materias ?? []).map(materia =>
        this.normalizarMateriaAutomatica(materia)
      )),
      switchMap(materiasCrudas =>
        this.obtenerDatos(materiasCrudas, sessionId).pipe(
          map(normalizacion => ({ materiasCrudas, normalizacion }))
        )
      )
    );
  }

  private normalizarMateriaAutomatica(
    materia: HorarioMateriaAutomaticaResponse
  ): HorarioMateriaRequest {
    return {
      siglaMateria: this.texto(
        materia.SiglaMateria1 ?? materia.siglaMateria1 ?? materia.siglaMateria
      ),
      paralelo:
        materia.Paralelo1 ?? materia.paralelo1 ?? materia.paralelo ?? 1,
      nombreMateria: this.texto(
        materia.NombreMateria1 ?? materia.nombreMateria1 ?? materia.nombreMateria
      ),
      horarios: (materia.Horarios ?? materia.horarios ?? []).map(bloque => ({
        docenteNombre: this.texto(
          bloque.DocenteNombre1 ?? bloque.docenteNombre1 ?? bloque.docenteNombre
        ),
        dia: bloque.Dia ?? bloque.dia ?? 1,
        horas: this.texto(bloque.horas ?? bloque.Horas)
      }))
    };
  }

  private texto(valor: string | undefined): string {
    return (valor ?? '').trim();
  }
}
