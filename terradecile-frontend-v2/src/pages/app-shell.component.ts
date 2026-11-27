import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from '../components/shared.components';

@Component({
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <a class="skip-link" href="#main-content">Skip to content</a>
    <div class="app-workspace">
      <td-navbar />
      <main id="main-content" class="workspace-content"><router-outlet /></main>
    </div>
  `,
})
export class AppShellComponent {}
