import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationDialogComponent } from './confirmation-dialog.component';

const showModalOriginal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
const closeOriginal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

describe('ConfirmationDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmationDialogComponent>;
  let componente: ConfirmationDialogComponent;

  const dialogo = () => fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
  const botonConfirmar = () =>
    fixture.nativeElement.querySelector('.confirm-dialog__confirmar') as HTMLButtonElement;
  const botonCancelar = () =>
    fixture.nativeElement.querySelector('.confirm-dialog__cancelar') as HTMLButtonElement;

  beforeEach(async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.setAttribute('open', ''); }
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) { this.removeAttribute('open'); }
    });

    await TestBed.configureTestingModule({
      imports: [ConfirmationDialogComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmationDialogComponent);
    componente = fixture.componentInstance;
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('titulo', 'Eliminar material');
    fixture.componentRef.setInput('mensaje', '¿Eliminar el material?');
    fixture.componentRef.setInput('textoConfirmar', 'Eliminar');
    fixture.componentRef.setInput('textoCancelar', 'Cancelar');
    fixture.componentRef.setInput('textoOcupado', 'Procesando…');
    fixture.componentRef.setInput('peligro', true);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (showModalOriginal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModalOriginal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    if (closeOriginal) Object.defineProperty(HTMLDialogElement.prototype, 'close', closeOriginal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  it('se abre como diálogo modal accesible con títulos y acciones', () => {
    expect(dialogo().open).toBe(true);
    expect(dialogo().getAttribute('aria-modal')).toBe('true');
    expect(dialogo().getAttribute('aria-labelledby')).toBe('confirm-dialog-titulo');
    expect(dialogo().getAttribute('aria-describedby')).toBe('confirm-dialog-mensaje');
    expect(dialogo().textContent).toContain('Eliminar material');
    expect(dialogo().textContent).toContain('¿Eliminar el material?');
    expect(botonCancelar().textContent).toContain('Cancelar');
    expect(botonConfirmar().textContent).toContain('Eliminar');
    expect(botonConfirmar().classList.contains('confirm-dialog__confirmar--peligro')).toBe(true);
    expect(dialogo().getAttribute('aria-busy')).toBe('false');
    expect(dialogo().querySelector('.confirm-dialog__procesando')).toBeNull();
  });

  it('emite confirmado y cierra el diálogo cuando el padre lo indica', () => {
    const confirmado = vi.fn();
    componente.confirmado.subscribe(confirmado);

    botonConfirmar().click();
    fixture.componentRef.setInput('abierto', false);
    fixture.detectChanges();

    expect(confirmado).toHaveBeenCalledOnce();
    expect(dialogo().open).toBe(false);
  });

  it('emite cancelado al pulsar Cancelar', () => {
    const cancelado = vi.fn();
    componente.cancelado.subscribe(cancelado);

    botonCancelar().click();
    fixture.detectChanges();

    expect(cancelado).toHaveBeenCalledOnce();
    expect(dialogo().open).toBe(false);
  });

  it('emite cancelado con Escape y con clic en el fondo', () => {
    const cancelado = vi.fn();
    componente.cancelado.subscribe(cancelado);

    const escape = new Event('cancel', { cancelable: true });
    dialogo().dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(cancelado).toHaveBeenCalledOnce();

    fixture.componentRef.setInput('abierto', true);
    fixture.detectChanges();
    dialogo().dispatchEvent(new MouseEvent('click'));
    expect(cancelado).toHaveBeenCalledTimes(2);
  });

  it('no emite acciones mientras está ocupado', () => {
    const confirmado = vi.fn();
    const cancelado = vi.fn();
    componente.confirmado.subscribe(confirmado);
    componente.cancelado.subscribe(cancelado);
    fixture.componentRef.setInput('ocupado', true);
    fixture.detectChanges();

    botonConfirmar().click();
    botonCancelar().click();
    dialogo().dispatchEvent(new MouseEvent('click'));

    expect(confirmado).not.toHaveBeenCalled();
    expect(cancelado).not.toHaveBeenCalled();
    expect(botonConfirmar().disabled).toBe(true);
    expect(botonCancelar().disabled).toBe(true);
    expect(dialogo().getAttribute('aria-busy')).toBe('true');
    expect(dialogo().querySelector('.confirm-dialog__procesando')?.textContent)
      .toContain('Procesando…');
  });
});
