import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { SolicitudReporteResponse } from '../../../models/solicitud-reporte.model';
import { LanguageService } from '../../../services/language.service';
import { SolicitudReporteService } from '../../../services/solicitud-reporte.service';
import { REPORTES_ADMIN_MESSAGES } from '../../../strings/admin/reportes/reportes-admin.messages';
import { REPORTES_ADMIN_MESSAGES_EN } from '../../../strings/admin/reportes/reportes-admin-ingles.messages';
import { ReportesAdminComponent } from './reportes-admin.component';

const showModalOriginal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
const closeOriginal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

describe('ReportesAdminComponent', () => {
  let fixture: ComponentFixture<ReportesAdminComponent>;
  let service: {
    obtenerPendientes: ReturnType<typeof vi.fn>;
    obtenerTodas: ReturnType<typeof vi.fn>;
    aceptar: ReturnType<typeof vi.fn>;
    rechazar: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
  };

  const reporte: SolicitudReporteResponse = {
    id: 15,
    titulo: 'Parcial resuelto',
    idMaterial: 34,
    idEstudiante: 6,
    nombreEstudiante: 'Hugo Paz',
    estado: 'PENDIENTE'
  };

  const dialogo = () => fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;

  const confirmar = () => {
    (dialogo().querySelector('.confirm-dialog__confirmar') as HTMLButtonElement).click();
    fixture.detectChanges();
  };

  const cancelar = () => {
    (dialogo().querySelector('.confirm-dialog__cancelar') as HTMLButtonElement).click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.setAttribute('open', ''); }
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) { this.removeAttribute('open'); }
    });
    service = {
      obtenerPendientes: vi.fn().mockReturnValue(of([reporte])),
      obtenerTodas: vi.fn().mockReturnValue(of([reporte])),
      aceptar: vi.fn().mockReturnValue(of({ ...reporte, estado: 'ACEPTADA', idMaterial: null })),
      rechazar: vi.fn().mockReturnValue(of({ ...reporte, estado: 'RECHAZADA' })),
      crear: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [ReportesAdminComponent],
      providers: [{ provide: SolicitudReporteService, useValue: service }]
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(ReportesAdminComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (showModalOriginal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModalOriginal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    if (closeOriginal) Object.defineProperty(HTMLDialogElement.prototype, 'close', closeOriginal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  it('carga los reportes pendientes reales con título, badge y acciones', () => {
    expect(service.obtenerPendientes).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('.reportes-admin__title')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.TITLE);
    expect(fixture.nativeElement.querySelector('.reportes-admin__count')?.textContent)
      .toContain('1 reporte pendiente');
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Parcial resuelto');
    expect(fixture.nativeElement.textContent).toContain('Hugo Paz');
    expect(fixture.nativeElement.textContent)
      .toContain(`${REPORTES_ADMIN_MESSAGES.MATERIAL_ID_LABEL} #${reporte.idMaterial}`);
    expect(fixture.nativeElement.querySelector('.reporte-card__badge')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.BADGE);

    const botones = fixture.nativeElement.querySelectorAll(
      '.reporte-card__actions button'
    ) as NodeListOf<HTMLButtonElement>;
    expect(Array.from(botones, boton => boton.textContent?.trim()))
      .toEqual([REPORTES_ADMIN_MESSAGES.ACTIONS.KEEP, REPORTES_ADMIN_MESSAGES.ACTIONS.DELETE]);
  });

  it('reserva el espacio de carga y reemplaza el skeleton por los reportes', () => {
    const respuesta = new Subject<SolicitudReporteResponse[]>();
    service.obtenerPendientes.mockReturnValueOnce(respuesta);
    fixture.componentInstance.cargarReportes();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.reportes-admin__empty')).toBeNull();

    respuesta.next([reporte]);
    respuesta.complete();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(1);
  });

  it('muestra el estado vacío cuando no hay reportes', () => {
    service.obtenerPendientes.mockReturnValueOnce(of([]));
    fixture.componentInstance.cargarReportes();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.reportes-admin__empty')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.EMPTY);
    expect(fixture.nativeElement.querySelector('.reportes-admin__empty-hint')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.EMPTY_HINT);
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(0);
  });

  it('muestra el error de carga sin ocultarlo', () => {
    service.obtenerPendientes.mockReturnValueOnce(throwError(() => new Error('offline')));
    fixture.componentInstance.cargarReportes();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.LOAD_ERROR);
  });

  it('muestra el error de permisos al cargar', () => {
    service.obtenerPendientes.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );
    fixture.componentInstance.cargarReportes();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.LOAD_ACCESS_ERROR);
  });

  it('mantiene la carga activa y solo aplica la respuesta de la recarga más reciente', () => {
    const primera = new Subject<SolicitudReporteResponse[]>();
    const segunda = new Subject<SolicitudReporteResponse[]>();
    service.obtenerPendientes
      .mockReturnValueOnce(primera)
      .mockReturnValueOnce(segunda);

    fixture.componentInstance.cargarReportes();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(true);

    fixture.componentInstance.cargarReportes();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(true);

    primera.next([{ ...reporte, id: 99, titulo: 'Respuesta antigua' }]);
    primera.complete();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).not.toBeNull();
    expect(fixture.componentInstance.reportes().map(item => item.id)).toEqual([reporte.id]);

    const actualizado = { ...reporte, id: 16, titulo: 'Reporte actualizado' };
    segunda.next([actualizado]);
    segunda.complete();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(false);
    expect(fixture.componentInstance.reportes()).toEqual([actualizado]);
    expect(fixture.nativeElement.textContent).toContain('Reporte actualizado');
    expect(fixture.nativeElement.textContent).not.toContain('Respuesta antigua');
  });

  it('no elimina el reporte ni muestra éxito antes de verificar la recarga', () => {
    const recarga = new Subject<SolicitudReporteResponse[]>();
    service.obtenerPendientes.mockReturnValueOnce(recarga);

    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    confirmar();
    fixture.detectChanges();

    expect(service.aceptar).toHaveBeenCalledOnce();
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.cargando()).toBe(true);
    expect(fixture.componentInstance.reportes()).toEqual([reporte]);
    expect(fixture.componentInstance.mensajeAccion()).toBe('');
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).not.toBeNull();

    recarga.next([{ ...reporte, estado: 'PENDIENTE' }]);
    recarga.complete();
    fixture.detectChanges();

    expect(fixture.componentInstance.errorAccion()).toBe(true);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.PERSISTENCE_ERROR);
    expect(fixture.componentInstance.mensajeAccion())
      .not.toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_SUCCESS);
    expect(fixture.componentInstance.reportes()).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.reportes-admin__feedback')?.getAttribute('role'))
      .toBe('alert');
  });

  it('muestra el éxito cuando la recarga confirma que el reporte ya no está pendiente', () => {
    const recarga = new Subject<SolicitudReporteResponse[]>();
    service.obtenerPendientes.mockReturnValueOnce(recarga);

    fixture.componentInstance.mantener(reporte);
    fixture.detectChanges();
    confirmar();
    fixture.detectChanges();
    expect(fixture.componentInstance.mensajeAccion()).toBe('');

    recarga.next([]);
    recarga.complete();
    fixture.detectChanges();

    expect(fixture.componentInstance.errorAccion()).toBe(false);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.KEEP_SUCCESS);
    expect(fixture.componentInstance.reportes()).toEqual([]);
  });

  it('conserva el éxito de la acción si falla la recarga de verificación', () => {
    service.obtenerPendientes.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    confirmar();
    fixture.detectChanges();

    expect(fixture.componentInstance.errorCarga()).toBe(REPORTES_ADMIN_MESSAGES.LOAD_ERROR);
    expect(fixture.componentInstance.errorAccion()).toBe(false);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_SUCCESS);
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(2);
  });

  it('mantiene el material tras confirmar en el diálogo, mantiene el modal durante el procesamiento y recarga la lista', () => {
    const respuesta = new Subject<SolicitudReporteResponse>();
    service.rechazar.mockReturnValueOnce(respuesta);
    service.obtenerPendientes.mockReturnValueOnce(of([]));
    fixture.componentInstance.mantener(reporte);
    fixture.detectChanges();

    expect(service.rechazar).not.toHaveBeenCalled();
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain(REPORTES_ADMIN_MESSAGES.CONFIRMATIONS.KEEP_TITLE);
    expect(dialogo().textContent).toContain(
      REPORTES_ADMIN_MESSAGES.CONFIRMATIONS.KEEP.replace('{name}', reporte.titulo)
    );
    expect(dialogo().querySelector('.confirm-dialog__confirmar')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.ACTIONS.KEEP);
    expect(dialogo().querySelector('.confirm-dialog__confirmar--peligro')).toBeNull();

    confirmar();

    expect(service.rechazar).toHaveBeenCalledWith(reporte.id);
    expect(service.rechazar).toHaveBeenCalledOnce();
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain(REPORTES_ADMIN_MESSAGES.PROCESSING);
    expect(
      (dialogo().querySelector('.confirm-dialog__confirmar') as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (dialogo().querySelector('.confirm-dialog__cancelar') as HTMLButtonElement).disabled
    ).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(1);
    expect(fixture.componentInstance.mensajeAccion()).toBe('');

    fixture.componentInstance.confirmarDecision();
    expect(service.rechazar).toHaveBeenCalledOnce();

    respuesta.next({ ...reporte, estado: 'RECHAZADA' });
    respuesta.complete();
    fixture.detectChanges();

    expect(dialogo().open).toBe(false);
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.KEEP_SUCCESS);
    expect(fixture.nativeElement.querySelector('.reportes-admin__feedback')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.FEEDBACK.KEEP_SUCCESS);
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(0);
  });

  it('no ejecuta la acción si se cancela la confirmación', () => {
    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    expect(dialogo().open).toBe(true);

    cancelar();

    expect(dialogo().open).toBe(false);
    expect(service.aceptar).not.toHaveBeenCalled();
    expect(service.obtenerPendientes).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.mensajeAccion()).toBe('');
  });

  it('cancela con Escape sin ejecutar la acción', () => {
    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    const evento = new Event('cancel', { cancelable: true });

    dialogo().dispatchEvent(evento);
    fixture.detectChanges();

    expect(evento.defaultPrevented).toBe(true);
    expect(dialogo().open).toBe(false);
    expect(service.aceptar).not.toHaveBeenCalled();
  });

  it('elimina el material tras confirmar y recarga la lista con estilo de peligro', () => {
    service.obtenerPendientes.mockReturnValueOnce(of([]));
    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();

    expect(service.aceptar).not.toHaveBeenCalled();
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain(REPORTES_ADMIN_MESSAGES.CONFIRMATIONS.DELETE_TITLE);
    expect(dialogo().textContent).toContain(
      REPORTES_ADMIN_MESSAGES.CONFIRMATIONS.DELETE.replace('{name}', reporte.titulo)
    );
    expect(dialogo().querySelector('.confirm-dialog__confirmar--peligro')).not.toBeNull();

    confirmar();

    expect(dialogo().open).toBe(false);
    expect(service.aceptar).toHaveBeenCalledWith(reporte.id);
    expect(service.aceptar).toHaveBeenCalledOnce();
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_SUCCESS);
    expect(fixture.nativeElement.querySelector('.reportes-admin__feedback')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_SUCCESS);
    expect(fixture.nativeElement.querySelector('.reportes-admin__feedback')?.getAttribute('role'))
      .toBe('status');
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(0);
  });

  it('informa los errores de la acción de revisión sin mostrar éxito ni eliminar el reporte', () => {
    service.aceptar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    confirmar();
    expect(dialogo().open).toBe(false);
    expect(fixture.componentInstance.errorAccion()).toBe(true);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_ERROR);
    expect(fixture.componentInstance.mensajeAccion())
      .not.toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_SUCCESS);
    expect(fixture.componentInstance.reportes()).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('.reporte-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.reportes-admin__feedback')?.getAttribute('role'))
      .toBe('alert');
    expect(service.obtenerPendientes).toHaveBeenCalledOnce();

    service.rechazar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 404 })));
    fixture.componentInstance.mantener(reporte);
    fixture.detectChanges();
    confirmar();
    expect(dialogo().open).toBe(false);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.ACTION_NOT_FOUND_ERROR);
    expect(fixture.componentInstance.mensajeAccion())
      .not.toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.KEEP_SUCCESS);
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(2);

    service.aceptar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 400 })));
    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    confirmar();
    expect(dialogo().open).toBe(false);
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.ACTION_ALREADY_PROCESSED_ERROR);
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(3);
  });

  it('ignora clics repetidos mientras la revisión sigue en curso y cierra al completar', () => {
    const respuesta = new Subject<SolicitudReporteResponse>();
    service.aceptar.mockReturnValueOnce(respuesta);
    service.obtenerPendientes.mockReturnValueOnce(of([]));
    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    confirmar();

    expect(fixture.componentInstance.idSolicitudEnCurso()).toBe(reporte.id);
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain(REPORTES_ADMIN_MESSAGES.PROCESSING);
    expect(fixture.nativeElement.querySelector('.reporte-card__processing')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES.PROCESSING);
    const botones = fixture.nativeElement.querySelectorAll(
      '.reporte-card__actions button'
    ) as NodeListOf<HTMLButtonElement>;
    expect(Array.from(botones, boton => boton.disabled)).toEqual([true, true]);

    fixture.componentInstance.eliminar(reporte);
    fixture.componentInstance.mantener(reporte);
    fixture.componentInstance.confirmarDecision();
    fixture.detectChanges();
    expect(dialogo().open).toBe(true);
    expect(service.aceptar).toHaveBeenCalledOnce();
    expect(service.rechazar).not.toHaveBeenCalled();

    respuesta.next({ ...reporte, estado: 'ACEPTADA', idMaterial: null });
    respuesta.complete();
    fixture.detectChanges();
    expect(dialogo().open).toBe(false);
    expect(fixture.componentInstance.idSolicitudEnCurso()).toBeNull();
    expect(fixture.componentInstance.mensajeAccion())
      .toBe(REPORTES_ADMIN_MESSAGES.FEEDBACK.DELETE_SUCCESS);
  });

  it('presenta la interfaz en inglés', () => {
    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.reportes-admin__title')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES_EN.TITLE);
    expect(fixture.nativeElement.querySelector('.reporte-card__badge')?.textContent)
      .toContain(REPORTES_ADMIN_MESSAGES_EN.BADGE);
    expect(fixture.nativeElement.textContent).toContain(REPORTES_ADMIN_MESSAGES_EN.ACTIONS.KEEP);
    expect(fixture.nativeElement.textContent).toContain(REPORTES_ADMIN_MESSAGES_EN.ACTIONS.DELETE);

    fixture.componentInstance.eliminar(reporte);
    fixture.detectChanges();
    expect(dialogo().textContent).toContain(REPORTES_ADMIN_MESSAGES_EN.CONFIRMATIONS.DELETE_TITLE);
    expect(dialogo().textContent).toContain(
      REPORTES_ADMIN_MESSAGES_EN.CONFIRMATIONS.DELETE.replace('{name}', reporte.titulo)
    );
    expect(dialogo().textContent).toContain(REPORTES_ADMIN_MESSAGES_EN.CONFIRMATIONS.CANCEL);
  });
});
