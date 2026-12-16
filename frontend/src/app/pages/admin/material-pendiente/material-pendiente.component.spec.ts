import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { SolicitudMaterialResponse } from '../../../models/solicitud-material.model';
import { ApiService } from '../../../services/api';
import { LanguageService } from '../../../services/language.service';
import { SolicitudMaterialAdminService } from '../../../services/solicitud-material-admin.service';
import { MaterialPendienteComponent } from './material-pendiente.component';

describe('MaterialPendienteComponent', () => {
  let fixture: ComponentFixture<MaterialPendienteComponent>;
  let service: {
    obtenerPendientes: ReturnType<typeof vi.fn>;
    aprobar: ReturnType<typeof vi.fn>;
    rechazar: ReturnType<typeof vi.fn>;
    eliminar: ReturnType<typeof vi.fn>;
  };
  let api: { descargarMaterial: ReturnType<typeof vi.fn> };

  const solicitud: SolicitudMaterialResponse = {
    id: 21,
    titulo: 'Tarea 3 — modelado de procesos',
    materia: 'Ingeniería de Software',
    docente: 'Ana Pérez',
    usuario: 'Hugo Paz',
    tipo: 'PDF',
    idEstudiante: 6,
    nombreEstudiante: 'Hugo Paz',
    idMaterial: 34,
    linkMaterial: 'https://storage.example/file.pdf',
    estado: 'PENDIENTE'
  };

  beforeEach(async () => {
    service = {
      obtenerPendientes: vi.fn().mockReturnValue(of([solicitud])),
      aprobar: vi.fn().mockReturnValue(of(solicitud)),
      rechazar: vi.fn().mockReturnValue(of(solicitud)),
      eliminar: vi.fn().mockReturnValue(of(undefined))
    };
    api = {
      descargarMaterial: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [MaterialPendienteComponent],
      providers: [
        { provide: SolicitudMaterialAdminService, useValue: service },
        { provide: ApiService, useValue: api }
      ]
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(MaterialPendienteComponent);
    fixture.detectChanges();
    stubDialogs(fixture);
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  function stubDialogs(currentFixture: ComponentFixture<MaterialPendienteComponent>): void {
    const dialogs = currentFixture.nativeElement.querySelectorAll('dialog') as NodeListOf<HTMLDialogElement>;
    dialogs.forEach(dialog => {
      dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
      dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    });
  }

  it('carga la lista real y muestra el conteo y el nombre del solicitante', () => {
    expect(service.obtenerPendientes).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('.material-pendiente__count')?.textContent)
      .toContain('1 documento esperando revisión');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Tarea 3 — modelado de procesos');
    expect(fixture.nativeElement.textContent).toContain('Hugo Paz');
  });

  it('reserves table rows during HTTP loading and replaces them with documents', () => {
    const response = new Subject<SolicitudMaterialResponse[]>();
    service.obtenerPendientes.mockReturnValueOnce(response);
    fixture.componentInstance.cargarDocumentos(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-skeleton="table"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.material-pendiente__state')).toBeNull();
    response.next([solicitud]); response.complete(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
  });

  it('muestra el estado vacío cuando el servicio no devuelve documentos', () => {
    service.obtenerPendientes.mockReturnValueOnce(of([]));
    fixture.componentInstance.cargarDocumentos();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.material-pendiente__empty')?.textContent)
      .toContain('No hay documentos pendientes');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
  });

  it('muestra el error de carga sin ocultarlo', () => {
    service.obtenerPendientes.mockReturnValueOnce(throwError(() => new Error('offline')));
    fixture.componentInstance.cargarDocumentos();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudieron cargar');
  });

  it('pide confirmación modal antes de aprobar y recarga la lista tras confirmar', () => {
    fixture.componentInstance.aprobar(solicitud);
    fixture.detectChanges();

    expect(service.aprobar).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.confirmation-dialog')?.textContent)
      .toContain(solicitud.titulo);
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(service.aprobar).toHaveBeenCalledWith(solicitud.id);
    expect(service.obtenerPendientes).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.mensajeAccion()).toBe('Documento aprobado.');
  });

  it('pide confirmación modal antes de rechazar', () => {
    fixture.componentInstance.rechazar(solicitud);
    fixture.detectChanges();
    expect(service.rechazar).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(service.rechazar).toHaveBeenCalledWith(solicitud.id);
    expect(fixture.componentInstance.mensajeAccion()).toBe('Documento rechazado.');
  });

  it('pide confirmación modal antes de eliminar definitivamente', () => {
    fixture.componentInstance.eliminar(solicitud);
    fixture.detectChanges();
    expect(service.eliminar).not.toHaveBeenCalled();
    const confirmButton = fixture.nativeElement.querySelector(
      '.confirmation-dialog__confirm'
    ) as HTMLButtonElement;
    expect(confirmButton.textContent).toContain('Eliminar');
    expect(confirmButton.classList).toContain('confirmation-dialog__confirm--danger');
    confirmButton.click();
    fixture.detectChanges();

    expect(service.eliminar).toHaveBeenCalledWith(solicitud.id);
    expect(fixture.componentInstance.mensajeAccion()).toBe('Documento eliminado.');
  });

  it('retira un material aprobado de pendientes y lo mantiene fuera tras recargar', () => {
    let estadoServidor = 'PENDIENTE';
    service.obtenerPendientes.mockImplementation(() =>
      of(estadoServidor === 'PENDIENTE' ? [{ ...solicitud, estado: estadoServidor }] : [])
    );
    service.aprobar.mockImplementation(() => {
      estadoServidor = 'APROBADO';
      return of({ ...solicitud, estado: estadoServidor });
    });

    fixture.componentInstance.aprobar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(estadoServidor).toBe('APROBADO');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('No hay documentos pendientes por revisar.');
    expect(fixture.componentInstance.mensajeAccion()).toBe('Documento aprobado.');

    fixture.destroy();
    fixture = TestBed.createComponent(MaterialPendienteComponent);
    fixture.detectChanges();
    stubDialogs(fixture);

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('No hay documentos pendientes por revisar.');
  });

  it('actualiza un material rechazado y lo mantiene fuera de pendientes', () => {
    let estadoServidor = 'PENDIENTE';
    service.obtenerPendientes.mockImplementation(() =>
      of(estadoServidor === 'PENDIENTE' ? [{ ...solicitud, estado: estadoServidor }] : [])
    );
    service.rechazar.mockImplementation(() => {
      estadoServidor = 'NEGADO';
      return of({ ...solicitud, estado: estadoServidor });
    });

    fixture.componentInstance.rechazar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(estadoServidor).toBe('NEGADO');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('No hay documentos pendientes por revisar.');
    expect(fixture.componentInstance.mensajeAccion()).toBe('Documento rechazado.');

    fixture.destroy();
    fixture = TestBed.createComponent(MaterialPendienteComponent);
    fixture.detectChanges();
    stubDialogs(fixture);

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('No hay documentos pendientes por revisar.');
  });

  it('elimina el material tras confirmar y no lo restaura al recargar', () => {
    let eliminado = false;
    service.obtenerPendientes.mockImplementation(() => of(eliminado ? [] : [solicitud]));
    service.eliminar.mockImplementation(() => {
      eliminado = true;
      return of(undefined);
    });

    fixture.componentInstance.eliminar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(eliminado).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(fixture.componentInstance.mensajeAccion()).toBe('Documento eliminado.');

    fixture.destroy();
    fixture = TestBed.createComponent(MaterialPendienteComponent);
    fixture.detectChanges();
    stubDialogs(fixture);

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('No hay documentos pendientes por revisar.');
  });

  it('bloquea acciones duplicadas mientras espera la respuesta del servidor', () => {
    const respuesta = new Subject<SolicitudMaterialResponse>();
    service.aprobar.mockReturnValue(respuesta);

    fixture.componentInstance.aprobar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(service.aprobar).toHaveBeenCalledOnce();
    expect((fixture.nativeElement.querySelector('.material-pendiente__action-button') as HTMLButtonElement).disabled)
      .toBe(true);
    fixture.componentInstance.rechazar(solicitud);
    fixture.componentInstance.confirmarAccion();
    expect(service.aprobar).toHaveBeenCalledOnce();
    expect(service.rechazar).not.toHaveBeenCalled();

    respuesta.next({ ...solicitud, estado: 'APROBADO' });
    respuesta.complete();
  });

  it('bloquea nuevas acciones mientras actualiza la lista después de una decisión', () => {
    const recarga = new Subject<SolicitudMaterialResponse[]>();
    service.obtenerPendientes.mockReturnValue(recarga);
    service.aprobar.mockReturnValue(of({ ...solicitud, estado: 'APROBADO' }));

    fixture.componentInstance.aprobar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(fixture.componentInstance.cargando()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Cargando documentos pendientes');
    expect(fixture.nativeElement.querySelector('.material-pendiente__actions')).toBeNull();
    fixture.componentInstance.rechazar(solicitud);
    expect(fixture.componentInstance.confirmacionPendiente()).toBe(null);
    expect(service.rechazar).not.toHaveBeenCalled();

    recarga.next([]);
    recarga.complete();
  });

  it('muestra el error del servidor sin anunciar éxito ni retirar el material', () => {
    service.rechazar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    fixture.componentInstance.rechazar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__confirm').click();
    fixture.detectChanges();

    expect(service.rechazar).toHaveBeenCalledOnce();
    expect(service.obtenerPendientes).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudo rechazar el documento.');
    expect(fixture.componentInstance.mensajeAccion()).not.toBe('Documento rechazado.');
  });

  it('no ejecuta la acción cuando se cancela el modal', () => {
    fixture.componentInstance.aprobar(solicitud);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirmation-dialog__cancel').click();
    fixture.detectChanges();

    expect(service.aprobar).not.toHaveBeenCalled();
    expect(fixture.componentInstance.confirmacionPendiente()).toBe(null);
  });

  it('descarga y abre la vista previa de un PDF', () => {
    const blob = new Blob(['document'], { type: 'application/pdf' });
    api.descargarMaterial.mockReturnValue(of(new HttpResponse({
      body: blob,
      headers: new HttpHeaders({ 'Content-Type': 'application/pdf' })
    })));
    const dialog = fixture.nativeElement.querySelector('.material-pendiente__dialog') as HTMLDialogElement;
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:material-preview');

    fixture.componentInstance.ver(solicitud);
    fixture.detectChanges();

    expect(api.descargarMaterial).toHaveBeenCalledWith(solicitud.idMaterial);
    expect(fixture.componentInstance.vistaPreviaTitulo()).toBe(solicitud.titulo);
    expect(fixture.componentInstance.vistaPreviaEsPdf()).toBe(true);
  });
});
