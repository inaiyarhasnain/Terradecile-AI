import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

interface DemoProfile {
  id: string;
  tabLabel: string;
  doctor: { name: string; specialty: string; facility: string; zipCode: string; decile: string; decileNote: string };
  prescription: { brand: string; category: string; weeklyTrx: number; weeklyNrx: number; channel: string; status: string };
  routing: { algorithm: string; driveDistance: string; processingTime: string; auditModel: string };
  representative: { name: string; repId: string; territory: string; workload: string; quotaCredit: string; status: string };
  rebalancedRep: { name: string; repId: string; territory: string; workload: string; reason: string };
}

@Component({
  selector: 'td-rx-debugger',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="rx-flow-container">
      <div class="flow-preset-bar"><span class="flow-preset-label">Select Demo Prescriber:</span>
        <div class="flow-preset-buttons">
          <button *ngFor="let profile of profiles" class="flow-preset-btn"
            [class.active]="profile.id === selectedId" (click)="select(profile.id)">{{ profile.tabLabel }}</button>
        </div>
      </div>
      <div class="flow-pipeline-grid">
        <div class="flow-step-card"><div class="step-card-header"><span class="step-num">Step 1</span>
          <span class="step-badge badge-brand">Doctor &amp; Prescription</span></div>
          <div class="step-card-body"><h4 class="step-doctor-name">{{ active.doctor.name }}</h4>
            <p class="step-doctor-meta">{{ active.doctor.specialty }}</p><p class="step-doctor-clinic">{{ active.doctor.facility }}</p>
            <div class="step-pill-group"><span class="step-pill pill-decile">{{ active.doctor.decile }}</span>
              <span class="step-pill pill-neutral">{{ active.doctor.zipCode }}</span></div>
            <div class="step-rx-box"><div class="rx-brand-line"><span class="rx-pill-icon" aria-hidden="true">💊</span>
              <strong>{{ active.prescription.brand }}</strong></div><p class="rx-type">{{ active.prescription.category }}</p>
              <div class="rx-metrics-row"><div class="rx-metric-item"><span class="metric-k">Total (TRx)</span>
                <span class="metric-v mono">{{ active.prescription.weeklyTrx }} /wk</span></div>
                <div class="rx-metric-item"><span class="metric-k">New (NRx)</span>
                  <span class="metric-v mono text-emerald">{{ active.prescription.weeklyNrx }} /wk</span></div></div>
              <div class="rx-status-tag"><span class="status-dot status-dot-emerald"></span>{{ active.prescription.status }}</div>
            </div>
          </div>
        </div>
        <div class="flow-step-card step-center-card"><div class="step-card-header"><span class="step-num">Step 2</span>
          <span class="step-badge badge-sky">Spatial AI Attribution</span></div>
          <div class="step-card-body"><div class="spatial-indicator-circle"><svg width="28" height="28" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9" />
            <path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="3" fill="var(--brand)" /></svg></div>
            <h4 class="step-engine-title">{{ active.routing.algorithm }}</h4>
            <p class="step-engine-desc">Computes doctor-to-rep spatial proximity, clusters territory zip codes, and matches prescription volume with zero manual spreadsheet work.</p>
            <div class="engine-stats-list"><div class="engine-stat-row"><span class="stat-k">Drive Proximity:</span>
              <span class="stat-v font-semibold">{{ active.routing.driveDistance }}</span></div>
              <div class="engine-stat-row"><span class="stat-k">Attribution Latency:</span>
                <span class="stat-v mono font-semibold text-emerald">{{ active.routing.processingTime }}</span></div>
              <div class="engine-stat-row"><span class="stat-k">Historical Audit:</span>
                <span class="stat-v">{{ active.routing.auditModel }}</span></div></div>
            <div class="engine-rebalance-action"><button type="button" class="btn btn-sm"
              [class.btn-brand]="isRebalanced" [class.btn-outline]="!isRebalanced" (click)="isRebalanced = !isRebalanced">
              {{ isRebalanced ? '✓ Rebalanced Mode Active' : '⚡ Simulate Workload Rebalance' }}</button></div>
          </div>
        </div>
        <div class="flow-step-card"><div class="step-card-header"><span class="step-num">Step 3</span>
          <span class="step-badge badge-emerald">Field Force Assignment</span></div>
          <div class="step-card-body"><h4 class="step-rep-name">{{ isRebalanced ? active.rebalancedRep.name : active.representative.name }}</h4>
            <p class="step-rep-id">{{ isRebalanced ? active.rebalancedRep.repId : active.representative.repId }} &bull;
              {{ isRebalanced ? active.rebalancedRep.territory : active.representative.territory }}</p>
            <div class="rep-workload-card"><span class="card-micro-label">Territory Capacity</span>
              <div class="rep-workload-val mono font-semibold">{{ isRebalanced ? active.rebalancedRep.workload : active.representative.workload }}</div>
              <span class="workload-tag tag-brand">{{ isRebalanced ? 'Rebalanced Optimal' : active.representative.status }}</span></div>
            <div class="rep-quota-card"><span class="card-micro-label">Sales Incentive Credit</span>
              <div class="rep-quota-text font-semibold text-emerald">{{ active.representative.quotaCredit }}</div>
              <p class="rep-quota-sub">Automatically credited to the active representative based on prescription ZIP code and dispensing pharmacy date.</p></div>
            <div *ngIf="isRebalanced" class="rebalance-notice-box"><strong>Dynamic Rebalancing Note:</strong> {{ active.rebalancedRep.reason }}</div>
          </div>
        </div>
      </div>
      <div class="flow-developer-toggle"><button type="button" class="dev-toggle-link" (click)="showRawJson = !showRawJson">
        {{ showRawJson ? '▴ Hide Technical Payload' : '▾ Inspect Technical JSON Payload (For Developers)' }}</button>
        <div *ngIf="showRawJson" class="raw-json-viewer"><pre>{{ technicalPayload }}</pre></div>
      </div>
    </div>
  `,
})
export class RxDebuggerComponent {
  readonly profiles: DemoProfile[] = [
    {
      id: 'chen', tabLabel: 'Dr. Sarah Chen (Cardiology)',
      doctor: { name: 'Dr. Sarah Chen, MD', specialty: 'Cardiovascular Disease', facility: 'Manhattan Medical Pavilion', zipCode: '10001 (Manhattan Metro)', decile: 'Decile 10', decileNote: 'Top 10% High-Volume Prescriber in Metro Area' },
      prescription: { brand: 'Cardiozen 50mg', category: 'Oral Cardiovascular Agent', weeklyTrx: 348, weeklyNrx: 112, channel: 'Retail Pharmacy (72%) & Hospital (28%)', status: 'Electronic Claim Verified' },
      routing: { algorithm: 'Spatial K-Means Cluster Engine', driveDistance: '1.2 miles (Within Compact Patch)', processingTime: '12 ms (Real-Time Attribution)', auditModel: 'SCD Type 2 Effective Dating (Compliant)' },
      representative: { name: 'Rahul Sharma', repId: 'REP-01', territory: 'Manhattan Central (Patch 01)', workload: '384 Doctors (Optimal Workload Balanced)', quotaCredit: '+$14,200 Monthly Quota Credit Attributed', status: 'Balanced Coverage' },
      rebalancedRep: { name: 'David Miller', repId: 'REP-05', territory: 'Suburban Periphery (Patch 05)', workload: 'Equalized to 385 Doctors', reason: 'Workload balancing shift: prevented burnout on REP-01 by re-allocating border ZIP to REP-05.' },
    },
    {
      id: 'vance', tabLabel: 'Dr. Marcus Vance (Oncology)',
      doctor: { name: 'Dr. Marcus Vance, MD', specialty: 'Immunology & Oncology', facility: 'Brooklyn Heights Medical Center', zipCode: '11201 (Brooklyn North)', decile: 'Decile 10', decileNote: 'Tier 1 Priority Clinical Oncologist' },
      prescription: { brand: 'Immunexa 100mg', category: 'Targeted Biologic Therapy', weeklyTrx: 412, weeklyNrx: 146, channel: 'Institutional / Non-Retail Infusion Center', status: 'Specialty Pharmacy Dispensed' },
      routing: { algorithm: 'Spatial K-Means Cluster Engine', driveDistance: '0.8 miles (Core Cluster Node)', processingTime: '14 ms (Real-Time Attribution)', auditModel: 'SCD Type 2 Effective Dating (Compliant)' },
      representative: { name: 'Elena Rostova', repId: 'REP-02', territory: 'Brooklyn North (Patch 02)', workload: '385 Doctors (Optimal Workload Balanced)', quotaCredit: '+$18,900 Biologic Sales Credit', status: 'Balanced Coverage' },
      rebalancedRep: { name: 'Sarah Jenkins', repId: 'REP-03', territory: 'Queens Central (Patch 03)', workload: 'Equalized to 380 Doctors', reason: 'Cross-borough travel route streamlined to minimize bridge toll and transit time.' },
    },
    {
      id: 'rostova', tabLabel: 'Dr. Elena Rostova (Endocrinology)',
      doctor: { name: 'Dr. Elena Rostova, MD', specialty: 'Endocrinology & Metabolism', facility: 'Jersey City Health Center', zipCode: '07302 (Jersey City Waterfront)', decile: 'Decile 9', decileNote: 'Key Regional Diabetes & Thyroid Prescriber' },
      prescription: { brand: 'Glucara 25mg', category: 'Once-Daily Metabolic Regulator', weeklyTrx: 295, weeklyNrx: 94, channel: 'Retail Commercial Pharmacy (84%)', status: 'Electronic Claim Verified' },
      routing: { algorithm: 'Spatial K-Means Cluster Engine', driveDistance: '1.5 miles (Waterfront Cluster)', processingTime: '11 ms (Real-Time Attribution)', auditModel: 'SCD Type 2 Effective Dating (Compliant)' },
      representative: { name: 'Michael Chang', repId: 'REP-04', territory: 'Jersey City Waterfront (Patch 04)', workload: '382 Doctors (Optimal Workload Balanced)', quotaCredit: '+$11,800 Metabolic Line Credit', status: 'Balanced Coverage' },
      rebalancedRep: { name: 'Rahul Sharma', repId: 'REP-01', territory: 'Manhattan Central (Patch 01)', workload: 'Equalized to 384 Doctors', reason: 'Co-detailing partner aligned for regional clinical cross-coverage.' },
    },
  ];
  selectedId = 'chen';
  isRebalanced = false;
  showRawJson = false;

  get active(): DemoProfile {
    return this.profiles.find((profile) => profile.id === this.selectedId) || this.profiles[0];
  }

  get technicalPayload(): string {
    return JSON.stringify({
      header: { alg: 'GEO-KMEANS-256', typ: 'PRESCRIPTION-TELEMETRY', auditEngine: 'SCD-TYPE-2' },
      doctorClaim: {
        doctorName: this.active.doctor.name,
        specialty: this.active.doctor.specialty,
        facility: this.active.doctor.facility,
        zipCode: this.active.doctor.zipCode,
        decile: this.active.doctor.decile,
        product: this.active.prescription.brand,
        weeklyTrx: this.active.prescription.weeklyTrx,
        weeklyNrx: this.active.prescription.weeklyNrx,
      },
      attribution: {
        assignedRepresentative: this.isRebalanced ? this.active.rebalancedRep.name : this.active.representative.name,
        territory: this.isRebalanced ? this.active.rebalancedRep.territory : this.active.representative.territory,
        rebalancedState: this.isRebalanced,
        timestamp: new Date().toISOString(),
      },
    }, null, 2);
  }

  select(id: string): void {
    this.selectedId = id;
    this.isRebalanced = false;
  }
}
