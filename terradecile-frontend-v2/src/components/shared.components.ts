import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthResponse, ProductSeries, Territory, WeeklyProducts } from '../api.service';
import { AuthService, ROLE_LABELS } from '../auth.service';
import {
  DRUG_COLORS,
  initials,
  number,
  signedPercent,
  STATUS_LABELS,
  STATUS_TONES,
  TERRITORY_COLORS,
} from '../format.js';
import { FAQS } from '../siteInfo.js';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'td-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="logo-brand-wrap">
      <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 32 32" fill="none"
        xmlns="http://www.w3.org/2000/svg" role="img" aria-label="TerraDecile logo">
        <rect x="3" y="3" width="11.5" height="11.5" rx="3" fill="currentColor"
          class="logo-tile-base" opacity="0.38" />
        <rect x="17.5" y="3" width="11.5" height="11.5" rx="3" fill="var(--brand)"
          class="logo-tile-accent" />
        <rect x="3" y="17.5" width="11.5" height="11.5" rx="3" fill="currentColor"
          class="logo-tile-base" opacity="0.75" />
        <rect x="17.5" y="17.5" width="11.5" height="11.5" rx="3" fill="currentColor"
          class="logo-tile-base" opacity="0.38" />
      </svg>
      <span class="logo-wordmark">terradecile<span class="logo-dot" *ngIf="showAiTag">.</span></span>
    </span>
  `,
})
export class LogoComponent {
  @Input() size = 24;
  @Input() showAiTag = true;
}

@Component({
  selector: 'td-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button class="theme-toggle" [ngClass]="className"
      (click)="themeService.toggle()" [attr.aria-label]="'Switch to ' + nextTheme + ' theme'"
      [title]="'Switch to ' + nextTheme + ' theme'">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <ng-container *ngIf="themeService.theme() === 'dark'; else moon">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </ng-container>
        <ng-template #moon><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></ng-template>
      </svg>
    </button>
  `,
})
export class ThemeToggleComponent {
  @Input() className = '';
  constructor(readonly themeService: ThemeService) {}
  get nextTheme(): string {
    return this.themeService.theme() === 'dark' ? 'light' : 'dark';
  }
}

@Component({
  selector: 'td-public-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, LogoComponent, ThemeToggleComponent],
  template: `
    <header class="explee-navbar">
      <div class="navbar-inner">
        <a routerLink="/" class="navbar-brand" (click)="goTop()" aria-label="TerraDecile Homepage">
          <td-logo [size]="22" />
        </a>
        <nav class="navbar-links" [class.open]="open" aria-label="Main Navigation">
          <a *ngFor="let link of links" [href]="'#' + link.id" class="nav-link" (click)="scrollTo($event, link.id)">
            <span class="nav-grid-icon" *ngIf="link.hasIcon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                <rect x="1" y="1" width="5.5" height="5.5" rx="1.5" />
                <rect x="9.5" y="1" width="5.5" height="5.5" rx="1.5" />
                <rect x="1" y="9.5" width="5.5" height="5.5" rx="1.5" />
                <rect x="9.5" y="9.5" width="5.5" height="5.5" rx="1.5" />
              </svg>
            </span>
            <span>{{ link.label }}</span>
            <span class="nav-chevron" *ngIf="link.hasIcon" aria-hidden="true">
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M2.5 4.5L6 8L9.5 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </a>
          <div class="navbar-actions mobile-only">
            <td-theme-toggle />
            <a routerLink="/login" class="nav-signin-link" (click)="close()">Sign in</a>
            <a routerLink="/login" [queryParams]="{mode: 'signup'}" class="btn btn-brand btn-sm" (click)="close()">Sign up</a>
          </div>
        </nav>
        <div class="navbar-actions desktop-only">
          <td-theme-toggle />
          <a routerLink="/login" class="nav-signin-link">Sign in</a>
          <a routerLink="/login" [queryParams]="{mode: 'signup'}" class="btn btn-brand btn-sm">Sign up</a>
        </div>
        <button class="menu-toggle" aria-label="Toggle navigation menu" [attr.aria-expanded]="open" (click)="open = !open">
          <span></span><span></span><span></span>
        </button>
      </div>
    </header>
  `,
})
export class PublicNavbarComponent {
  open = false;
  readonly links = [
    { id: 'how-it-works', label: 'How it works', hasIcon: true },
    { id: 'why-it-different', label: 'Why it’s different' },
    { id: 'doctors', label: 'Doctors' },
    { id: 'prescriptions', label: 'Prescriptions' },
    { id: 'field-force', label: 'Field Force' },
    { id: 'faq', label: 'FAQ' },
  ];

