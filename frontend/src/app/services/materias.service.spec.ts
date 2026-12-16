import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MateriasService } from './materias.service';
import { APP_CONFIG } from '../config/app-config';

describe('HU-62 catálogo: reutilización solo durante la consulta', () => {
  let service: MateriasService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MateriasService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('comparte una solicitud simultánea y vuelve a consultar después de completarla', () => {
    const results: unknown[] = [];
    service.obtenerMaterias().subscribe((data) => results.push(data));
    service.obtenerMateriaPorId(99).subscribe((data) => results.push(data));
    http.expectOne((request) => request.method === 'GET').flush([]);
    expect(results).toEqual([[], null]);
    service.obtenerMaterias().subscribe();
    http.expectOne((request) => request.method === 'GET').flush([]);
  });

  it('permite reintentar tras un error HTTP', () => {
    const failed = vi.fn();
    service.obtenerMaterias().subscribe({ error: failed });
    http.expectOne(() => true).flush({}, { status: 503, statusText: 'Unavailable' });
    expect(failed).toHaveBeenCalledOnce();
    service.obtenerMaterias().subscribe();
    http.expectOne(() => true).flush([]);
  });

  it('cancela la red al destruir el último consumidor y permite una nueva consulta', () => {
    const subscription = service.obtenerMaterias().subscribe();
    const request = http.expectOne(() => true);
    subscription.unsubscribe();
    expect(request.cancelled).toBe(true);
    service.obtenerMaterias().subscribe();
    http.expectOne(() => true).flush([]);
  });

  it('finaliza una red bloqueada por timeout', () => {
    vi.useFakeTimers();
    try {
      const failed = vi.fn();
      service.obtenerMaterias().subscribe({ error: failed });
      const request = http.expectOne(() => true);
      vi.advanceTimersByTime(APP_CONFIG.TIMEOUTS.API_REQUEST);
      expect(failed).toHaveBeenCalledOnce();
      expect(request.cancelled).toBe(true);
      service.obtenerMaterias().subscribe();
      http.expectOne(() => true).flush([]);
    } finally {
      vi.useRealTimers();
    }
  });
});
