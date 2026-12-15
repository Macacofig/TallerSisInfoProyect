import { Directive, ElementRef, effect, inject, input, output } from '@angular/core';

/** Observes the placeholder itself, including clipping by a scrollable map. */
@Directive({ selector: '[appViewportPending]', standalone: true })
export class ViewportPendingDirective {
  readonly appViewportPending = input(false);
  readonly enteredViewport = output<void>();
  private readonly element = inject(ElementRef<HTMLElement>);

  constructor() {
    effect((onCleanup) => {
      if (!this.appViewportPending() || typeof IntersectionObserver === 'undefined') return;
      let active = true;
      const observer = new IntersectionObserver((entries) => {
        if (active && entries.some((entry) => entry.isIntersecting)) {
          active = false;
          observer.disconnect();
          this.enteredViewport.emit();
        }
      });
      observer.observe(this.element.nativeElement);
      onCleanup(() => {
        active = false;
        observer.disconnect();
      });
    });
  }
}
