import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ApiService, BalanceResult, Summary, Territory, WeeklyProducts } from '../api.service';
import { AuthService, canBalance } from '../auth.service';
import { CountUpComponent, RevealComponent, WeeklyProductsComponent, WorkloadCardComponent } from '../components/shared.components';
import { imbalanceTone, number, percent, signedPercent } from '../format.js';

@Component({
  standalone: true,
  imports: [CommonModule, CountUpComponent, RevealComponent, WeeklyProductsComponent, WorkloadCardComponent],
  templateUrl: './dashboard.page.html',
})
export class DashboardPage implements OnInit {
  summary: Summary | null = null;
  territories: Territory[] = [];
  weekly: WeeklyProducts | null = null;
  error = '';
  loading = true;
  working = false;
  message: { tone: string; text: string } | null = null;

  constructor(
    readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    void this.load();
  }

  get editable(): boolean {
    return canBalance(this.auth.session());
  }

  get tone(): string {
    return imbalanceTone(this.summary?.imbalanceLabel || '');
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      const [summary, territories, weekly] = await Promise.all([
        this.api.summary(),
        this.api.territories(),
        this.api.weeklyProducts(),
      ]);
      this.summary = summary;
      this.territories = territories;
      this.weekly = weekly;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not load dashboard data.';
    } finally {
      this.loading = false;
      this.changeDetector.detectChanges();
    }
  }

  async runAction(action: () => Promise<BalanceResult>): Promise<void> {
    this.working = true;
    this.message = null;
    try {
      const result = await action();
      this.territories = result.territories;
      this.summary = await this.api.summary();
      this.message = { tone: 'emerald', text: result.message };
    } catch (error) {
      this.message = { tone: 'rose', text: error instanceof Error ? error.message : 'Could not update territory alignment.' };
    } finally {
      this.working = false;
      this.changeDetector.detectChanges();
    }
  }

  confirmAutoBalance(): void {
    if (window.confirm('Auto-balance territories by moving ZIP assignments?')) {
      void this.runAction(() => this.api.autoBalance());
    }
  }

  confirmRestore(): void {
    if (window.confirm('Restore the original territory and ZIP assignments?')) {
      void this.runAction(() => this.api.resetAlignment());
    }
  }

  number = number;
  percent = percent;
  signedPercent = signedPercent;
}
