import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';

@Injectable({ providedIn: 'root' })
export class RouteLoadingService {
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly retryUrl = signal<string | null>(null);

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.failed.set(false);
          this.retryUrl.set(null);
          this.loading.set(true);
        } else if (event instanceof NavigationError) {
          this.loading.set(false);
          this.failed.set(true);
          this.retryUrl.set(event.url);
        } else if (event instanceof NavigationEnd || event instanceof NavigationCancel) {
          this.loading.set(false);
        }
      });
  }
}
