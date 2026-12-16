import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { APP_CONFIG } from '../config/app-config';
import { MateriaTree } from '../data/materias-tree.data';
import { MateriasTreeService } from './materias-tree.service';

describe('MateriasTreeService', () => {
  let service: MateriasTreeService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MateriasTreeService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(MateriasTreeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('times out a stalled curriculum request and releases the connection', () => {
    vi.useFakeTimers();
    try {
      let error: Error | undefined;
      service.obtenerMaterias('Sistemas').subscribe({ error: value => { error = value; } });
      const request = httpMock.expectOne(req => req.url.endsWith('/materias'));
      vi.advanceTimersByTime(APP_CONFIG.TIMEOUTS.API_REQUEST);
      expect(error?.name).toBe('TimeoutError');
      expect(request.cancelled).toBe(true);
    } finally { vi.useRealTimers(); }
  });

  it('times out a stalled careers request', () => {
    vi.useFakeTimers();
    try {
      let error: Error | undefined;
      service.obtenerCarreras().subscribe({ error: value => { error = value; } });
      const request = httpMock.expectOne(req => req.url.endsWith('/materias/carreras'));
      vi.advanceTimersByTime(APP_CONFIG.TIMEOUTS.API_REQUEST);
      expect(error?.name).toBe('TimeoutError');
      expect(request.cancelled).toBe(true);
    } finally { vi.useRealTimers(); }
  });

  it('loads the available careers from the backend', () => {
    let careers: string[] | undefined;
    service.obtenerCarreras().subscribe((response) => {
      careers = response;
    });

    httpMock.expectOne(`${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.CARRERAS}`)
      .flush(['Ingeniería de Sistemas']);

    expect(careers).toEqual(['Ingeniería de Sistemas']);
  });

  it('maps backend subjects to the existing tree model', () => {
    let response: MateriaTree[] | undefined;
    service.obtenerMaterias().subscribe((materias) => {
      response = materias;
    });

    httpMock.expectOne(`${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIAS}`)
      .flush([{
        id: 1,
        codigo: ' mat-123 ',
        nombre: 'álgebra LINEAL',
        carrera: 'Ingeniería de Sistemas',
        semestre: 1,
        prerequisitos: ['sis-111'],
      }]);

    expect(response?.[0]).toEqual({
      sigla: 'MAT-123',
      nombre: 'Álgebra Lineal',
      carrera: 'Ingeniería de Sistemas',
      creditos: 0,
      area: 'CIENCIAS_BASICAS',
      semestreReferencia: 1,
      prerrequisitos: ['SIS-111'],
    });
  });

  it('keeps general-subject prefixes and maps their areas and names', () => {
    let response: MateriaTree[] | undefined;
    service.obtenerMaterias().subscribe((materias) => {
      response = materias;
    });

    httpMock.expectOne(`${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIAS}`)
      .flush([
        { id: 1, codigo: 'fil-107', nombre: 'PENSAMIENTO CRÍTICO', carrera: 'Sistemas', semestre: 1, prerequisitos: [] },
        { id: 2, codigo: 'fhc-140', nombre: 'fhc1', carrera: 'Sistemas', semestre: 2, prerequisitos: [] },
        { id: 3, codigo: 'der-394', nombre: 'DERECHO DE LAS TIC Y ÉTICA', carrera: 'Sistemas', semestre: 3, prerequisitos: [] },
        { id: 4, codigo: 'sis-111', nombre: 'INTRODUCCIÓN A LA PROGRAMACIÓN', carrera: 'Sistemas', semestre: 1, prerequisitos: [] },
      ]);

    expect(response).toHaveLength(4);
    expect(response?.map(({ sigla, area, nombre }) => ({ sigla, area, nombre }))).toEqual([
      { sigla: 'FIL-107', area: 'GENERICA', nombre: 'Pensamiento Crítico' },
      { sigla: 'FHC-140', area: 'GENERICA', nombre: 'FHC1' },
      { sigla: 'DER-394', area: 'GENERICA', nombre: 'Derecho de las TIC y Ética' },
      { sigla: 'SIS-111', area: 'ING_SOFTWARE', nombre: 'Introducción a la Programación' },
    ]);
  });

  it('passes an optional career filter to the backend', () => {
    service.obtenerMaterias('Ingeniería de Sistemas').subscribe();

    const request = httpMock.expectOne(
      (request) => request.url === `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIAS}`
    );
    expect(request.request.params.get('carrera')).toBe('Ingeniería de Sistemas');
    request.flush([]);
  });

  it('reads the approved subject codes for a student', () => {
    let approvedCodes: string[] | undefined;
    service.obtenerMateriasAprobadas(42, new HttpHeaders()).subscribe((codes) => {
      approvedCodes = codes;
    });

    const request = httpMock.expectOne(
      `${APP_CONFIG.API.BASE_URL}/estudiantes/42/materias-aprobadas`
    );
    expect(request.request.method).toBe('GET');
    request.flush({ materiasAprobadas: ['SIS-111'] });

    expect(approvedCodes).toEqual(['SIS-111']);
  });

  it('updates the approved subject codes for a student', () => {
    let approvedCodes: string[] | undefined;
    service.actualizarMateriasAprobadas(
      42,
      ['SIS-111'],
      new HttpHeaders({ Authorization: 'Bearer test' })
    ).subscribe((codes) => {
      approvedCodes = codes;
    });

    const request = httpMock.expectOne(
      `${APP_CONFIG.API.BASE_URL}/estudiantes/42/materias-aprobadas`
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ materias: ['SIS-111'] });
    expect(request.request.headers.get('Authorization')).toBe('Bearer test');
    request.flush({ materiasAprobadas: ['SIS-111'] });

    expect(approvedCodes).toEqual(['SIS-111']);
  });

  it('deletes one approved subject code for a student', () => {
    let approvedCodes: string[] | undefined;
    service.eliminarMateriaAprobada(
      42,
      'sis-111',
      new HttpHeaders({ Authorization: 'Bearer test' })
    ).subscribe((codes) => {
      approvedCodes = codes;
    });

    const request = httpMock.expectOne(
      `${APP_CONFIG.API.BASE_URL}/estudiantes/42/materias-aprobadas/SIS-111`
    );
    expect(request.request.method).toBe('DELETE');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test');
    request.flush({ materiasAprobadas: ['SIS-112'] });

    expect(approvedCodes).toEqual(['SIS-112']);
  });
});
