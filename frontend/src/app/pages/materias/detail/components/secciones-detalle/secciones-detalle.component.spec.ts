import {
  ComponentFixture,
  TestBed
} from '@angular/core/testing';

import {
  LanguageService
} from '../../../../../services/language.service';

import {
  MESSAGES
} from '../../../../../strings/materias/materias.messages';

import {
  MESSAGES_EN
} from '../../../../../strings/materias/materias-ingles.messages';

import {
  SeccionesDetalleComponent
} from './secciones-detalle.component';

describe('SeccionesDetalleComponent', () => {

  let component: SeccionesDetalleComponent;
  let fixture: ComponentFixture<SeccionesDetalleComponent>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [
        SeccionesDetalleComponent
      ]
    }).compileComponents();

    TestBed.inject(LanguageService).setLanguage('es');
    fixture =
      TestBed.createComponent(
        SeccionesDetalleComponent
      );

    component =
      fixture.componentInstance;

    component.seccionActiva =
      'resumen';

    fixture.detectChanges();
  });

  it('crea el componente', () => {
    expect(component).toBeTruthy();
  });

  it('muestra las cuatro secciones disponibles sin evaluaciones', () => {

    const botones =
      fixture.nativeElement.querySelectorAll(
        'button'
      );

    expect(
      botones.length
    ).toBe(4);
    expect(fixture.nativeElement.textContent)
      .not.toContain('Evaluaciones');
  });

  it('marca como activa la seccion seleccionada', () => {

    const botonResumen:
      HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'button'
      );

    expect(
      botonResumen.getAttribute(
        'aria-pressed'
      )
    ).toBe('true');
  });

  it('emite la nueva seccion al seleccionar otra', () => {

    let seccionEmitida:
      string | undefined;

    component
      .seccionSeleccionada
      .subscribe(
        (seccion) => {
          seccionEmitida = seccion;
        }
      );

    const botones:
      NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll(
        'button'
      );

    botones[1].click();

    expect(
      seccionEmitida
    ).toBe('docentes');
  });

  it('no vuelve a emitir si se selecciona la seccion ya activa', () => {

    let cantidadEmisiones = 0;

    component
      .seccionSeleccionada
      .subscribe(
        () => {
          cantidadEmisiones++;
        }
      );

    const botonResumen:
      HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'button'
      );

    botonResumen.click();

    expect(
      cantidadEmisiones
    ).toBe(0);
  });

  it('updates section names and accessibility text in both languages', () => {
    const languageService = TestBed.inject(LanguageService);
    const ariaLabel = () =>
      fixture.nativeElement.querySelector('nav')
        .getAttribute('aria-label');

    languageService.setLanguage('en');
    fixture.detectChanges();

    expect(ariaLabel()).toBe(MESSAGES_EN.MATERIA_DETAIL_SECTIONS_ARIA);
    expect(fixture.nativeElement.textContent)
      .toContain(MESSAGES_EN.MATERIA_DETAIL_SECTION_TEACHERS);

    languageService.setLanguage('es');
    fixture.detectChanges();

    expect(ariaLabel()).toBe(MESSAGES.MATERIA_DETAIL_SECTIONS_ARIA);
    expect(fixture.nativeElement.textContent)
      .toContain(MESSAGES.MATERIA_DETAIL_SECTION_TEACHERS);
  });
});