  scrollTo(event: Event, id: string): void {
    event.preventDefault();
    this.close();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  goTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  close(): void {
    this.open = false;
  }
}

@Component({
  selector: 'td-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, LogoComponent, ThemeToggleComponent],
  template: `
    <aside class="workspace-sidebar" [class.open]="open" aria-label="Application navigation">
      <div class="workspace-brand">
        <a routerLink="/dashboard" (click)="close()" aria-label="TerraDecile dashboard"><td-logo [size]="27" /></a>
        <span class="workspace-brand-subtitle">Commercial intelligence</span>
      </div>
      <div class="workspace-nav-caption">Workspace</div>
      <nav class="workspace-nav">
        <a *ngFor="let link of links" [routerLink]="link.to" routerLinkActive="active"
          class="workspace-nav-link" (click)="close()">
          <span class="workspace-nav-icon" aria-hidden="true">{{ link.icon }}</span>
          <span>{{ link.label }}</span>
        </a>
      </nav>
      <div class="workspace-sidebar-footer">
        <div class="workspace-user">
          <span class="workspace-user-avatar">{{ userInitials }}</span>
          <span class="workspace-user-meta"><strong>{{ user?.fullName }}</strong>
            <small>{{ user?.role ? roleLabels[user.role] || user.role : '' }}</small></span>
        </div>
        <div class="workspace-footer-actions">
          <td-theme-toggle className="workspace-theme-toggle" />
          <button class="workspace-signout" (click)="signOut()">Sign out</button>
        </div>
      </div>
    </aside>
    <button class="workspace-menu-toggle" aria-label="Toggle application navigation" [attr.aria-expanded]="open"
      (click)="open = !open"><span></span><span></span><span></span></button>
  `,
})
export class NavbarComponent {
  readonly links = [
    { to: '/dashboard', label: 'Dashboard', icon: '▦' },
    { to: '/map', label: 'Territories', icon: '⌖' },
    { to: '/field-force', label: 'Field force', icon: '♙' },
    { to: '/sales-imports', label: 'Sales & ETL', icon: '↥' },
  ];
  readonly roleLabels = ROLE_LABELS;
  open = false;

  constructor(private readonly auth: AuthService, private readonly router: Router) {}

  get user(): AuthResponse | null {
    return this.auth.session();
  }

  get userInitials(): string {
    return initials(this.user?.fullName ?? '');
  }

  close(): void {
    this.open = false;
  }

  signOut(): void {
    this.auth.signOut();
    void this.router.navigateByUrl('/');
  }
}

@Component({
  selector: 'td-reveal',
  standalone: true,
  imports: [CommonModule],
  template: `<div #host [ngClass]="['reveal', className, visible ? 'visible' : '']"
    [style.transitionDelay.ms]="delay"><ng-content /></div>`,
})
export class RevealComponent implements AfterViewInit, OnDestroy {
  @Input() delay = 0;
  @Input() className = '';
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLElement>;
  visible = false;
  private observer?: IntersectionObserver;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.visible = true;
      this.changeDetector.detectChanges();
      return;
    }
    this.observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.visible = true;
        this.changeDetector.detectChanges();
        this.observer?.disconnect();
      }
    }, { threshold: 0.1 });
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}

