import { Routes } from '@angular/router';

import { SplashComponent } from './pages/splash/splash.component';
import { HomeComponent } from './pages/home/home.component';
import { MateriasComponent } from './pages/materias/listado/materias.component';
import { MateriaDetalleComponent } from './pages/materias/detail/materia-detalle.component';

import { Registro } from './pages/registro/registro';
import { Login } from './pages/login/login';
import { ResetPassword } from './pages/reset-password/reset-password';
import { RecuperarContrasena } from './pages/recuperar-contrasena/recuperar-contrasena';
import { Perfil } from './pages/perfil/perfil';
import { MiActividadComponent } from './pages/mi-actividad/mi-actividad.component';
import { MisMateriales } from './pages/mis-materiales/mis-materiales';
import { MateriasAprobadasComponent } from './pages/materias-aprobadas/materias-aprobadas.component';
import { HorariosComponent } from './pages/horarios/horarios.component';
import { authGuard } from './guards/auth.guard';
import { materiasTreeGuard } from './guards/materias-tree.guard';
import { adminGuard } from './guards/admin.guard';
import { AdminComponent } from './pages/admin/admin.component';

export const routes: Routes = [

  {
    path: '',
    component: SplashComponent
  },

  {
    path: 'registro',
    component: Registro
  },

  {
    path: 'login',
    component: Login
  },

  {
    path: 'recuperar-contrasena',
    component: RecuperarContrasena
  },

  {
    path: 'reset-password',
    component: ResetPassword
  },

  {
    path: 'home',
    component: HomeComponent,
    canActivate: [authGuard, materiasTreeGuard]
  },

  {
    path: 'materias',
    component: MateriasComponent,
    canActivate: [authGuard]
  },

  {
    path: 'horarios',
    component: HorariosComponent,
    canActivate: [authGuard]
  },

  {
    path: 'materias/:materiaId',
    component: MateriaDetalleComponent,
    canActivate: [authGuard]
  },

  {
    path: 'administracion',
    component: AdminComponent,
    canActivate: [adminGuard],
    pathMatch: 'full'
  },

  {
    path: 'administracion/solicitudes-ayudante',
    redirectTo: '/administracion',
    pathMatch: 'full'
  },

  {
    path: 'perfil',
    component: Perfil,
    canActivate: [authGuard]
  },

  {
    path: 'mi-actividad',
    component: MiActividadComponent,
    canActivate: [authGuard]
  },

  {
    path: 'mis-materiales',
    component: MisMateriales,
    canActivate: [authGuard]
  },

  {
    path: 'materias-aprobadas',
    component: MateriasAprobadasComponent,
    canActivate: [authGuard]
  },

  {
    path: '**',
    redirectTo: 'home'
  }
];
