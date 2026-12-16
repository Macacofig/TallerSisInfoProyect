import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MateriaTree } from '../../../../data/materias-tree.data';
import { AuthService } from '../../../../services/auth.service';
import { LanguageService } from '../../../../services/language.service';
import { MateriasTreeService } from '../../../../services/materias-tree.service';
import { MateriasTreeComponent } from './materias-tree.component';

const subjects: MateriaTree[] = Array.from({ length: 48 }, (_, i) => ({
  sigla: 'TEST-' + (i + 1), nombre: 'Materia ' + (i + 1), creditos: 4,
  area: 'ING_SOFTWARE', semestreReferencia: Math.floor(i / 6) + 1,
  prerrequisitos: i >= 6 ? ['TEST-' + (i - 5)] : [],
}));

describe('Home tree progressive DOM', () => {
  let fixture: ComponentFixture<MateriasTreeComponent>;
  let component: MateriasTreeComponent;
  let observers: Array<{ callback: IntersectionObserverCallback; target?: Element; disconnect: ReturnType<typeof vi.fn<() => void>> }>;
  const service = {
    obtenerCarreras: vi.fn(() => of(['Sistemas', 'Informatica'])),
    obtenerMaterias: vi.fn<(carrera?: string) => Observable<MateriaTree[]>>(),
    obtenerMateriasAprobadas: vi.fn(() => of([])),
  };
  const cards = () => fixture.nativeElement.querySelectorAll('.materia-node__sigla');
  const pending = () => fixture.nativeElement.querySelectorAll('.subject-skeleton');
  const intersect = (index = 0) => {
    const observer = observers[index];
    observer.callback([{ isIntersecting: true, target: observer.target } as IntersectionObserverEntry], {} as IntersectionObserver);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    observers = [];
    vi.stubGlobal('IntersectionObserver', class {
      record: (typeof observers)[number];
      constructor(callback: IntersectionObserverCallback) {
        this.record = { callback, disconnect: vi.fn() }; observers.push(this.record);
      }
      observe(target: Element) { this.record.target = target; }
      disconnect() { this.record.disconnect(); }
    });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    service.obtenerMaterias.mockReset();
    service.obtenerCarreras.mockReturnValue(of(['Sistemas', 'Informatica']));
    service.obtenerMaterias.mockReturnValue(of(subjects));
    await TestBed.configureTestingModule({ imports: [MateriasTreeComponent], providers: [
      { provide: MateriasTreeService, useValue: service },
      { provide: AuthService, useValue: { obtenerUsuario: () => ({ carrera: 'Informatica' }), tieneSesionValida: () => false } },
    ] }).compileComponents();
    fixture = TestBed.createComponent(MateriasTreeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => { fixture.destroy(); vi.unstubAllGlobals(); });

  it('renders eight full cards and forty actual pending placeholders without starting a loop', () => {
    expect(cards()).toHaveLength(8); expect(pending()).toHaveLength(40);
    expect(observers).toHaveLength(40);
    fixture.detectChanges(); expect(cards()).toHaveLength(8);
    expect(component.carreraSeleccionada()).toBe('Informatica');
    expect(fixture.nativeElement.querySelector('.tree-career-control select').value).toBe('Informatica');
    expect(service.obtenerMaterias).toHaveBeenCalledWith('Informatica');
  });

  it('observes pending subjects without an interaction and keeps the full layout', () => {
    const layout = component.layout;
    const placeholder = pending()[0] as HTMLElement;
    const position = [placeholder.style.left, placeholder.style.top];
    fixture.nativeElement.querySelector('.tree-viewport').dispatchEvent(new Event('scroll'));
    fixture.detectChanges(); expect(observers).toHaveLength(40);
    intersect(); expect(cards()).toHaveLength(9); expect(pending()).toHaveLength(39);
    const card = fixture.nativeElement.querySelector('[data-subject="TEST-9"]') as HTMLElement;
    expect([card.style.left, card.style.top]).toEqual(position);
    expect(component.layout).toBe(layout); expect(layout.connections).toHaveLength(42);
    expect(service.obtenerMaterias).toHaveBeenCalledTimes(1);
  });

  it('preserves order and prevents duplicate cards for repeated intersections', () => {
    fixture.detectChanges();
    intersect(); intersect();
    expect(Array.from(cards(), (el) => (el as HTMLElement).textContent?.trim())).toEqual(subjects.slice(0, 9).map(s => s.sigla));
    expect(pending()).toHaveLength(39);
  });

  it('can finish presenting the full curriculum without another HTTP query', () => {
    fixture.detectChanges();
    for (let i = 0; i < 40; i++) intersect(i);
    expect(cards()).toHaveLength(48); expect(pending()).toHaveLength(0);
    expect(service.obtenerMaterias).toHaveBeenCalledTimes(1);
  });

  it('ignores queued observer callbacks from a previous career', () => {
    fixture.detectChanges();
    const obsolete = observers[0];
    component.seleccionarCarrera('Sistemas'); fixture.detectChanges();
    obsolete.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    fixture.detectChanges();
    expect(cards()).toHaveLength(8); expect(pending()).toHaveLength(40);
  });

  it('cancels a pending curriculum request on destruction', () => {
    const response = new Subject<MateriaTree[]>();
    service.obtenerMaterias.mockReturnValueOnce(response);
    component.seleccionarCarrera('Sistemas'); expect(response.observed).toBe(true);
    fixture.destroy(); expect(response.observed).toBe(false);
  });

  it('shows eight structural skeletons while the curriculum HTTP response is pending', () => {
    const response = new Subject<MateriaTree[]>();
    service.obtenerMaterias.mockReturnValueOnce(response);
    component.seleccionarCarrera('Sistemas'); fixture.detectChanges();
    const skeleton = fixture.nativeElement.querySelector('[data-skeleton="tree"]');
    expect(skeleton.querySelectorAll('.skeleton-item')).toHaveLength(8);
    expect(fixture.nativeElement.querySelector('.tree-feedback')).toBeNull();
    expect(skeleton.closest('[role="status"]').getAttribute('aria-busy')).toBe('true');
    response.next(subjects); response.complete(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-skeleton="tree"]')).toBeNull();
    expect(cards()).toHaveLength(8); expect(pending()).toHaveLength(40);
  });

  it('keeps the native selector aligned when asynchronous options start with a different career', () => {
    service.obtenerCarreras.mockReturnValueOnce(of(['Ciencias Exactas', 'Informatica', 'Sistemas']));
    service.obtenerMaterias.mockImplementation(carrera => of(subjects.map(subject => ({ ...subject, carrera }))));
    component.carreras.set([]); component.reintentarCarga(); fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('.tree-career-control select') as HTMLSelectElement;
    expect(select.value).toBe('Informatica');
    expect(select.selectedOptions[0].textContent?.trim()).toBe('Informatica');
    expect(component.materias().every(subject => subject.carrera === select.value)).toBe(true);
    select.value = 'Ciencias Exactas'; select.dispatchEvent(new Event('change')); fixture.detectChanges();
    expect(component.carreraSeleccionada()).toBe('Ciencias Exactas');
    expect(component.materias().every(subject => subject.carrera === select.value)).toBe(true);
    expect(cards()).toHaveLength(8);
  });

  it('clears the former career immediately and cancels obsolete responses', () => {
    const old = new Subject<MateriaTree[]>(); const next = new Subject<MateriaTree[]>();
    service.obtenerMaterias.mockReturnValueOnce(old).mockReturnValueOnce(next);
    component.seleccionarCarrera('Sistemas'); fixture.detectChanges();
    expect(cards()).toHaveLength(0); expect(old.observed).toBe(true);
    component.seleccionarCarrera('Informatica'); expect(old.observed).toBe(false);
    old.next(subjects); next.next(subjects.slice(0, 12)); fixture.detectChanges();
    expect(cards()).toHaveLength(8); expect(pending()).toHaveLength(4);
  });

  it('retries a failed query and handles an empty career', () => {
    service.obtenerMaterias.mockReturnValueOnce(throwError(() => new Error('server')));
    component.seleccionarCarrera('Sistemas'); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
    component.reintentarCarga(); fixture.detectChanges(); expect(cards()).toHaveLength(8);
    service.obtenerMaterias.mockReturnValueOnce(of([]));
    component.seleccionarCarrera('Informatica'); fixture.detectChanges();
    expect(component.loadState()).toBe('empty'); expect(pending()).toHaveLength(0);
  });

  it('keeps approved states and prerequisite relationships for pending subjects', () => {
    component.estadosMateria.set({ 'TEST-1': 'APROBADA' });
    component.presentSubject('TEST-7'); component.selectMateria('TEST-7'); fixture.detectChanges();
    expect(component.estadoMateria('TEST-1')).toBe('APROBADA');
    expect(component.prerrequisitosDe('TEST-7')[0].sigla).toBe('TEST-1');
    expect(fixture.nativeElement.querySelectorAll('.tree-connection').length).toBeGreaterThan(0);
    component.actualizarEstadoMateria('TEST-13', 'APROBADA');
    expect(component.prerrequisitosFaltantes()?.[0].sigla).toBe('TEST-7');
  });

  it('disconnects all observers and pending HTTP subscriptions when destroyed', () => {
    fixture.detectChanges();
    fixture.destroy(); expect(observers.every(o => o.disconnect.mock.calls.length > 0)).toBe(true);
  });

  it('does not reload data on responsive transitions and observes mobile map placeholders', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    window.dispatchEvent(new Event('resize')); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.tree-mobile-list')).toBeTruthy();
    component.setMobileView('mapa'); fixture.detectChanges();
    expect(cards()).toHaveLength(8); expect(pending()).toHaveLength(40);
    expect(service.obtenerMaterias).toHaveBeenCalledTimes(1);
  });

  it('observes mobile placeholders even before the first semester interaction', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    window.dispatchEvent(new Event('resize')); fixture.detectChanges();
    const details = fixture.nativeElement.querySelector('details') as HTMLDetailsElement;
    expect(fixture.nativeElement.querySelectorAll('details[open]')).toHaveLength(component.gruposSemestres().length);
    const beforeToggle = observers.length;
    details.dispatchEvent(new Event('toggle')); fixture.detectChanges();
    expect(observers).toHaveLength(beforeToggle);
    expect(observers.filter(observer => observer.disconnect.mock.calls.length === 0)).toHaveLength(40);
  });

  it('localizes pending accessible labels in Spanish and English', () => {
    TestBed.inject(LanguageService).setLanguage('en'); fixture.detectChanges();
    expect(pending()[0].getAttribute('aria-label')).toContain('Show pending subject');
    TestBed.inject(LanguageService).setLanguage('es'); fixture.detectChanges();
    expect(pending()[0].getAttribute('aria-label')).toContain('Mostrar materia pendiente');
  });

  it('automatically presents pending content when IntersectionObserver is unavailable', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    component.seleccionarCarrera('Sistemas'); fixture.detectChanges();
    await fixture.whenStable();
    expect(cards()).toHaveLength(48); expect(pending()).toHaveLength(0);
  });
});