@Component({
  selector: 'td-faq',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="faq-accordion">
      <div *ngFor="let faq of faqs; let i = index" class="faq-item" [class.open]="openIndex === i">
        <button class="faq-question-btn" (click)="toggle(i)" [attr.aria-expanded]="openIndex === i">
          <span class="faq-question-text">{{ faq.question }}</span>
          <span class="faq-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path *ngIf="openIndex === i; else plus" d="M5 12h14" />
              <ng-template #plus><path d="M12 5v14m-7-7h14" /></ng-template>
            </svg>
          </span>
        </button>
        <div *ngIf="openIndex === i" class="faq-answer-wrap"><p class="faq-answer-text">{{ faq.answer }}</p></div>
      </div>
    </div>
  `,
})
export class FaqComponent {
  readonly faqs = FAQS;
  openIndex: number | null = 0;
  toggle(index: number): void {
    this.openIndex = this.openIndex === index ? null : index;
  }
}

interface PreviewState {
  doctors: number;
  status: string;
  tone: string;
  driveTime: string;
  note: string;
}

interface PreviewTerritory {
  id: string;
  name: string;
  reps: string;
  role: string;
  before: PreviewState;
  after: PreviewState;
  zipCodes: string[];
  specialties: string;
  topTherapy: string;
  annualQuota: string;
}

@Component({
  selector: 'td-hero-preview',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="hero-preview-card">
      <div class="preview-card-header">
        <div class="preview-card-title-group"><span class="preview-kicker">Live Operational Telemetry</span>
          <h3 class="preview-card-heading">Commercial Territory Overview</h3></div>
        <div class="preview-status-pill">
          <span class="status-dot" [class.status-dot-emerald]="mode === 'after'" [class.status-dot-amber]="mode === 'before'"></span>
          <span>{{ mode === 'after' ? 'Optimized Alignment' : 'Unbalanced Alignment' }}</span>
        </div>
      </div>
      <div class="preview-metrics-grid">
        <div class="preview-metric"><span class="metric-label">Total Prescriptions (TRx)</span><span class="metric-val">297,821</span><span class="metric-badge badge-green">+1.0% vs prior quarter</span></div>
        <div class="preview-metric"><span class="metric-label">New Prescriptions (NRx)</span><span class="metric-val">97,736</span><span class="metric-badge badge-neutral">32.8% of TRx volume</span></div>
        <div class="preview-metric"><span class="metric-label">Targeted HCP Doctors</span><span class="metric-val">1,916</span><span class="metric-badge badge-neutral">Across 366 ZIP codes</span></div>
      </div>
      <div class="preview-toggle-section">
        <div class="preview-toggle-label"><span>Optimization Simulation (Click to compare):</span></div>
        <div class="preview-toggle-buttons" role="tablist">
          <button role="tab" [attr.aria-selected]="mode === 'before'" class="toggle-btn"
            [class.active-before]="mode === 'before'" (click)="setMode('before')">Before Optimization (53.4% Severe Imbalance)</button>
          <button role="tab" [attr.aria-selected]="mode === 'after'" class="toggle-btn"
            [class.active-after]="mode === 'after'" (click)="setMode('after')">After Optimization (4.2% Balanced)</button>
        </div>
      </div>
      <div *ngIf="showToast" class="preview-toast-pop" [class.toast-success]="mode === 'after'" [class.toast-warning]="mode === 'before'">
        <span class="toast-dot"></span>
        <span>{{ mode === 'after' ? 'Spatial AI Rebalanced: 53.4% variance reduced to 4.2% equal share across representatives!' : 'Unbalanced state: Severe disparity (611 doctors in Manhattan vs 35 in Suburban)!' }}</span>
      </div>
      <div class="preview-table-wrap">
        <div class="preview-table-hint"><span>Click any territory below to pop up full workload telemetry &rarr;</span></div>
        <table class="preview-table clickable-table">
          <thead><tr><th>Territory</th><th>Representative</th><th class="text-right">Doctors (HCPs)</th><th class="text-right">Workload Status</th><th class="text-right">Action</th></tr></thead>
          <tbody><tr *ngFor="let territory of territories" class="interactive-row"
            (click)="selectedTerritory = territory" [title]="'Click to view ' + territory.name + ' detailed profile'">
            <td><strong>{{ territory.name }}</strong></td><td class="muted">{{ territory.reps }}</td>
            <td class="text-right mono font-semibold">{{ state(territory).doctors }}</td>
            <td class="text-right"><span class="workload-tag" [class]="'workload-tag tag-' + state(territory).tone">{{ state(territory).status }}</span></td>
            <td class="text-right"><button type="button" class="table-inspect-btn" (click)="inspect($event, territory)">Inspect ↗</button></td>
          </tr></tbody>
        </table>
      </div>
      <div class="preview-card-footer">
        <span class="footer-stat">Target Share: <strong>~240 - 385 HCPs</strong> / representative</span>
        <span class="footer-stat">Spatial Variance: <strong>{{ mode === 'after' ? '4.2% (Optimal)' : '53.4% (Severe Gap)' }}</strong></span>
      </div>
      <div *ngIf="selectedTerritory as selected" class="territory-modal-backdrop" (click)="selectedTerritory = null">
        <div class="territory-modal-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-top-bar"><div><span class="modal-kicker">Territory Telemetry Inspector</span>
            <h3 class="modal-heading">{{ selected.name }}</h3><p class="modal-sub">{{ selected.role }} &bull; {{ selected.reps }}</p></div>
            <button class="modal-close-btn" (click)="selectedTerritory = null" aria-label="Close dialog">&times;</button></div>
          <div class="modal-body-grid">
            <div class="modal-card"><span class="card-micro-label">Current Alignment Mode</span>
              <div class="modal-metric-row"><span class="modal-big-num mono">{{ state(selected).doctors }}</span>
                <span class="workload-tag" [class]="'workload-tag tag-' + state(selected).tone">{{ state(selected).status }}</span></div>
              <p class="modal-note-text">{{ state(selected).note }}</p></div>
            <div class="modal-card"><span class="card-micro-label">Route &amp; Travel Optimization</span>
              <div class="modal-info-item"><span class="item-label">Drive Time:</span><span class="item-val font-semibold">{{ state(selected).driveTime }}</span></div>
              <div class="modal-info-item"><span class="item-label">Postal ZIP Codes:</span><span class="item-val mono">{{ selected.zipCodes.join(', ') }}</span></div>
              <div class="modal-info-item"><span class="item-label">Top Specialties:</span><span class="item-val">{{ selected.specialties }}</span></div>
              <div class="modal-info-item"><span class="item-label">Key Therapies:</span><span class="item-val font-semibold">{{ selected.topTherapy }}</span></div>
              <div class="modal-info-item"><span class="item-label">Sales Quota Target:</span><span class="item-val font-semibold text-emerald">{{ selected.annualQuota }}</span></div>
            </div>
          </div>
          <div class="modal-footer-actions"><button class="btn btn-brand btn-sm" (click)="selectedTerritory = null">Done Inspecting</button></div>
        </div>
      </div>
    </div>
  `,
})
export class HeroPreviewComponent {
  mode: 'before' | 'after' = 'after';
  selectedTerritory: PreviewTerritory | null = null;
  showToast = false;
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  readonly territories: PreviewTerritory[] = [
    {
      id: 'manhattan', name: 'Manhattan Metro', reps: 'Rahul Sharma', role: 'Senior Commercial Rep (REP-01)',
      before: { doctors: 611, status: 'Overloaded', tone: 'rose', driveTime: '42 min avg drive time', note: 'Severe physician overload leading to missed doctor calls and burnout risk.' },
      after: { doctors: 384, status: 'Balanced', tone: 'brand', driveTime: '12 min compact route', note: 'Equitably rebalanced with adjacent territories. Clean daily doctor call coverage.' },
      zipCodes: ['10001', '10002', '10003', '10010'], specialties: 'Cardiology (44%), Internal Medicine (32%), Endocrinology (24%)',
      topTherapy: 'Cardiozen 50mg & Glucara 25mg', annualQuota: '$1,480,000 (Target On Track)',
    },
    {
      id: 'queens', name: 'Queens Central', reps: 'Sarah Jenkins', role: 'Field Territory Executive (REP-03)',
      before: { doctors: 480, status: 'High Load', tone: 'amber', driveTime: '36 min avg drive time', note: 'Excessive doctor density in urban corridors causing scheduling bottlenecks.' },
      after: { doctors: 380, status: 'Balanced', tone: 'brand', driveTime: '14 min compact route', note: 'Optimal physician density aligned with regional sales velocity.' },
      zipCodes: ['11101', '11102', '11375'], specialties: 'Pulmonology (52%), Family Practice (28%), Oncology (20%)',
      topTherapy: 'Respira Inhaler & Immunexa 100mg', annualQuota: '$1,320,000 (Target On Track)',
    },
    {
      id: 'suburban', name: 'Suburban Periphery', reps: 'David Miller', role: 'Area Sales Specialist (REP-05)',
      before: { doctors: 35, status: 'Starved', tone: 'rose', driveTime: '68 min sparse highway driving', note: 'Severely starved physician count makes hitting sales quotas mathematically impossible.' },
      after: { doctors: 385, status: 'Balanced', tone: 'brand', driveTime: '16 min clustered drive route', note: 'Boundary expanded into adjacent medical parks for fair quota attainment.' },
      zipCodes: ['07001', '07002', '07030'], specialties: 'Primary Care (40%), Cardiology (35%), Endocrinology (25%)',
      topTherapy: 'Cardiozen 50mg & Respira Inhaler', annualQuota: '$1,390,000 (Target On Track)',
    },
  ];

