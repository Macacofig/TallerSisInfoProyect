import {
  Component,
  effect,
  ElementRef,
  input,
  output,
  viewChild
} from '@angular/core';

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.css'
})
export class ConfirmationDialogComponent {
  readonly abierto = input(false);
  readonly titulo = input('');
  readonly mensaje = input('');
  readonly textoConfirmar = input('');
  readonly textoCancelar = input('');
  readonly textoOcupado = input('');
  readonly peligro = input(false);
  readonly ocupado = input(false);

  readonly confirmado = output<void>();
  readonly cancelado = output<void>();

  private readonly dialogo = viewChild<ElementRef<HTMLDialogElement>>('dialogo');
  private cerrandoDesdeCodigo = false;

  private readonly sincronizarDialogo = effect(() => {
    const dialogo = this.dialogo()?.nativeElement;
    if (!dialogo) return;

    if (this.abierto() && !dialogo.open) {
      dialogo.showModal();
    }

    if (!this.abierto() && dialogo.open) {
      this.cerrandoDesdeCodigo = true;
      dialogo.close();
    }
  });

  confirmar(): void {
    if (this.ocupado()) return;
    this.confirmado.emit();
  }

  cerrar(): void {
    if (this.ocupado()) return;
    this.cancelado.emit();
    const dialogo = this.dialogo()?.nativeElement;
    if (dialogo?.open) {
      this.cerrandoDesdeCodigo = true;
      dialogo.close();
    }
  }

  alCerrar(): void {
    if (this.cerrandoDesdeCodigo) {
      this.cerrandoDesdeCodigo = false;
      return;
    }
    this.cancelado.emit();
  }

  alCancelar(event: Event): void {
    event.preventDefault();
    this.cerrar();
  }

  alClicFondo(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cerrar();
    }
  }
}
