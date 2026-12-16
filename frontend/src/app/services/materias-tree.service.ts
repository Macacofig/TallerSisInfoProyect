import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, timeout } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { MateriaArea, MateriaTree } from '../data/materias-tree.data';

interface MateriaApiResponse {
  id: number;
  codigo: string;
  nombre: string;
  carrera: string;
  semestre: number;
  prerequisitos: string[];
  creditos?: number | null;
  area?: string | null;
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

const AREAS_MATERIA: readonly MateriaArea[] = [
  'CIENCIAS_BASICAS',
  'ING_SOFTWARE',
  'IA',
  'SISTEMAS_INFO',
  'HARDWARE_REDES',
  'OPTATIVA',
  'GENERICA',
];

const PALABRAS_MINUSCULAS = new Set([
  'a', 'al', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'o', 'para', 'por', 'sin', 'y',
]);
const SIGLAS = new Set(['fhc', 'ia', 'tic', 'i', 'ii', 'iii', 'iv', 'v']);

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
    return this.http.get<string[]>(this.carrerasUrl).pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST));
  }

  obtenerMaterias(carrera?: string): Observable<MateriaTree[]> {
    const options = carrera
      ? { params: new HttpParams().set('carrera', carrera) }
      : {};

    return this.http.get<MateriaApiResponse[]>(this.materiasUrl, options).pipe(
      timeout(APP_CONFIG.TIMEOUTS.API_REQUEST),
      map((materias) => materias.map((materia) => ({
        sigla: normalizarCodigo(materia.codigo),
        nombre: capitalizarNombre(materia.nombre),
        carrera: materia.carrera,
        creditos: materia.creditos ?? 0,
        area: areaDeApi(materia.area) ?? inferirArea(materia.codigo),
        semestreReferencia: materia.semestre,
        prerrequisitos: (materia.prerequisitos ?? []).map(normalizarCodigo),
      })))
    );
  }

  obtenerMateriasAprobadas(estudianteId: number, headers: HttpHeaders): Observable<string[]> {
    const url = this.urlMateriasAprobadas(estudianteId);
    return this.http.get<MateriasAprobadasApiResponse>(url, { headers }).pipe(
      map((response) => (response.materiasAprobadas ?? []).map(normalizarCodigo))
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
      { materias: materiasAprobadas.map(normalizarCodigo) },
      { headers }
    ).pipe(
      map((response) => (response.materiasAprobadas ?? []).map(normalizarCodigo))
    );
  }

  eliminarMateriaAprobada(
    estudianteId: number,
    codigoMateria: string,
    headers: HttpHeaders
  ): Observable<string[]> {
    const url = `${this.urlMateriasAprobadas(estudianteId)}/${encodeURIComponent(normalizarCodigo(codigoMateria))}`;
    return this.http.delete<MateriasAprobadasApiResponse>(url, { headers }).pipe(
      map((response) => (response.materiasAprobadas ?? []).map(normalizarCodigo))
    );
  }

  private urlMateriasAprobadas(estudianteId: number): string {
    return `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.ESTUDIANTE_MATERIAS_APROBADAS
      .replace('{id}', String(estudianteId))}`;
  }
}

function inferirArea(codigo: string): MateriaArea {
  const codigoNormalizado = normalizarCodigo(codigo);
  const areaConocida = AREA_POR_CODIGO[codigoNormalizado];
  if (areaConocida) {
    return areaConocida;
  }
  switch (codigoNormalizado.split('-')[0]) {
    case 'MAT':
    case 'FIS':
      return 'CIENCIAS_BASICAS';
    case 'FIL':
    case 'FHC':
    case 'DER':
      return 'GENERICA';
    case 'SIS':
      return 'ING_SOFTWARE';
    default:
      return 'GENERICA';
  }
}

function normalizarCodigo(codigo: string): string {
  return codigo.trim().toLocaleUpperCase('es');
}

function capitalizarNombre(nombre: string): string {
  let indicePalabra = 0;
  return nombre.trim().replace(/\s+/g, ' ').replace(
    /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g,
    (palabra) => {
      const minuscula = palabra.toLocaleLowerCase('es');
      const primeraPalabra = indicePalabra === 0;
      indicePalabra += 1;

      if (SIGLAS.has(minuscula)) {
        return palabra.toLocaleUpperCase('es');
      }
      if (!primeraPalabra && PALABRAS_MINUSCULAS.has(minuscula)) {
        return minuscula;
      }
      return minuscula.charAt(0).toLocaleUpperCase('es') + minuscula.slice(1);
    }
  );
}

function areaDeApi(area: string | null | undefined): MateriaArea | undefined {
  const normalizada = area
    ?.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  return AREAS_MATERIA.find((areaValida) => areaValida === normalizada);
}
