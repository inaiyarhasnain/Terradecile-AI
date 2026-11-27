import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, Rep, Territory } from '../api.service';
import { AuthService, canBalance } from '../auth.service';
import { RevealComponent } from '../components/shared.components';
import { initials, number } from '../format.js';

type SortKey = 'rank' | 'name' | 'terrName' | 'status' | 'nrx' | 'continueRx' | 'trx';
interface Column {
  key: SortKey;
  label: string;
  numeric?: boolean;
  hideOnMobile?: boolean;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RevealComponent],
  templateUrl: './field-force.page.html',
})
export class FieldForcePage implements OnInit {
  readonly columns: Column[] = [
    { key: 'rank', label: 'Rank', numeric: true },
    { key: 'name', label: 'Representative' },
    { key: 'terrName', label: 'Territory', hideOnMobile: true },
    { key: 'status', label: 'Status', hideOnMobile: true },
    { key: 'nrx', label: 'NRx', numeric: true },
    { key: 'continueRx', label: 'Continue Rx', numeric: true, hideOnMobile: true },
    { key: 'trx', label: 'Total TRx', numeric: true },
  ];
  reps: Rep[] = [];
  territories: Territory[] = [];
  selectedRepId = '';
  selectedTerrNbr = '';
  query = '';
  filterMode: 'ALL' | 'ACTIVE' = 'ALL';
  sort: { key: SortKey; direction: 'asc' | 'desc' } = { key: 'trx', direction: 'desc' };
  error = '';
  loading = true;
  savingAssignment = false;
  assignmentMessage: { tone: string; text: string } | null = null;

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      [this.reps, this.territories] = await Promise.all([
        this.api.leaderboard(),
        this.api.territories(),
      ]);
      this.selectedRepId ||= this.reps[0]?.repId ?? '';
      this.selectedTerrNbr ||= this.territories[0]?.terrNbr ?? '';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not load field force data.';
    } finally {
      this.loading = false;
      this.changeDetector.detectChanges();
    }
  }

  get canAssign(): boolean {
    return canBalance(this.auth.session());
  }

  get selectedRep(): Rep | undefined {
    return this.reps.find((rep) => rep.repId === this.selectedRepId);
  }

  get assignmentUnchanged(): boolean {
    return this.selectedRep?.terrNbr === this.selectedTerrNbr;
  }

  async assignRepresentative(): Promise<void> {
    const representative = this.selectedRep;
    const territory = this.territories.find((item) => item.terrNbr === this.selectedTerrNbr);
    if (!representative || !territory || this.savingAssignment || this.assignmentUnchanged) return;

    const confirmed = window.confirm(
      `Assign ${representative.name} to ${territory.terrName}? This updates the current roster mapping.`,
    );
    if (!confirmed) return;

    this.savingAssignment = true;
    this.assignmentMessage = null;
    try {
      const result = await this.api.assignRepresentative(representative.repId, territory.terrNbr);
      this.reps = await this.api.leaderboard();
      this.assignmentMessage = {
        tone: 'emerald',
        text: `${result.repName} is now assigned to ${result.territoryName}.`,
      };
    } catch (error) {
      this.assignmentMessage = {
        tone: 'rose',
        text: error instanceof Error ? error.message : 'Could not update the roster assignment.',
      };
    } finally {
      this.savingAssignment = false;
      this.changeDetector.detectChanges();
    }
  }

  get rows(): Rep[] {
    const needle = this.query.trim().toLowerCase();
    const filtered = this.reps.filter((rep) =>
      (!needle || [rep.name, rep.repId, rep.terrName, rep.terrNbr, rep.email].some((value) => value.toLowerCase().includes(needle))) &&
      (this.filterMode !== 'ACTIVE' || rep.status === 'ACTIVE')
    );
    const factor = this.sort.direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const left = a[this.sort.key];
      const right = b[this.sort.key];
      return (typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right))) * factor;
    });
  }

  get maxTrx(): number {
    return Math.max(1, ...this.reps.map((rep) => rep.trx));
  }

  isMe(rep: Rep): boolean {
    return rep.email.toLowerCase() === (this.auth.session()?.email || '').toLowerCase();
  }

  toggleSort(key: SortKey): void {
    this.sort = this.sort.key === key
      ? { key, direction: this.sort.direction === 'asc' ? 'desc' : 'asc' }
      : { key, direction: ['name', 'terrName', 'status'].includes(key) ? 'asc' : 'desc' };
  }

  initials = initials;
  number = number;
}
