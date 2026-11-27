import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  FaqComponent,
  HeroPreviewComponent,
  LogoComponent,
  PublicNavbarComponent,
  RevealComponent,
} from '../components/shared.components';
import { RxDebuggerComponent } from '../components/rx-debugger.component';
import { CAPABILITIES, IMPACT_METRICS, OWNER, PAIN_POINTS, SITE } from '../siteInfo.js';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FaqComponent,
    HeroPreviewComponent,
    LogoComponent,
    PublicNavbarComponent,
    RevealComponent,
    RxDebuggerComponent,
  ],
  templateUrl: './landing.page.html',
})
export class LandingPage {
  readonly site = SITE;
  readonly owner = OWNER;
  readonly metrics = IMPACT_METRICS;
  readonly painPoints = PAIN_POINTS;
  readonly capabilities = CAPABILITIES;

  scrollTo(event: Event, id: string): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }
}
