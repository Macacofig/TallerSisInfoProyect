import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { SolicitudMaterialResponse } from '../../models/solicitud-material.model';
import { ApiService } from '../../services/api';
import { AyudantesService } from '../../services/ayudantes.service';
import { LanguageService } from '../../services/language.service';
import { SolicitudMaterialAdminService } from '../../services/solicitud-material-admin.service';
import { SolicitudReporteService } from '../../services/solicitud-reporte.service';
import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  let fixture: ComponentFixture<AdminComponent>;
  const pendientes: SolicitudMaterialResponse[] = [
    {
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
    },
    {
      id: 22,
      titulo: 'Segundo parcial 2025-2',
      materia: 'Bases de Datos',
      docente: 'Luis Gomez',
      usuario: 'Nadia Lopez',
      tipo: 'WORD',
      idEstudiante: 7,
      nombreEstudiante: 'Nadia Lopez',
      idMaterial: 35,
      linkMaterial: 'https://storage.example/examen.pdf',
      estado: 'PENDIENTE'
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      deferBlockBehavior: DeferBlockBehavior.Manual,
      imports: [AdminComponent],
      providers: [{
        provide: AyudantesService,
        useValue: {
          obtenerSolicitudesAyudantePendientes: vi.fn(() => of([])),
          aprobarSolicitudAyudante: vi.fn(() => of({})),
          rechazarSolicitudAyudante: vi.fn(() => of({})),
        },
      }, {
        provide: SolicitudMaterialAdminService,
        useValue: { obtenerPendientes: vi.fn(() => of(pendientes)) },
      }, {
        provide: ApiService,
        useValue: {
          descargarMaterial: vi.fn(),
          obtenerResumenesMaterias: vi.fn(() => of([])),
          obtenerMaterias: vi.fn(() => of([])),
          actualizarResumenesMaterias: vi.fn(() => of({
            materiasPendientes: 0,
            materiasActualizadas: 0,
            materiasSinTextosValidos: 0,
            materiasConError: 0,
            errores: [],
          })),
        },
      }, {
        provide: SolicitudReporteService,
        useValue: { obtenerPendientes: vi.fn(() => of([])) },
      }],
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();
  });

  it('abre Administración en solicitudes de ayudantes', () => {
    const buttons = fixture.nativeElement.querySelectorAll('.admin-tabs__button');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.querySelector('app-solicitudes-ayudante-admin')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.admin-visual-test')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Modo de pruebas visuales HU-63');
  });

  it('no consulta material pendiente hasta abrir su pestaña', () => {
    expect(TestBed.inject(SolicitudMaterialAdminService).obtenerPendientes).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-material-pendiente')).toBeNull();
  });

  it('presenta placeholder, carga y error sin eliminar la navegación', async () => {
    fixture.nativeElement.querySelectorAll('.admin-tabs__button')[0].click();
    fixture.detectChanges();
    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Placeholder);
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-skeleton="table"]')).not.toBeNull();
    await block.render(DeferBlockState.Loading);
    expect(fixture.nativeElement.querySelector('[aria-busy="true"]')).not.toBeNull();
    await block.render(DeferBlockState.Error);
    expect(fixture.nativeElement.querySelector('[role="alert"] button')).not.toBeNull();
    fixture.nativeElement.querySelectorAll('.admin-tabs__button')[2].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.admin-tabs__button')).toHaveLength(4);
  });

  it('muestra el componente de Material pendiente al seleccionar su pestaña', async () => {
    const button = fixture.nativeElement.querySelectorAll('.admin-tabs__button')[0] as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-material-pendiente')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('2 documentos esperando revisión');
    expect(fixture.nativeElement.querySelector('app-solicitudes-ayudante-admin')).toBeNull();
  });

  it('conserva las tres pestañas existentes y agrega la de resúmenes', () => {
    const botones = fixture.nativeElement.querySelectorAll('.admin-tabs__button');
    expect(botones).toHaveLength(4);
    expect(botones[3].textContent).toContain('Resúmenes de materias');
    expect(botones[2].textContent).toContain('Reportes');
  it('muestra el componente de reportes al seleccionar su pestaña', async () => {
    const reportesService = TestBed.inject(SolicitudReporteService);
    expect(reportesService.obtenerPendientes).not.toHaveBeenCalled();

    const button = fixture.nativeElement.querySelectorAll('.admin-tabs__button')[2] as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-reportes-admin')).not.toBeNull();
    expect(reportesService.obtenerPendientes).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('app-material-pendiente')).toBeNull();
  });
});
