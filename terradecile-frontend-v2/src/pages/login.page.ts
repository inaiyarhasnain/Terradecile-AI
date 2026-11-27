import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { LogoComponent, ThemeToggleComponent } from '../components/shared.components';

interface DemoAccount {
  email: string;
  title: string;
  roleTag: string;
  tone: string;
  note: string;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LogoComponent, ThemeToggleComponent],
  templateUrl: './login.page.html',
})
export class LoginPage {
  readonly demoAccounts: DemoAccount[] = [
    { email: 'admin@terradecile.ai', title: 'Commercial Director', roleTag: 'ADMIN', tone: 'coral', note: 'Full access: auto-balance and restore alignment' },
    { email: 'manager@terradecile.ai', title: 'Regional Manager', roleTag: 'MANAGER', tone: 'purple', note: 'Review and rebalance territory assignments' },
    { email: 'rahul.sharma@pharma.com', title: 'Sales Representative', roleTag: 'REP', tone: 'cyan', note: 'Read-only field force and doctor targeting view' },
  ];
  readonly demoPassword = 'password123';
  mode: 'signin' | 'signup';
  form = { fullName: '', email: '', password: '' };
  errors: Record<string, string> = {};
  serverError = '';
  busy = false;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef,
    route: ActivatedRoute,
  ) {
    this.mode = route.snapshot.queryParamMap.get('mode') === 'signup' ? 'signup' : 'signin';
    if (this.auth.isAuthenticated()) void this.router.navigateByUrl('/dashboard', { replaceUrl: true });
  }

  switchMode(mode: 'signin' | 'signup'): void {
    this.mode = mode;
    this.errors = {};
    this.serverError = '';
  }

  validate(): boolean {
    const errors: Record<string, string> = {};
    if (this.mode === 'signup' && this.form.fullName.trim().length < 2) errors['fullName'] = 'Enter your full name';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(this.form.email.trim())) errors['email'] = 'Enter a valid email address';
    if (this.mode === 'signup' && this.form.password.length < 8) errors['password'] = 'Use at least 8 characters';
    if (this.mode === 'signin' && !this.form.password) errors['password'] = 'Enter your password';
    this.errors = errors;
    return Object.keys(errors).length === 0;
  }

  async submit(): Promise<void> {
    if (this.busy || !this.validate()) return;
    this.busy = true;
    this.serverError = '';
    try {
      if (this.mode === 'signin') {
        await this.auth.signIn(this.form.email.trim(), this.form.password);
      } else {
        await this.auth.signUp(this.form.fullName.trim(), this.form.email.trim(), this.form.password, 'REP');
      }
      await this.router.navigateByUrl('/dashboard', { replaceUrl: true });
    } catch (error) {
      this.serverError = error instanceof Error ? error.message : 'Sign in failed. Please try again.';
    } finally {
      this.busy = false;
      this.changeDetector.detectChanges();
    }
  }

  async demoLogin(account: DemoAccount): Promise<void> {
    this.mode = 'signin';
    this.errors = {};
    this.form = { ...this.form, email: account.email, password: this.demoPassword };
    await this.submit();
  }
}
