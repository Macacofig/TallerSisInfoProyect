import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { APP_CONFIG } from '../config/app-config';
import { SolicitudReporteResponse } from '../models/solicitud-reporte.model';
import { AuthService } from './auth.service';
import { SolicitudReporteService } from './solicitud-reporte.service';

describe('SolicitudReporteService', () => {
  let http: HttpTestingController;
  let service: SolicitudReporteService;
  const url = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.SOLICITUD_REPORTE}`;
  const respuesta: SolicitudReporteResponse = {
    id: 15,
    titulo: 'Parcial resuelto',
    idMaterial: 34,
    idEstudiante: 6,
    nombreEstudiante: 'Hugo Paz',
    estado: 'PENDIENTE'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            obtenerHeadersAutenticacion: () => new HttpHeaders({ Authorization: 'Bearer test-token' })
          }
        }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(SolicitudReporteService);
  });

  afterEach(() => http.verify());

  it('crea la solicitud de reporte con POST, cuerpo y JWT', () => {
    service.crear({ idMaterial: 34, idEstudiante: 6 }).subscribe(respuestaRecibida => {
      expect(respuestaRecibida).toEqual(respuesta);
    });

    const request = http.expectOne(url);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ idMaterial: 34, idEstudiante: 6 });
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush(respuesta);
  });

  it('lista pendientes y todas con GET y JWT', () => {
    service.obtenerPendientes().subscribe();
    const pendientes = http.expectOne(`${url}/pendientes`);
    expect(pendientes.request.method).toBe('GET');
    expect(pendientes.request.headers.get('Authorization')).toBe('Bearer test-token');
    pendientes.flush([respuesta]);

    service.obtenerTodas().subscribe();
    const todas = http.expectOne(url);
    expect(todas.request.method).toBe('GET');
    expect(todas.request.headers.get('Authorization')).toBe('Bearer test-token');
    todas.flush([respuesta]);
  });

  it('acepta y rechaza con POST y JWT', () => {
    service.aceptar(15).subscribe();
    service.rechazar(16).subscribe();

    const aceptar = http.expectOne(`${url}/15/aceptar`);
    expect(aceptar.request.method).toBe('POST');
    expect(aceptar.request.headers.get('Authorization')).toBe('Bearer test-token');
    aceptar.flush({ ...respuesta, estado: 'ACEPTADA', idMaterial: null });

    const rechazar = http.expectOne(`${url}/16/rechazar`);
    expect(rechazar.request.method).toBe('POST');
    expect(rechazar.request.headers.get('Authorization')).toBe('Bearer test-token');
    rechazar.flush({ ...respuesta, estado: 'RECHAZADA' });
  });
});
