import {
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild
} from '@angular/core';

type ConfirmationDialogVariant = 'primary' | 'danger';

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.css'
})
export class ConfirmationDialogComponent {
  private static nextId = 0;

  readonly abierto = input(false);
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input.required<string>();
  readonly textoCancelar = input.required<string>();
  readonly variante = input<ConfirmationDialogVariant>('primary');

  readonly confirmado = output<void>();
  readonly cancelado = output<void>();

  readonly tituloId = `confirmation-dialog-title-${ConfirmationDialogComponent.nextId++}`;
  readonly mensajeId = `confirmation-dialog-message-${ConfirmationDialogComponent.nextId++}`;
  readonly dialogo = viewChild<ElementRef<HTMLDialogElement>>('dialogo');

  private readonly sincronizarDialogo = effect(() => {
    const dialogo = this.dialogo()?.nativeElement;
    if (!dialogo) return;

    if (this.abierto() && !dialogo.open) dialogo.showModal();
    if (!this.abierto() && dialogo.open) dialogo.close();
  });

  confirmar(): void {
    this.confirmado.emit();
  }

  cancelar(): void {
    this.cancelado.emit();
  }

  cancelarConEscape(evento: Event): void {
    evento.preventDefault();
    this.cancelar();
  }

  cancelarPorFondo(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) this.cancelar();
  }
}
