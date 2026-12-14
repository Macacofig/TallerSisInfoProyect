import { TestBed } from '@angular/core/testing';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { Subject } from 'rxjs';
import { RouteLoadingService } from './route-loading.service';

describe('HU-62 navegación progresiva', () => {
  let events: Subject<unknown>;
  let service: RouteLoadingService;
  beforeEach(() => {
    events = new Subject();
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: { events } }] });
    service = TestBed.inject(RouteLoadingService);
  });

  it('muestra carga y la termina al completar la navegación', () => {
    events.next(new NavigationStart(1, '/login'));
    expect(service.loading()).toBe(true);
    events.next(new NavigationEnd(1, '/login', '/login'));
    expect(service.loading()).toBe(false);
    expect(service.failed()).toBe(false);
  });

  it('termina la carga al cancelar sin mostrar un error', () => {
    events.next(new NavigationStart(1, '/home'));
    events.next(new NavigationCancel(1, '/home', 'guard'));
    expect(service.loading()).toBe(false);
    expect(service.failed()).toBe(false);
  });

  it('conserva un error recuperable y lo limpia con la siguiente navegación', () => {
    events.next(new NavigationError(1, '/home', new Error('chunk unavailable')));
    expect(service.failed()).toBe(true);
    expect(service.retryUrl()).toBe('/home');
    expect(service.loading()).toBe(false);
    events.next(new NavigationStart(2, '/login'));
    expect(service.failed()).toBe(false);
    expect(service.retryUrl()).toBeNull();
    expect(service.loading()).toBe(true);
  });

  it('libera la suscripción al destruir el servicio', () => {
    TestBed.resetTestingModule();
    events.next(new NavigationStart(1, '/login'));
    expect(service.loading()).toBe(false);
  });
});
