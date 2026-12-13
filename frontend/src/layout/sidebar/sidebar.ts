import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService } from '../../app/services/language.service';
import { FeatureToggleService } from '../../app/services/feature-toggle.service';
import { AuthService } from '../../app/services/auth.service';
import { SIDEBAR_MESSAGES } from '../../app/strings/layout/sidebar.messages';
import { SIDEBAR_MESSAGES_EN } from '../../app/strings/layout/sidebar-ingles.messages';
import { SIDEBAR_MATERIAS_APROBADAS_ICON } from './sidebar-iconos.constants';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private readonly languageService = inject(LanguageService);
  readonly featureToggleService = inject(FeatureToggleService);
  readonly authService = inject(AuthService);
  readonly materiasAprobadasIcon = SIDEBAR_MATERIAS_APROBADAS_ICON;

  get SIDEBAR_MESSAGES() {
    return this.languageService.getMessages(SIDEBAR_MESSAGES, SIDEBAR_MESSAGES_EN);
  }
}
