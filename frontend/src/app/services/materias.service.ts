import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, map, shareReplay, timeout } from 'rxjs';

import { Materia } from '../models/materia';
import { APP_CONFIG } from '../config/app-config';

@Injectable({
  providedIn: 'root'
})
export class MateriasService {
  private pendiente?: Observable<Materia[]>;

  private readonly apiUrl =
    `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIAS}`;

  constructor(
    private readonly http: HttpClient
  ) {}

  obtenerMaterias(): Observable<Materia[]> {
    // Solo comparte solicitudes simultáneas del catálogo público. No retiene
    // datos entre navegaciones o sesiones y cada consulta posterior se actualiza.
    if (!this.pendiente) {
      this.pendiente = this.http.get<Materia[]>(this.apiUrl).pipe(
        timeout(APP_CONFIG.TIMEOUTS.API_REQUEST),
        finalize(() => { this.pendiente = undefined; }),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
    }
    return this.pendiente;
  }

  obtenerMateriaPorId(
    materiaId: number
  ): Observable<Materia | null> {

    return this.obtenerMaterias().pipe(
      map(
        (materias) =>
          materias.find(
            (materia) => materia.id === materiaId
          ) ?? null
      )
    );
  }
}
