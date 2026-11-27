import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ApiService, Territory, Zip } from '../api.service';
import { RevealComponent } from '../components/shared.components';
import { TerritoryMapComponent } from '../components/territory-map.component';
import { number, TERRITORY_COLORS } from '../format.js';

@Component({
  standalone: true,
  imports: [CommonModule, RevealComponent, TerritoryMapComponent],
  templateUrl: './map.page.html',
})
export class MapPage implements OnInit {
  zips: Zip[] = [];
  territories: Territory[] = [];
  error = '';
  loading = true;
  readonly territoryColors = TERRITORY_COLORS;

  constructor(private readonly api: ApiService, private readonly changeDetector: ChangeDetectorRef) {}

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      [this.zips, this.territories] = await Promise.all([this.api.zips(), this.api.territories()]);
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not load territory map data.';
    } finally {
      this.loading = false;
      this.changeDetector.detectChanges();
    }
  }

  number = number;
}
