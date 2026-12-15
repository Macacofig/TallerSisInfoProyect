import { Component, computed, inject, input } from '@angular/core';
import { LOADING_STATE_TEMPLATE, LOADING_STATE_STYLES } from '../../strings/loading-state';
import { LanguageService } from '../../services/language.service';
import { LOADING_MESSAGES, LOADING_MESSAGES_EN } from '../../strings/loading.messages';

@Component({
  selector: 'app-loading-state',
  template: LOADING_STATE_TEMPLATE,
  styles: LOADING_STATE_STYLES,
})
export class LoadingState {
  readonly variant = input<'cards' | 'tree' | 'table' | 'chart' | 'lines'>('cards');
  readonly count = input(3);
  readonly label = input<string | null>(null);
  readonly items = computed(() => Array.from({ length: this.count() }, (_, index) => index));
  readonly columns = [0, 1, 2, 3, 4, 5];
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
