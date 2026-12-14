import { Component, inject, input } from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { LOADING_MESSAGES, LOADING_MESSAGES_EN } from '../../strings/loading.messages';

@Component({
  selector: 'app-loading-state',
  template: `
    @if (failed()) {
      <section role="alert">
        <p>{{ messages.ERROR }}</p>
        <button type="button" (click)="reload()">{{ messages.RELOAD }}</button>
      </section>
    } @else {
      <section role="status" aria-live="polite" aria-busy="true">
        <p>{{ messages.LOADING }}</p>
        <div class="skeleton" aria-hidden="true"></div>
        <div class="skeleton short" aria-hidden="true"></div>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    section {
      box-sizing: border-box;
      min-height: 10rem;
      padding: 1rem;
      overflow-wrap: anywhere;
    }
    .skeleton {
      height: 1.2rem;
      margin: 1rem 0;
      border-radius: 0.4rem;
      background: #ddd5f0;
      animation: pulse 1.5s ease-in-out infinite alternate;
    }
    .short {
      width: 65%;
    }
    button {
      font: inherit;
      padding: 0.6rem 1rem;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 3px solid #7353ba;
      outline-offset: 3px;
    }
    @keyframes pulse {
      to {
        opacity: 0.45;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .skeleton {
        animation: none;
      }
    }
  `,
})
export class LoadingState {
  readonly failed = input(false);
  readonly retryUrl = input<string | null>(null);
  private readonly language = inject(LanguageService);

  get messages() {
    return this.language.getMessages(LOADING_MESSAGES, LOADING_MESSAGES_EN);
  }

  reload(): void {
    const target = this.retryUrl();
    if (target) {
      window.location.assign(target);
    } else {
      window.location.reload();
    }
  }
}
