import { provideHttpClient } from '@angular/common/http';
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
});