  state(territory: PreviewTerritory): PreviewState {
    return territory[this.mode];
  }

  setMode(mode: 'before' | 'after'): void {
    this.mode = mode;
    this.showToast = true;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.showToast = false;
      this.changeDetector.detectChanges();
    }, 3200);
  }

  inspect(event: Event, territory: PreviewTerritory): void {
    event.stopPropagation();
    this.selectedTerritory = territory;
  }
}

@Component({
  selector: 'td-count-up',
  standalone: true,
  template: `{{ formatted }}`,
})
export class CountUpComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) value = 0;
  @Input() format: (value: number) => string = (value) => Math.round(value).toLocaleString('en-US');
  @Input() duration = 900;
  formatted = '0';
  private frame = 0;
  private shown = 0;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  ngOnChanges(_changes: SimpleChanges): void {
    cancelAnimationFrame(this.frame);
    this.animate();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
  }

  private animate(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.shown = this.value;
      this.formatted = this.format(this.value);
      return;
    }
    const from = this.shown;
    const start = performance.now();
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / this.duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.shown = from + (this.value - from) * eased;
      this.formatted = this.format(this.shown);
      this.changeDetector.detectChanges();
      if (progress < 1) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}

@Component({
  selector: 'td-workload-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card workload-card" aria-labelledby="workload-title">
      <div class="card-header"><div><h2 id="workload-title">Workload by Territory</h2>
        <p class="muted">Targeted doctors (HCPs) per territory. The dashed line marks an equal share.</p></div>
        <div class="card-actions"><ng-content select="[actions]" /></div></div>
      <ng-content select="[notice]" />
      <ul class="workload-list">
        <li *ngFor="let territory of territories; let i = index" class="workload-row" [style.--i]="i">
          <div class="workload-info"><span class="swatch" [style.background]="colors[i % colors.length]"></span><div>
            <div class="workload-name">{{ territory.terrName }}</div>
            <div class="workload-sub"><span class="mono">{{ territory.terrNbr }}</span><span class="dot"></span>
              <span class="avatar avatar-xs">{{ initials(territory.repName) }}</span>{{ territory.repName }}</div></div></div>
          <div class="bar-track" role="img" [attr.aria-label]="territory.doctorCount + ' doctors'">
            <div class="bar-fill" [style.width.%]="entered ? territory.doctorCount / maxDoctors * 100 : 0"
              [style.background]="colors[i % colors.length]"></div>
            <div class="bar-ideal" [style.left.%]="idealPerTerritory / maxDoctors * 100"></div></div>
          <div class="workload-stats"><span class="workload-count">{{ number(territory.doctorCount) }}</span>
            <span class="badge" [class]="'badge badge-' + statusTones[territory.status]">{{ statusLabels[territory.status] }}</span></div>
        </li>
      </ul>
    </section>
  `,
})
export class WorkloadCardComponent implements OnInit, OnDestroy {
  @Input() territories: Territory[] = [];
  @Input() idealPerTerritory = 0;
  entered = false;
  readonly colors = TERRITORY_COLORS;
  readonly statusLabels = STATUS_LABELS;
  readonly statusTones = STATUS_TONES;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  get maxDoctors(): number {
    return Math.max(1, ...this.territories.map((territory) => territory.doctorCount), this.idealPerTerritory * 1.2);
  }

  ngOnInit(): void {
    this.timer = setTimeout(() => {
      this.entered = true;
      this.changeDetector.detectChanges();
    }, 250);
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  initials = initials;
  number = number;
}

@Component({
  selector: 'td-weekly-products',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card" aria-labelledby="weekly-title">
      <div class="card-header"><div><h2 id="weekly-title">Weekly TRx by Product</h2>
        <p class="muted">Total prescriptions per week for each product.</p></div>
        <ul class="legend"><li *ngFor="let product of data.products; let i = index">
          <span class="swatch" [style.background]="drugColors[i % drugColors.length]"></span>{{ product.drugName }}</li></ul></div>
      <div class="column-chart" [style.gridTemplateColumns]="'repeat(' + data.weeks.length + ', minmax(0, 1fr))'"
        role="img" aria-label="Weekly TRx by product, stacked columns">
        <div *ngFor="let week of data.weeks; let w = index" class="column" [style.--i]="w">
          <span class="column-total">{{ number(totals[w]) }}</span>
          <div class="column-stack" [style.height.%]="totals[w] / maxTotal * 100">
            <div *ngFor="let product of reversedProducts" class="column-segment"
              [style.flex]="product.weeklyTrx[w]" [style.background]="drugColors[indexOf(product) % drugColors.length]"
              [title]="product.drugName + ', week of ' + weekLabel(week) + ': ' + number(product.weeklyTrx[w]) + ' TRx'"></div>
          </div><span class="column-label">{{ weekLabel(week) }}</span>
        </div>
      </div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Product</th><th class="num">Latest week</th>
        <th class="num">Week on week</th><th class="num">{{ data.weeks.length }}-week total</th></tr></thead>
        <tbody><tr *ngFor="let product of data.products; let i = index">
          <td><span class="swatch" [style.background]="drugColors[i % drugColors.length]"></span>{{ product.drugName }}</td>
          <td class="num">{{ number(latest(product)) }}</td><td class="num" [class.text-emerald]="change(product) >= 0"
            [class.text-rose]="change(product) < 0">{{ signedPercent(change(product)) }}</td>
          <td class="num">{{ number(product.totalTrx) }}</td></tr></tbody></table></div>
    </section>
  `,
})
export class WeeklyProductsComponent {
  @Input({ required: true }) data!: WeeklyProducts;
  readonly drugColors = DRUG_COLORS;

  get totals(): number[] {
    return this.data.weeks.map((_, week) => this.data.products.reduce((sum, product) => sum + (product.weeklyTrx[week] || 0), 0));
  }

  get maxTotal(): number {
    return Math.max(1, ...this.totals);
  }

  get reversedProducts(): ProductSeries[] {
    return [...this.data.products].reverse();
  }

  number = number;
  signedPercent = signedPercent;
  indexOf(product: ProductSeries): number {
    return this.data.products.indexOf(product);
  }
  weekLabel(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  latest(product: ProductSeries): number {
    return product.weeklyTrx.at(-1) || 0;
  }
  change(product: ProductSeries): number {
    const latest = this.latest(product);
    const previous = product.weeklyTrx.at(-2) || 0;
    return previous ? ((latest - previous) / previous) * 100 : 0;
  }
}
