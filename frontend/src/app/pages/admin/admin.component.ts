import { LoadingState } from '../../components/loading-state/loading-state';
import { Component, inject } from '@angular/core';

import { LanguageService } from '../../services/language.service';
import { ADMIN_MESSAGES } from '../../strings/admin/admin/admin.messages';
import { ADMIN_MESSAGES_EN } from '../../strings/admin/admin/admin-ingles.messages';
import { MaterialPendienteComponent } from './material-pendiente/material-pendiente.component';
import { ReportesAdminComponent } from './reportes/reportes-admin.component';
import { SolicitudesAyudanteAdminComponent } from './solicitudes-ayudante/solicitudes-ayudante-admin.component';
import { ResumenesMateriasAdminComponent } from './resumenes-materias/resumenes-materias-admin.component';

type PestanaAdmin = 'material-pendiente' | 'solicitudes-ayudantes' | 'reportes' | 'resumenes-materias';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [LoadingState, MaterialPendienteComponent, ReportesAdminComponent,SolicitudesAyudanteAdminComponent, ResumenesMateriasAdminComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent {
  private readonly languageService = inject(LanguageService);

  pestanaActiva: PestanaAdmin = 'solicitudes-ayudantes';

  get mensajes() {
    return this.languageService.getMessages(ADMIN_MESSAGES, ADMIN_MESSAGES_EN);
  }

  seleccionarPestana(pestana: PestanaAdmin): void {
    this.pestanaActiva = pestana;
  }
}
