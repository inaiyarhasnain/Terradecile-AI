import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ApiService, SalesImportJob, SalesImportResult } from '../api.service';
import { AuthService, canBalance } from '../auth.service';

@Component({
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sales-imports.page.html',
})
export class SalesImportsPage implements OnInit {
  imports: SalesImportJob[] = [];
  result: SalesImportResult | null = null;
  selectedFile: File | null = null;
  error = '';
  loading = true;
  uploading = false;

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    void this.load();
  }

  get canImport(): boolean {
    return canBalance(this.auth.session());
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      this.imports = await this.api.salesImportHistory();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not load import history.';
    } finally {
      this.loading = false;
      this.changeDetector.detectChanges();
    }
  }

  selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
    this.result = null;
    this.error = '';
  }

  async upload(): Promise<void> {
    if (!this.selectedFile || this.uploading || !this.canImport) return;
    this.uploading = true;
    this.error = '';
    this.result = null;
    try {
      this.result = await this.api.uploadSalesCsv(this.selectedFile);
      await this.load();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not import the CSV file.';
    } finally {
      this.uploading = false;
      this.changeDetector.detectChanges();
    }
  }

  localDate(value: string): string {
    return new Date(value).toLocaleString();
  }
}
