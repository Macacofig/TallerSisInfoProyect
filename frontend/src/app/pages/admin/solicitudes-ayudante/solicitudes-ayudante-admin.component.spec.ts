import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';

import { SolicitudAyudanteResponse } from '../../../models/ayudante-materia.model';
import { routes } from '../../../app.routes';
import { AyudantesService } from '../../../services/ayudantes.service';
import { LanguageService } from '../../../services/language.service';
import { SolicitudesAyudanteAdminComponent } from './solicitudes-ayudante-admin.component';

describe('SolicitudesAyudanteAdminComponent', () => {
  let fixture: ComponentFixture<SolicitudesAyudanteAdminComponent>;
  let service: {
    obtenerSolicitudesAyudantePendientes: ReturnType<typeof vi.fn>;
    aprobarSolicitudAyudante: ReturnType<typeof vi.fn>;
    rechazarSolicitudAyudante: ReturnType<typeof vi.fn>;
  };

  const solicitud: SolicitudAyudanteResponse = {
    id: 17, idEstudiante: 4, nombreEstudiante: 'Estudiante Uno', idMateria: 9,
    codigoMateria: 'INF101', nombreMateria: 'Programación', motivo: 'Me interesa apoyar',
    calificacion: 8.5, horarios: 'Lunes 10:00-12:00', estado: 'PENDIENTE',
  };

  beforeEach(async () => {
    service = {
      obtenerSolicitudesAyudantePendientes: vi.fn(() => of([solicitud])),
      aprobarSolicitudAyudante: vi.fn(() => of({ ...solicitud, estado: 'APROBADA' })),
      rechazarSolicitudAyudante: vi.fn(() => of({ ...solicitud, estado: 'RECHAZADA' })),
    };
    await TestBed.configureTestingModule({
      imports: [SolicitudesAyudanteAdminComponent],
      providers: [{ provide: AyudantesService, useValue: service }],
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);
  });

  afterEach(() => {
    fixture.destroy();
  });

  function stubDialog(currentFixture: ComponentFixture<SolicitudesAyudanteAdminComponent>): void {
    const dialog = currentFixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
  }

  it('carga y muestra únicamente los campos del DTO existente', () => {
    const texto = fixture.nativeElement.textContent as string;
    expect(service.obtenerSolicitudesAyudantePendientes).toHaveBeenCalledOnce();
    expect(texto).toContain('Estudiante Uno');
    expect(texto).toContain('INF101');
    expect(texto).toContain('Me interesa apoyar');
    expect(texto).toContain('8.5');
    expect(texto).toContain('Lunes 10:00-12:00');
    expect(texto).toContain('Pendiente');

  });

  it('omite la descripción cuando está vacía', () => {
    fixture.destroy();
    service.obtenerSolicitudesAyudantePendientes.mockReturnValue(of([{ ...solicitud, motivo: '  ' }]));
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.solicitud-card__motivation')).toBeNull();
  });

  it('muestra el estado vacío sin registros', () => {
    fixture.destroy();
    service.obtenerSolicitudesAyudantePendientes.mockReturnValue(of([]));
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);
    expect(fixture.nativeElement.textContent).toContain('No hay postulaciones pendientes.');
  });

  it('muestra carga y bloquea acciones mientras consulta', () => {
    fixture.destroy();
    const pendiente = new Subject<SolicitudAyudanteResponse[]>();
    service.obtenerSolicitudesAyudantePendientes.mockReturnValue(pendiente);
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain('Cargando');
    expect(fixture.nativeElement.querySelector('[data-skeleton="cards"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.solicitudes-admin__notice')).toBeNull();
    pendiente.next([solicitud]);
    pendiente.complete();
  });

  it('actualiza la vista cuando llega una respuesta HTTP asincrona', async () => {
    fixture.destroy();

    const respuesta = new Subject<SolicitudAyudanteResponse[]>();
    service.obtenerSolicitudesAyudantePendientes.mockReturnValue(respuesta);

    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);

    expect(fixture.nativeElement.textContent).toContain('Cargando');

    respuesta.next([solicitud]);
    respuesta.complete();

    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Estudiante Uno');
    expect(fixture.nativeElement.textContent).not.toContain('Cargando postulaciones');
    expect(fixture.nativeElement.querySelector('.solicitud-card__approve')).not.toBeNull();
  });
  it('abre el modal antes de aprobar y recarga la lista tras confirmar', () => {
    fixture.nativeElement.querySelector('.solicitud-card__approve').click();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.querySelector(`#${dialog.getAttribute('aria-labelledby')}`)?.textContent)
      .toContain('Confirmar decisión');
    expect(dialog.textContent).toContain('Estudiante Uno');
    expect(service.aprobarSolicitudAyudante).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();
    expect(service.aprobarSolicitudAyudante).toHaveBeenCalledWith(17);
    expect(service.obtenerSolicitudesAyudantePendientes).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Postulación aprobada.');
  });

  it('abre el modal antes de rechazar y recarga la lista tras confirmar', () => {
    fixture.nativeElement.querySelector('.solicitud-card__reject').click();
    fixture.detectChanges();
    expect(service.rechazarSolicitudAyudante).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();
    expect(service.rechazarSolicitudAyudante).toHaveBeenCalledWith(17);
    expect(service.obtenerSolicitudesAyudantePendientes).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Postulación rechazada.');
  });

  it('elimina una postulación aprobada de pendientes y la mantiene fuera tras recargar', () => {
    let estadoServidor = 'PENDIENTE';
    service.obtenerSolicitudesAyudantePendientes.mockImplementation(() =>
      of(estadoServidor === 'PENDIENTE' ? [{ ...solicitud, estado: estadoServidor }] : [])
    );
    service.aprobarSolicitudAyudante.mockImplementation(() => {
      estadoServidor = 'APROBADA';
      return of({ ...solicitud, estado: estadoServidor });
    });

    fixture.nativeElement.querySelector('.solicitud-card__approve').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(estadoServidor).toBe('APROBADA');
    expect(fixture.nativeElement.querySelector('.solicitud-card')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No hay postulaciones pendientes.');
    expect(fixture.nativeElement.textContent).toContain('Postulación aprobada.');

    fixture.destroy();
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);

    expect(fixture.nativeElement.querySelector('.solicitud-card')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No hay postulaciones pendientes.');
  });

  it('actualiza el estado de una postulación rechazada y la mantiene fuera de pendientes', () => {
    let estadoServidor = 'PENDIENTE';
    service.obtenerSolicitudesAyudantePendientes.mockImplementation(() =>
      of(estadoServidor === 'PENDIENTE' ? [{ ...solicitud, estado: estadoServidor }] : [])
    );
    service.rechazarSolicitudAyudante.mockImplementation(() => {
      estadoServidor = 'RECHAZADA';
      return of({ ...solicitud, estado: estadoServidor });
    });

    fixture.nativeElement.querySelector('.solicitud-card__reject').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(estadoServidor).toBe('RECHAZADA');
    expect(fixture.nativeElement.querySelector('.solicitud-card')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No hay postulaciones pendientes.');
    expect(fixture.nativeElement.textContent).toContain('Postulación rechazada.');

    fixture.destroy();
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);

    expect(fixture.nativeElement.querySelector('.solicitud-card')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No hay postulaciones pendientes.');
  });

  it('muestra error del servidor y conserva la solicitud si falla la decisión', () => {
    service.rechazarSolicitudAyudante.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    fixture.nativeElement.querySelector('.solicitud-card__reject').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(service.rechazarSolicitudAyudante).toHaveBeenCalledOnce();
    expect(service.obtenerSolicitudesAyudantePendientes).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('.solicitud-card')).not.toBeNull();
    expect(fixture.componentInstance.mensajeAccion).toBe('No se pudo actualizar la postulación.');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudo actualizar la postulación.');
    expect(fixture.nativeElement.textContent).not.toContain('Postulación rechazada.');
  });

  it('no ejecuta una decisión cuando se cancela el modal', () => {
    fixture.nativeElement.querySelector('.solicitud-card__approve').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__cancel').click();
    fixture.detectChanges();
    expect(service.aprobarSolicitudAyudante).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('dialog').open).toBe(false);
  });

  it('cancela sin ejecutar la acción cuando se cierra con Escape', () => {
    fixture.nativeElement.querySelector('.solicitud-card__approve').click();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    const evento = new Event('cancel', { cancelable: true });

    dialog.dispatchEvent(evento);
    fixture.detectChanges();

    expect(evento.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(false);
    expect(service.aprobarSolicitudAyudante).not.toHaveBeenCalled();
  });

  it('impide decisiones duplicadas mientras la operación está activa', () => {
    const pendiente = new Subject<SolicitudAyudanteResponse>();
    service.aprobarSolicitudAyudante.mockReturnValue(pendiente);
    const boton = fixture.nativeElement.querySelector('.solicitud-card__approve') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();
    expect(boton.disabled).toBe(true);
    fixture.componentInstance.decidir(solicitud, 'rechazar');
    expect(service.rechazarSolicitudAyudante).not.toHaveBeenCalled();
    pendiente.next({ ...solicitud, estado: 'APROBADA' });
    pendiente.complete();
  });

  it('conserva el resultado de decisión y muestra solo el error si falla la recarga', () => {
    fixture.destroy();
    const recarga = new Subject<SolicitudAyudanteResponse[]>();
    service.obtenerSolicitudesAyudantePendientes.mockReturnValueOnce(of([solicitud])).mockReturnValueOnce(recarga);
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();
    stubDialog(fixture);
    fixture.nativeElement.querySelector('.solicitud-card__approve').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();
    recarga.error(new HttpErrorResponse({ status: 500 }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Postulación aprobada.');
    expect(fixture.componentInstance.errorCarga).toContain('No se pudieron cargar las postulaciones.');
    expect(fixture.componentInstance.cargando).toBe(false);
    expect(fixture.componentInstance.idEnProceso).toBe(null);
    expect(service.aprobarSolicitudAyudante).toHaveBeenCalledOnce();
    expect(service.obtenerSolicitudesAyudantePendientes).toHaveBeenCalledTimes(3);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudieron cargar las postulaciones.');
    expect(fixture.nativeElement.querySelector('[role="alert"] button')).toBeNull();
    expect(service.aprobarSolicitudAyudante).toHaveBeenCalledOnce();
  });

  it('actualiza los textos visibles al cambiar idioma con la vista montada', () => {
    const languageService = TestBed.inject(LanguageService);
    languageService.setLanguage('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Grade obtained');
    expect(fixture.nativeElement.textContent).toContain('Motivation');
    expect(fixture.nativeElement.querySelector('.solicitud-card__approve')?.textContent).toContain('Approve');
    languageService.setLanguage('es');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nota obtenida');
    expect(fixture.nativeElement.textContent).toContain('Motivación');
    expect(fixture.nativeElement.querySelector('.solicitud-card__approve')?.textContent).toContain('Aprobar');
  });

  it('presenta los estados y bloquea las acciones en solicitudes ya resueltas', () => {
    fixture.destroy();
    service.obtenerSolicitudesAyudantePendientes.mockReturnValue(of([
      { ...solicitud, id: 18, estado: 'APROBADA' },
      { ...solicitud, id: 19, estado: 'RECHAZADA' },
    ]));
    fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
    fixture.detectChanges();

    const tarjetas = fixture.nativeElement.querySelectorAll('.solicitud-card') as NodeListOf<HTMLElement>;
    const aprobada = tarjetas[0].querySelector('.solicitud-card__status') as HTMLElement;
    const rechazada = tarjetas[1].querySelector('.solicitud-card__status') as HTMLElement;

    expect(aprobada.dataset['estado']).toBe('APROBADA');
    expect(aprobada.textContent).toContain('Aprobada');
    expect(rechazada.dataset['estado']).toBe('RECHAZADA');
    expect(rechazada.textContent).toContain('Rechazada');
    const botonesAprobada = tarjetas[0].querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const botonesRechazada = tarjetas[1].querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    expect(Array.from(botonesAprobada).every(boton => boton.disabled)).toBe(true);
    expect(Array.from(botonesRechazada).every(boton => boton.disabled)).toBe(true);
  });

  it('identifica el nombre del estudiante en las etiquetas accesibles de las acciones', () => {
    const aprobar = fixture.nativeElement.querySelector('.solicitud-card__approve') as HTMLButtonElement;
    const rechazar = fixture.nativeElement.querySelector('.solicitud-card__reject') as HTMLButtonElement;

    expect(aprobar.getAttribute('aria-label')).toBe('Aprobar: Estudiante Uno');
    expect(rechazar.getAttribute('aria-label')).toBe('Rechazar: Estudiante Uno');
  });

  it.each(['carga inicial', 'aprobación', 'rechazo', 'recarga posterior a decisión'])(
    'cancela la solicitud pendiente de %s al destruir el componente', tipo => {
      fixture.destroy();
      let cancelada = false;
      const pendiente = new Observable<unknown>(() => () => cancelada = true);
      if (tipo === 'carga inicial') {
        service.obtenerSolicitudesAyudantePendientes.mockReturnValue(pendiente);
      } else {
        service.obtenerSolicitudesAyudantePendientes.mockReturnValue(of([solicitud]));
        if (tipo === 'recarga posterior a decisión') {
          service.obtenerSolicitudesAyudantePendientes.mockReturnValueOnce(of([solicitud])).mockReturnValueOnce(pendiente);
          service.aprobarSolicitudAyudante.mockReturnValue(of(solicitud));
        } else if (tipo === 'aprobación') {
          service.aprobarSolicitudAyudante.mockReturnValue(pendiente);
        } else {
          service.rechazarSolicitudAyudante.mockReturnValue(pendiente);
        }
      }
      fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
      fixture.detectChanges();
      stubDialog(fixture);
      if (tipo === 'aprobación' || tipo === 'recarga posterior a decisión') {
        fixture.nativeElement.querySelector('.solicitud-card__approve').click();
      } else if (tipo === 'rechazo') {
        fixture.nativeElement.querySelector('.solicitud-card__reject').click();
      }
      if (tipo === 'aprobación' || tipo === 'rechazo' || tipo === 'recarga posterior a decisión') {
        fixture.detectChanges();
        fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
      }
      fixture.destroy();
      expect(cancelada).toBe(true);
    }
  );

  it.each([[401, 'Tu sesión no está autorizada'], [403, 'No tienes permiso'], [500, 'No se pudieron cargar']])(
    'distingue error de carga HTTP %i', (status, mensaje) => {
      fixture.destroy();
      service.obtenerSolicitudesAyudantePendientes.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status }))
      );
      fixture = TestBed.createComponent(SolicitudesAyudanteAdminComponent);
      fixture.detectChanges();
      stubDialog(fixture);
      expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(mensaje);
    }
  );

  it('presenta error de autorización para acción denegada', () => {
    service.aprobarSolicitudAyudante.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    fixture.nativeElement.querySelector('.solicitud-card__approve').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No tienes permiso para gestionar postulaciones.');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No tienes permiso para gestionar postulaciones.');
    expect(fixture.componentInstance.idEnProceso).toBe(null);
    expect((fixture.nativeElement.querySelector('.solicitud-card__approve') as HTMLButtonElement).disabled)
      .toBe(false);
  });

  it('usa botones nativos accesibles por teclado', () => {
    const boton = fixture.nativeElement.querySelector('.solicitud-card__approve') as HTMLButtonElement;
    expect(boton.tagName).toBe('BUTTON');
    expect(boton.type).toBe('button');
    expect(boton.disabled).toBe(false);
  });

  it('mantiene la página fuera de rutas públicas hasta disponer de autorización administrativa backend', () => {
    expect(routes.some(route => route.path === 'admin/solicitudes-ayudante')).toBe(false);
  });
});
