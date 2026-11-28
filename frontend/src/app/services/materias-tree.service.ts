import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { MateriaArea, MateriaTree } from '../data/materias-tree.data';

interface MateriaApiResponse {
  id: number;
  codigo: string;
  nombre: string;
  carrera: string;
  semestre: number;
  prerequisitos: string[];
}

interface MateriasAprobadasApiResponse {
  materiasAprobadas: string[];
}

const AREA_POR_CODIGO: Record<string, MateriaArea> = {
  'SIS-121': 'SISTEMAS_INFO',
  'SIS-122': 'SISTEMAS_INFO',
  'SIS-221': 'SISTEMAS_INFO',
  'SIS-225': 'SISTEMAS_INFO',
  'SIS-226': 'SISTEMAS_INFO',
  'SIS-227': 'SISTEMAS_INFO',
  'SIS-313': 'SISTEMAS_INFO',
  'SIS-324': 'SISTEMAS_INFO',
  'SIS-325': 'SISTEMAS_INFO',
  'SIS-133': 'HARDWARE_REDES',
  'SIS-231': 'HARDWARE_REDES',
  'SIS-233': 'HARDWARE_REDES',
  'SIS-331': 'HARDWARE_REDES',
  'SIS-334': 'HARDWARE_REDES',
  'SIS-361': 'HARDWARE_REDES',
  'SIS-362': 'HARDWARE_REDES',
  'SIS-363': 'HARDWARE_REDES',
  'SIS-251': 'IA',
  'SIS-252': 'IA',
  'SIS-351': 'IA',
  'SIS-352': 'IA',
};

@Injectable({
  providedIn: 'root',
})
export class MateriasTreeService {
  private readonly http = inject(HttpClient);
  private readonly materiasUrl =
    `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIAS}`;
  private readonly carrerasUrl =
    `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.CARRERAS}`;

  obtenerCarreras(): Observable<string[]> {
    return this.http.get<string[]>(this.carrerasUrl);
  }

  obtenerMaterias(carrera?: string): Observable<MateriaTree[]> {
    const options = carrera
      ? { params: new HttpParams().set('carrera', carrera) }
      : {};

    return this.http.get<MateriaApiResponse[]>(this.materiasUrl, options).pipe(
      map((materias) => materias.map((materia) => ({
        sigla: materia.codigo,
        nombre: materia.nombre,
        creditos: 0,
        area: inferirArea(materia.codigo),
        semestreReferencia: materia.semestre,
        prerrequisitos: materia.prerequisitos ?? [],
      })))
    );
  }

  obtenerMateriasAprobadas(estudianteId: number, headers: HttpHeaders): Observable<string[]> {
    const url = this.urlMateriasAprobadas(estudianteId);
    return this.http.get<MateriasAprobadasApiResponse>(url, { headers }).pipe(
      map((response) => response.materiasAprobadas ?? [])
    );
  }

  actualizarMateriasAprobadas(
    estudianteId: number,
    materiasAprobadas: string[],
    headers: HttpHeaders
  ): Observable<string[]> {
    const url = this.urlMateriasAprobadas(estudianteId);
    return this.http.put<MateriasAprobadasApiResponse>(
      url,
      { materias: materiasAprobadas },
      { headers }
    ).pipe(
      map((response) => response.materiasAprobadas ?? [])
    );
  }

  private urlMateriasAprobadas(estudianteId: number): string {
    return `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.ESTUDIANTE_MATERIAS_APROBADAS
      .replace('{id}', String(estudianteId))}`;
  }
}

function inferirArea(codigo: string): MateriaArea {
  const areaConocida = AREA_POR_CODIGO[codigo];
  if (areaConocida) {
    return areaConocida;
  }
  if (/^(MAT|FIS)-/.test(codigo)) {
    return 'CIENCIAS_BASICAS';
  }
  if (/^(FIL|FHC|DER)-/.test(codigo)) {
    return 'GENERICA';
  }
  if (codigo.startsWith('SIS-')) {
    return 'ING_SOFTWARE';
  }
  return 'GENERICA';
}
