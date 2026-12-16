import { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';
import { materiasTreeGuard } from './guards/materias-tree.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/splash/splash.component').then((m) => m.SplashComponent),
  },

  {
    path: 'registro',
    loadComponent: () => import('./pages/registro/registro').then((m) => m.Registro),
  },

  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },

  {
    path: 'recuperar-contrasena',
    loadComponent: () =>
      import('./pages/recuperar-contrasena/recuperar-contrasena').then(
        (m) => m.RecuperarContrasena,
      ),
  },

  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/reset-password/reset-password').then((m) => m.ResetPassword),
  },

  {
    path: 'home',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
    canActivate: [authGuard, materiasTreeGuard],
  },

  {
    path: 'materias',
    loadComponent: () =>
      import('./pages/materias/listado/materias.component').then((m) => m.MateriasComponent),
    canActivate: [authGuard],
  },

  {
    path: 'horarios',
    loadComponent: () =>
      import('./pages/horarios/horarios.component').then((m) => m.HorariosComponent),
    canActivate: [authGuard],
  },

  {
    path: 'materias/:materiaId',
    loadComponent: () =>
      import('./pages/materias/detail/materia-detalle.component').then(
        (m) => m.MateriaDetalleComponent,
      ),
    canActivate: [authGuard],
  },

  {
    path: 'administracion',
    loadComponent: () => import('./pages/admin/admin.component').then((m) => m.AdminComponent),
    canActivate: [adminGuard],
    pathMatch: 'full',
  },

  {
    path: 'administracion/solicitudes-ayudante',
    redirectTo: '/administracion',
    pathMatch: 'full',
  },

  {
    path: 'perfil',
    loadComponent: () => import('./pages/perfil/perfil').then((m) => m.Perfil),
    canActivate: [authGuard],
  },

  {
    path: 'mi-actividad',
    loadComponent: () =>
      import('./pages/mi-actividad/mi-actividad.component').then((m) => m.MiActividadComponent),
    canActivate: [authGuard],
  },

  {
    path: 'mis-materiales',
    loadComponent: () =>
      import('./pages/mis-materiales/mis-materiales').then((m) => m.MisMateriales),
    canActivate: [authGuard],
  },

  {
    path: 'materias-aprobadas',
    loadComponent: () =>
      import('./pages/materias-aprobadas/materias-aprobadas.component').then(
        (m) => m.MateriasAprobadasComponent,
      ),
    canActivate: [authGuard],
  },

  {
    path: '**',
    redirectTo: 'home',
  },
];
