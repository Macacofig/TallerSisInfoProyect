import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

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
        codigo: 'MAT-123',
        nombre: 'Álgebra Lineal',
        carrera: 'Ingeniería de Sistemas',
        semestre: 1,
        prerequisitos: [],
      }]);

    expect(response?.[0]).toEqual({
      sigla: 'MAT-123',
      nombre: 'Álgebra Lineal',
      creditos: 0,
      area: 'CIENCIAS_BASICAS',
      semestreReferencia: 1,
      prerrequisitos: [],
    });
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
});
