import { afterNextRender, DestroyRef, Directive, ElementRef, inject, NgZone, output } from '@angular/core';

/** Observes the placeholder itself, including clipping by a scrollable map. */
@Directive({ selector: '[appViewportPending]', standalone: true })
export class ViewportPendingDirective {
  readonly enteredViewport = output<void>();
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    let active = true;
    let observer: IntersectionObserver | undefined;
    const present = () => {
      if (!active) return;
      active = false;
      observer?.disconnect();
      this.zone.run(() => this.enteredViewport.emit());
    };
    afterNextRender(() => {
      if (!active) return;
      if (typeof IntersectionObserver === 'undefined') {
        present();
        return;
      }
      observer = new IntersectionObserver((entries) => {
        if (active && entries.some((entry) => entry.isIntersecting)) {
          present();
        }
      }, { root: null, threshold: 0 });
      observer.observe(this.element.nativeElement);
    });
    this.destroyRef.onDestroy(() => {
      active = false;
      observer?.disconnect();
    });
  }
}
