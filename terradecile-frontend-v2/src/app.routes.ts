import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { AuthService } from './auth.service';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/landing.page').then((module) => module.LandingPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login.page').then((module) => module.LoginPage),
  },
  {
    path: '',
    loadComponent: () => import('./pages/app-shell.component').then((module) => module.AppShellComponent),
    canActivate: [() => {
      if (inject(AuthService).isAuthenticated()) return true;
      return inject(Router).createUrlTree(['/login']);
    }],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard.page').then((module) => module.DashboardPage),
      },
      {
        path: 'map',
        loadComponent: () => import('./pages/map.page').then((module) => module.MapPage),
      },
      {
        path: 'field-force',
        loadComponent: () => import('./pages/field-force.page').then((module) => module.FieldForcePage),
      },
      {
        path: 'sales-imports',
        loadComponent: () => import('./pages/sales-imports.page').then((module) => module.SalesImportsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
