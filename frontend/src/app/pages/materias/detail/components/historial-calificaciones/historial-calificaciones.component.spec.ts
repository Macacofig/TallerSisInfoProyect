import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HistorialCalificacionesComponent } from './historial-calificaciones.component';
import { APP_CONFIG } from '../../../../../config/app-config';

describe('HU-62 historial diferido', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('cancela la carga al destruir el panel', () => {
    const fixture = TestBed.createComponent(HistorialCalificacionesComponent);
    fixture.componentRef.setInput('gestiones', ['2025-1']);
    fixture.detectChanges();
    const request = TestBed.inject(HttpTestingController).expectOne(() => true);
    fixture.destroy();
    expect(request.cancelled).toBe(true);
  });

  it('cancela el período anterior cuando cambia el filtro', () => {
    const fixture = TestBed.createComponent(HistorialCalificacionesComponent);
    fixture.componentRef.setInput('gestiones', ['2025-1']);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const previous = http.expectOne(() => true);
    fixture.componentRef.setInput('gestiones', ['2025-2']);
    fixture.detectChanges();
    expect(previous.cancelled).toBe(true);
    http
      .expectOne((request) => request.url.endsWith('/2025-2'))
      .flush({
        dificultadPromedio: 5,
        cargaPromedio: 6,
        conocimientoPrevioPromedio: 7,
      });
    expect(fixture.componentInstance.datos).toEqual([
      { gestion: '2025-2', dificultad: 5, carga: 6, conocimiento: 7 },
    ]);
    expect(fixture.componentInstance.cargando).toBe(false);
  });

  it('termina el indicador si una consulta no responde', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(HistorialCalificacionesComponent);
      fixture.componentRef.setInput('gestiones', ['2025-1']);
      fixture.detectChanges();
      const request = TestBed.inject(HttpTestingController).expectOne(() => true);
      vi.advanceTimersByTime(APP_CONFIG.TIMEOUTS.API_REQUEST);
      expect(request.cancelled).toBe(true);
      expect(fixture.componentInstance.cargando).toBe(false);
      expect(fixture.componentInstance.datos).toEqual([]);
      expect(fixture.componentInstance.error).toBe('CALIFICATION_HISTORY_LOAD_ERROR');
    } finally {
      vi.useRealTimers();
    }
  });
});
