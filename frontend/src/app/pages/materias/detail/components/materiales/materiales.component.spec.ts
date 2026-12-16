import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { NEVER, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { MaterialResponse } from '../../../../../models/material.model';
import { SolicitudReporteResponse } from '../../../../../models/solicitud-reporte.model';
import { ApiService } from '../../../../../services/api';
import { AuthService } from '../../../../../services/auth.service';
import { LanguageService } from '../../../../../services/language.service';
import { SolicitudReporteService } from '../../../../../services/solicitud-reporte.service';
import { MESSAGES } from '../../../../../strings/materias/materias.messages';
import { MESSAGES_EN } from '../../../../../strings/materias/materias-ingles.messages';
import { MaterialesComponent } from './materiales.component';

const ID_MATERIA = 42;

type FiltrosMaterial = { idDocente?: number; semestre?: number; tipo?: string };

const MATERIALES: MaterialResponse[] = [
  {
    id: 1, linkMaterial: 'pruebas/1.pdf', titulo: 'Parcial resuelto',
    descripcion: 'Soluciones del parcial.', tipo: 'PDF', idMateria: ID_MATERIA,
    nombreMateria: 'Materia de prueba', idDocente: 1, nombreDocente: 'Ana Pérez',
    semestreIngresado: 1, estado: 'ACTIVO'
  },
  {
    id: 2, linkMaterial: 'pruebas/2.docx', titulo: 'Guía de ejercicios',
    descripcion: 'Ejercicios prácticos.', tipo: 'WORD', idMateria: ID_MATERIA,
    nombreMateria: 'Materia de prueba', idDocente: 2, nombreDocente: 'Luis Rojas',
    semestreIngresado: 2, estado: 'ACTIVO'
  },
  {
    id: 3, linkMaterial: 'pruebas/3.pdf', titulo: 'Segundo parcial',
    descripcion: 'Evaluación de unidad.', tipo: 'PDF', idMateria: ID_MATERIA,
    nombreMateria: 'Materia de prueba', idDocente: 1, nombreDocente: 'Ana Pérez',
    semestreIngresado: 1, estado: 'ACTIVO'
  },
  {
    id: 4, linkMaterial: 'pruebas/4.png', titulo: 'Diagrama de apoyo',
    descripcion: 'Imagen de referencia.', tipo: 'IMAGEN', idMateria: ID_MATERIA,
    nombreMateria: 'Materia de prueba', idDocente: 1, nombreDocente: 'Ana Pérez',
    semestreIngresado: 2, estado: 'ACTIVO'
  }
];

const crearRespuestaArchivo = (tipo = 'application/pdf', headers: Record<string, string> = {}) =>
  new HttpResponse<Blob>({
    body: new Blob(['contenido'], { type: tipo }),
    headers: new HttpHeaders({ 'Content-Type': tipo, ...headers })
  });

const showModalOriginal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
const closeOriginal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

const api = {
  obtenerMateriales: vi.fn((idMateria: number, filtros: FiltrosMaterial = {}) =>
    of(MATERIALES.filter(material =>
      material.idMateria === idMateria &&
      (filtros.idDocente == null || material.idDocente === filtros.idDocente) &&
      (filtros.semestre == null || material.semestreIngresado === filtros.semestre) &&
      (!filtros.tipo || material.tipo === filtros.tipo)
    ))
  ),
  descargarMaterial: vi.fn((_idMaterial: number) => of(crearRespuestaArchivo()))
};

const auth = {
  obtenerUsuario: vi.fn((): { id: number } | null => ({ id: 6 }))
};

const reportes = {
  crear: vi.fn()
};

const REPORTE_RESPUESTA: SolicitudReporteResponse = {
  id: 15,
  titulo: 'Parcial resuelto',
  idMaterial: 1,
  idEstudiante: 6,
  nombreEstudiante: 'Hugo Paz',
  estado: 'PENDIENTE'
};

describe('MaterialesComponent', () => {
  let fixture: ComponentFixture<MaterialesComponent>;
  let language: LanguageService;

  const botonReportar = (indice = 0) =>
    fixture.nativeElement.querySelectorAll('.materiales__reportar')[indice] as HTMLButtonElement;

  const dialogoConfirmacion = () =>
    fixture.nativeElement.querySelector('dialog.confirm-dialog') as HTMLDialogElement;

  const confirmarReporte = () => {
    (dialogoConfirmacion().querySelector('.confirm-dialog__confirmar') as HTMLButtonElement).click();
    fixture.detectChanges();
  };

  const cancelarReporte = () => {
    (dialogoConfirmacion().querySelector('.confirm-dialog__cancelar') as HTMLButtonElement).click();
    fixture.detectChanges();
  };

  const titulos = () => Array.from(
    fixture.nativeElement.querySelectorAll('.material-card h2'),
    (heading: Element) => heading.textContent?.trim()
  );

  const seleccionar = (id: string, value: string) => {
    const select = fixture.nativeElement.querySelector(`#${id}`) as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  it('paginates large received collections in the DOM without another request', () => {
    const component = fixture.componentInstance;
    const example = component.materiales()[0];
    component.materiales.set(Array.from({ length: 30 }, (_, index) => ({ ...example, id: String(index), titulo: 'Material ' + index })));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.material-card')).toHaveLength(12);
    const requests = api.obtenerMateriales.mock.calls.length;
    const button = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(button => button.textContent?.includes(MESSAGES.MATERIAL_SHOW_MORE));
    button?.click(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.material-card')).toHaveLength(24);
    component.mostrarMasMateriales(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.material-card')).toHaveLength(30);
    expect(component.hayMasMateriales()).toBe(false);
    expect(api.obtenerMateriales.mock.calls.length).toBe(requests);
    component.recargarMateriales(); fixture.detectChanges();
    expect(component.cantidadVisible()).toBe(12);
  });

  it('mantiene el estado de carga y solo muestra la respuesta de la recarga más reciente', () => {
    const primera = new Subject<MaterialResponse[]>();
    const segunda = new Subject<MaterialResponse[]>();
    api.obtenerMateriales
      .mockReturnValueOnce(primera)
      .mockReturnValueOnce(segunda);

    fixture.componentInstance.recargarMateriales();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(true);

    fixture.componentInstance.recargarMateriales();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).not.toBeNull();

    primera.next(MATERIALES);
    primera.complete();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).not.toBeNull();

    segunda.next([MATERIALES[0]]);
    segunda.complete();
    fixture.detectChanges();
    expect(fixture.componentInstance.cargando()).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).toBeNull();
    expect(titulos()).toEqual(['Parcial resuelto']);
  });

  it('represents twelve pending materials with cards rather than a visible loading paragraph', () => {
    const response = new Subject<MaterialResponse[]>();
    api.obtenerMateriales.mockReturnValueOnce(response);
    fixture.componentInstance.recargarMateriales(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-skeleton="cards"] .skeleton-item')).toHaveLength(12);
    expect(fixture.nativeElement.querySelector('.materiales__estado')).toBeNull();
    response.next(MATERIALES); response.complete(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.material-card')).toHaveLength(4);
  });

  beforeEach(async () => {
    api.obtenerMateriales.mockClear();
    api.descargarMaterial.mockReset();
    api.descargarMaterial.mockReturnValue(of(crearRespuestaArchivo()));
    auth.obtenerUsuario.mockReset();
    auth.obtenerUsuario.mockReturnValue({ id: 6 });
    reportes.crear.mockReset();
    reportes.crear.mockReturnValue(of(REPORTE_RESPUESTA));
    class URLConBlob extends URL {
      static override createObjectURL = vi.fn(() => 'blob:material');
      static override revokeObjectURL = vi.fn();
    }
    vi.stubGlobal('URL', URLConBlob);
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.setAttribute('open', ''); }
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) { this.removeAttribute('open'); }
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadedFileName = this.download;
    });
    downloadedFileName = '';
    await TestBed.configureTestingModule({
      imports: [MaterialesComponent],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: auth },
        { provide: SolicitudReporteService, useValue: reportes }
      ]
    }).compileComponents();

    language = TestBed.inject(LanguageService);
    language.setLanguage('es');
    fixture = TestBed.createComponent(MaterialesComponent);
    fixture.componentRef.setInput('idMateria', ID_MATERIA);
    fixture.detectChanges();
  });

  afterEach(() => {
    language.setLanguage('es');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    if (showModalOriginal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModalOriginal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    if (closeOriginal) Object.defineProperty(HTMLDialogElement.prototype, 'close', closeOriginal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  let downloadedFileName = '';

  it('inicia con Todos y muestra el catálogo recibido de la materia', () => {
    const selects = fixture.nativeElement.querySelectorAll('select');
    expect(Array.from(selects, (select: HTMLSelectElement) => select.value)).toEqual(['', '', '']);
    expect(titulos()).toEqual([
      'Parcial resuelto', 'Guía de ejercicios', 'Segundo parcial', 'Diagrama de apoyo'
    ]);
    expect(api.obtenerMateriales).toHaveBeenCalledWith(ID_MATERIA, {});
  });

  it('filtra por docente', () => {
    seleccionar('material-docente', '2');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(ID_MATERIA, { idDocente: 2 });
    expect(titulos()).toEqual(['Guía de ejercicios']);
  });

  it('HU-32: muestra únicamente materiales aprobados de la respuesta de la materia', () => {
    api.obtenerMateriales.mockReturnValueOnce(of([
      MATERIALES[0],
      { ...MATERIALES[1], estado: 'PENDIENTE' },
      { ...MATERIALES[2], estado: 'RECHAZADO' }
    ]));
    seleccionar('material-tipo', 'PDF');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(ID_MATERIA, { tipo: 'PDF' });
    expect(titulos()).toEqual(['Parcial resuelto']);
    expect(fixture.componentInstance.materiales()).toHaveLength(1);
  });

  it('HU-32: muestra el estado vacío si la materia solo tiene materiales sin aprobar', () => {
    fixture.destroy();
    api.obtenerMateriales.mockReturnValueOnce(of([
      { ...MATERIALES[0], estado: 'PENDIENTE' },
      { ...MATERIALES[1], estado: 'RECHAZADO' }
    ]));
    fixture = TestBed.createComponent(MaterialesComponent);
    fixture.componentRef.setInput('idMateria', ID_MATERIA);
    fixture.detectChanges();
    expect(titulos()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain(MESSAGES.MATERIAL_EMPTY);
  });

  it('filtra por semestre', () => {
    seleccionar('material-semestre', '2');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(ID_MATERIA, { semestre: 2 });
    expect(titulos()).toEqual(['Guía de ejercicios', 'Diagrama de apoyo']);
  });

  it('filtra por tipo', () => {
    seleccionar('material-tipo', 'WORD');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(ID_MATERIA, { tipo: 'WORD' });
    expect(titulos()).toEqual(['Guía de ejercicios']);
  });

  it('combina los tres criterios con Y', () => {
    seleccionar('material-docente', '1');
    seleccionar('material-semestre', '1');
    seleccionar('material-tipo', 'PDF');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(
      ID_MATERIA, { idDocente: 1, semestre: 1, tipo: 'PDF' }
    );
    expect(titulos()).toEqual(['Parcial resuelto', 'Segundo parcial']);
  });

  it('restablece solo el criterio que vuelve a Todos', () => {
    seleccionar('material-docente', '1');
    seleccionar('material-tipo', 'PDF');
    seleccionar('material-docente', '');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(ID_MATERIA, { tipo: 'PDF' });
    expect(titulos()).toEqual(['Parcial resuelto', 'Segundo parcial']);
    expect((fixture.nativeElement.querySelector('#material-tipo') as HTMLSelectElement).value).toBe('PDF');
  });

  it('muestra un estado distinto cuando no hay coincidencias', () => {
    seleccionar('material-docente', '2');
    seleccionar('material-semestre', '1');
    expect(api.obtenerMateriales).toHaveBeenLastCalledWith(
      ID_MATERIA, { idDocente: 2, semestre: 1 }
    );
    expect(titulos()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain(MESSAGES.MATERIAL_NO_MATCHES);
  });

  it('cambia ES a EN y conserva las selecciones', () => {
    seleccionar('material-docente', '1');
    seleccionar('material-tipo', 'IMAGEN');
    language.setLanguage('en');
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#material-docente') as HTMLSelectElement).value).toBe('1');
    expect(fixture.nativeElement.textContent).toContain(MESSAGES_EN.MATERIAL_TEACHER_FILTER);
    expect(fixture.nativeElement.textContent).toContain(MESSAGES_EN.MATERIAL_FILTER_ALL);
    expect(fixture.nativeElement.textContent).toContain('Image');
    expect((fixture.nativeElement.querySelector('#material-tipo') as HTMLSelectElement).value).toBe('IMAGEN');
    expect(titulos()).toEqual(['Diagrama de apoyo']);
  });

  it('solo muestra acciones en materiales activos', () => {
    fixture.componentInstance.materiales.update(materiales => [
      ...materiales,
      { ...materiales[0], id: '5', estado: 'PENDIENTE', titulo: 'Pendiente' },
      { ...materiales[0], id: '6', estado: 'RECHAZADO', titulo: 'Rechazado' }
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.materiales__acciones button')).toHaveLength(8);
    expect(fixture.nativeElement.querySelectorAll('.material-card').length).toBe(6);
  });

  it('descarga con filename* de Content-Disposition y anuncia el inicio', () => {
    api.descargarMaterial.mockReturnValue(of(crearRespuestaArchivo('application/pdf', {
      'Content-Disposition': "attachment; filename*=UTF-8''parcial%20resuelto.pdf"
    })));
    const boton = fixture.nativeElement.querySelector('.materiales__acciones button:last-child') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    expect(api.descargarMaterial).toHaveBeenCalledWith(1);
    expect(downloadedFileName).toBe('parcial resuelto.pdf');
    expect(fixture.nativeElement.textContent).toContain(MESSAGES.MATERIAL_DOWNLOAD_SUCCESS);
  });

  it('usa la URL como fallback y elimina solo el prefijo UUID', () => {
    fixture.componentInstance.materiales.update(materiales => materiales.map(material =>
      material.id === '1'
        ? { ...material, linkMaterial: 'https://storage.test/550e8400-e29b-41d4-a716-446655440000-Parcial%20resuelto.pdf' }
        : material
    ));
    fixture.detectChanges();
    api.descargarMaterial.mockReturnValue(of(crearRespuestaArchivo()));
    const boton = fixture.nativeElement.querySelector('.materiales__acciones button:last-child') as HTMLButtonElement;
    boton.click();

    expect(downloadedFileName).toBe('Parcial resuelto.pdf');
  });

  it('no descarga la respuesta cuando falla la petición', () => {
    api.descargarMaterial.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 500,
      error: new Blob(['error'], { type: 'application/json' })
    })));
    const boton = fixture.nativeElement.querySelector('.materiales__acciones button:last-child') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    expect(downloadedFileName).toBe('');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(MESSAGES.MATERIAL_ACTION_ERROR);
    expect(fixture.nativeElement.textContent).not.toContain(MESSAGES.MATERIAL_DOWNLOAD_SUCCESS);
  });

  it('abre y cierra la vista previa PDF liberando la URL temporal', () => {
    const boton = fixture.nativeElement.querySelector('.materiales__acciones button:first-child') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    const dialogo = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(api.descargarMaterial).toHaveBeenCalledWith(1);
    expect(dialogo.open).toBe(true);
    expect(dialogo.querySelector('iframe')?.title).toBe('Parcial resuelto');

    (dialogo.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(dialogo.open).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:material');
  });

  it('muestra imágenes en el diálogo de vista previa', () => {
    api.descargarMaterial.mockReturnValue(of(crearRespuestaArchivo('image/png')));
    const boton = fixture.nativeElement.querySelectorAll('.materiales__acciones button')[6] as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('dialog img')?.alt).toBe('Diagrama de apoyo');
    expect((fixture.nativeElement.querySelector('dialog') as HTMLDialogElement).open).toBe(true);
  });

  it('muestra alternativa para Word sin pedir una vista previa incompatible', () => {
    const tarjetaWord = fixture.nativeElement.querySelectorAll('.material-card')[1] as HTMLElement;
    const boton = tarjetaWord.querySelector('.materiales__acciones button') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    expect(api.descargarMaterial).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(MESSAGES.MATERIAL_PREVIEW_UNAVAILABLE);
  });

  it('ignora clics repetidos mientras la descarga sigue en curso', () => {
    api.descargarMaterial.mockReturnValue(NEVER);
    const material = fixture.componentInstance.materiales()[0];
    fixture.componentInstance.descargar(material);
    fixture.componentInstance.descargar(material);

    expect(api.descargarMaterial).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.procesandoAccion()).toBe(true);
  });

  it('muestra el botón Reportar material con bandera solo en materiales activos', () => {
    const botones = fixture.nativeElement.querySelectorAll('.materiales__reportar') as NodeListOf<HTMLButtonElement>;
    expect(botones).toHaveLength(4);
    expect(botones[0].textContent).toContain(MESSAGES.MATERIAL_REPORT_BUTTON);
    expect(botones[0].querySelector('svg')).not.toBeNull();
    expect(botones[0].getAttribute('aria-label'))
      .toBe(`${MESSAGES.MATERIAL_REPORT_ARIA}: Parcial resuelto`);

    fixture.componentInstance.materiales.update(materiales => [
      ...materiales,
      { ...materiales[0], id: '5', estado: 'PENDIENTE', titulo: 'Pendiente' },
      { ...materiales[0], id: '6', estado: 'RECHAZADO', titulo: 'Rechazado' }
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.materiales__reportar')).toHaveLength(4);
  });

  it('abre la confirmación, envía el reporte una sola vez y cierra el modal al recibir éxito', () => {
    const respuesta = new Subject<SolicitudReporteResponse>();
    reportes.crear.mockReturnValueOnce(respuesta);
    botonReportar().click();
    fixture.detectChanges();

    expect(reportes.crear).not.toHaveBeenCalled();
    expect(dialogoConfirmacion().open).toBe(true);
    expect(dialogoConfirmacion().textContent)
      .toContain(MESSAGES.MATERIAL_REPORT_CONFIRM_TITLE);
    expect(dialogoConfirmacion().textContent).toContain(
      MESSAGES.MATERIAL_REPORT_CONFIRM_MESSAGE.replace('{name}', 'Parcial resuelto')
    );
    expect(dialogoConfirmacion().querySelector('.confirm-dialog__confirmar')?.textContent)
      .toContain(MESSAGES.MATERIAL_REPORT_CONFIRM_ACTION);

    confirmarReporte();

    expect(reportes.crear).toHaveBeenCalledOnce();
    expect(reportes.crear).toHaveBeenCalledWith({ idMaterial: 1, idEstudiante: 6 });
    expect(dialogoConfirmacion().open).toBe(true);
    expect(dialogoConfirmacion().textContent).toContain(MESSAGES.MATERIAL_REPORT_SENDING);
    expect(
      (dialogoConfirmacion().querySelector('.confirm-dialog__confirmar') as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (dialogoConfirmacion().querySelector('.confirm-dialog__cancelar') as HTMLButtonElement).disabled
    ).toBe(true);
    expect(fixture.componentInstance.estaReportado('1')).toBe(false);
    expect(fixture.componentInstance.mensajeReporte()).toBe('');
    expect(botonReportar().disabled).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('.material-card')).toHaveLength(4);

    fixture.componentInstance.confirmarReporte();
    expect(reportes.crear).toHaveBeenCalledOnce();

    respuesta.next(REPORTE_RESPUESTA);
    respuesta.complete();
    fixture.detectChanges();

    expect(dialogoConfirmacion().open).toBe(false);
    expect(fixture.componentInstance.reportandoId()).toBeNull();
    expect(fixture.componentInstance.estaReportado('1')).toBe(true);
    expect(fixture.componentInstance.mensajeReporte()).toBe(MESSAGES.MATERIAL_REPORT_SUCCESS);
    expect(fixture.nativeElement.textContent).toContain(MESSAGES.MATERIAL_REPORT_SUCCESS);
    expect(titulos()).toContain('Parcial resuelto');
    expect(fixture.nativeElement.querySelectorAll('.material-card')).toHaveLength(4);
    expect(botonReportar().disabled).toBe(true);
    expect(botonReportar().textContent).toContain(MESSAGES.MATERIAL_REPORT_SENT_BUTTON);
  });

  it('no envía el reporte si se cancela la confirmación', () => {
    botonReportar().click();
    fixture.detectChanges();
    expect(dialogoConfirmacion().open).toBe(true);

    cancelarReporte();

    expect(dialogoConfirmacion().open).toBe(false);
    expect(reportes.crear).not.toHaveBeenCalled();
    expect(fixture.componentInstance.estaReportado('1')).toBe(false);
    expect(fixture.componentInstance.mensajeReporte()).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain(MESSAGES.MATERIAL_REPORT_SUCCESS);
  });

  it('cancela la confirmación de reporte con Escape', () => {
    botonReportar().click();
    fixture.detectChanges();
    const evento = new Event('cancel', { cancelable: true });

    dialogoConfirmacion().dispatchEvent(evento);
    fixture.detectChanges();

    expect(evento.defaultPrevented).toBe(true);
    expect(dialogoConfirmacion().open).toBe(false);
    expect(reportes.crear).not.toHaveBeenCalled();
  });

  it('impide reportar sin sesión y muestra el aviso de inicio de sesión', () => {
    auth.obtenerUsuario.mockReturnValueOnce(null);
    botonReportar().click();
    fixture.detectChanges();

    expect(reportes.crear).not.toHaveBeenCalled();
    expect(dialogoConfirmacion().open).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(MESSAGES.MATERIAL_REPORT_LOGIN_REQUIRED);
  });

  it('ignora clics repetidos mientras el reporte sigue en curso y cierra al completar', () => {
    const respuesta = new Subject<SolicitudReporteResponse>();
    reportes.crear.mockReturnValueOnce(respuesta);
    botonReportar().click();
    fixture.detectChanges();
    confirmarReporte();
    expect(dialogoConfirmacion().open).toBe(true);
    expect(botonReportar().disabled).toBe(true);

    fixture.componentInstance.reportar(fixture.componentInstance.materiales()[0]);
    fixture.componentInstance.confirmarReporte();
    fixture.detectChanges();
    expect(dialogoConfirmacion().open).toBe(true);
    expect(reportes.crear).toHaveBeenCalledOnce();

    respuesta.next(REPORTE_RESPUESTA);
    respuesta.complete();
    fixture.detectChanges();
    expect(dialogoConfirmacion().open).toBe(false);
    expect(fixture.componentInstance.estaReportado('1')).toBe(true);
  });

  it('muestra el error de reporte pendiente duplicado sin éxito ni marcar el material', () => {
    reportes.crear.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 400,
      error: 'Ya tienes una solicitud de reporte pendiente para este material'
    })));
    botonReportar().click();
    fixture.detectChanges();
    confirmarReporte();

    expect(dialogoConfirmacion().open).toBe(false);
    expect(fixture.componentInstance.errorReporte()).toBe(true);
    expect(fixture.componentInstance.mensajeReporte()).toBe(MESSAGES.MATERIAL_REPORT_DUPLICATE);
    expect(fixture.componentInstance.mensajeReporte()).not.toBe(MESSAGES.MATERIAL_REPORT_SUCCESS);
    expect(fixture.nativeElement.textContent).not.toContain(MESSAGES.MATERIAL_REPORT_SUCCESS);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(MESSAGES.MATERIAL_REPORT_DUPLICATE);
    expect(fixture.componentInstance.estaReportado('1')).toBe(false);
  });

  it('recarga los materiales cuando el reporte devuelve 404', () => {
    const llamadasPrevias = api.obtenerMateriales.mock.calls.length;
    reportes.crear.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 404,
      error: 'El material no existe'
    })));
    botonReportar().click();
    fixture.detectChanges();
    confirmarReporte();

    expect(api.obtenerMateriales.mock.calls.length).toBeGreaterThan(llamadasPrevias);
    expect(dialogoConfirmacion().open).toBe(false);
    expect(fixture.componentInstance.errorReporte()).toBe(true);
    expect(fixture.componentInstance.mensajeReporte()).not.toBe(MESSAGES.MATERIAL_REPORT_SUCCESS);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(MESSAGES.MATERIAL_REPORT_NOT_FOUND);
    expect(fixture.componentInstance.estaReportado('1')).toBe(false);
  });

  it('traduce los errores de sesión, permiso y servidor del reporte', () => {
    const casos: Array<[number, string]> = [
      [401, MESSAGES.MATERIAL_REPORT_SESSION_ERROR],
      [403, MESSAGES.MATERIAL_REPORT_FORBIDDEN],
      [500, MESSAGES.MATERIAL_REPORT_ERROR]
    ];

    for (const [status, mensaje] of casos) {
      reportes.crear.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));
      fixture.componentInstance.reportar(fixture.componentInstance.materiales()[0]);
      fixture.detectChanges();
      confirmarReporte();
      expect(dialogoConfirmacion().open).toBe(false);
      expect(fixture.componentInstance.mensajeReporte()).toBe(mensaje);
      expect(fixture.componentInstance.mensajeReporte()).not.toBe(MESSAGES.MATERIAL_REPORT_SUCCESS);
      expect(fixture.componentInstance.errorReporte()).toBe(true);
      expect(fixture.componentInstance.estaReportado('1')).toBe(false);
    }
  });

  it('muestra los textos de reporte en inglés', () => {
    language.setLanguage('en');
    fixture.detectChanges();

    expect(botonReportar().textContent).toContain(MESSAGES_EN.MATERIAL_REPORT_BUTTON);
    botonReportar().click();
    fixture.detectChanges();
    expect(dialogoConfirmacion().textContent)
      .toContain(MESSAGES_EN.MATERIAL_REPORT_CONFIRM_TITLE);
    expect(dialogoConfirmacion().textContent).toContain(
      MESSAGES_EN.MATERIAL_REPORT_CONFIRM_MESSAGE.replace('{name}', 'Parcial resuelto')
    );
    expect(dialogoConfirmacion().querySelector('.confirm-dialog__confirmar')?.textContent)
      .toContain(MESSAGES_EN.MATERIAL_REPORT_CONFIRM_ACTION);
    expect(dialogoConfirmacion().querySelector('.confirm-dialog__cancelar')?.textContent)
      .toContain(MESSAGES_EN.MATERIAL_REPORT_CONFIRM_CANCEL);
    cancelarReporte();

    auth.obtenerUsuario.mockReturnValueOnce(null);
    botonReportar().click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain(MESSAGES_EN.MATERIAL_REPORT_LOGIN_REQUIRED);
  });
});
