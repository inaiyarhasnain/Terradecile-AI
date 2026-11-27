import { AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild } from '@angular/core';
import * as L from 'leaflet';
import { Territory, Zip } from '../api.service';
import { initials, number, TERRITORY_COLORS } from '../format.js';

interface GeoJsonFeatureCollection {
  features: GeoJSON.Feature<GeoJSON.Geometry, { zip: string }>[];
}

@Component({
  selector: 'td-territory-map',
  standalone: true,
  template: `<div #mapElement class="map-canvas" role="application" aria-label="Territory map"></div>`,
})
export class TerritoryMapComponent implements AfterViewInit, OnDestroy {
  @Input() zips: Zip[] = [];
  @Input() territories: Territory[] = [];
  @ViewChild('mapElement', { static: true }) mapElement!: ElementRef<HTMLDivElement>;
  private map?: L.Map;
  private layer?: L.LayerGroup;
  private boundaries: GeoJsonFeatureCollection | null = null;
  private fitted = false;

  async ngAfterViewInit(): Promise<void> {
    const map = L.map(this.mapElement.nativeElement, { zoomControl: true, scrollWheelZoom: true }).setView([40.72, -74], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    this.layer = L.layerGroup().addTo(map);
    this.map = map;
    const syncZoom = (): void => {
      this.mapElement.nativeElement.dataset['zoom'] = map.getZoom() >= 12 ? 'near' : 'far';
    };
    map.on('zoomend', syncZoom);
    syncZoom();
    try {
      const response = await fetch('/zip-boundaries.json');
      if (!response.ok) throw new Error(`Could not load ZIP boundaries (${response.status})`);
      this.boundaries = await response.json() as GeoJsonFeatureCollection;
      this.draw();
    } catch (error) {
      this.mapElement.nativeElement.setAttribute('aria-label', 'Territory map unavailable: ZIP boundaries could not be loaded');
      console.error('Failed to load territory map boundaries', error);
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = undefined;
    this.layer = undefined;
  }

  private draw(): void {
    if (!this.map || !this.layer || !this.boundaries) return;
    const map = this.map;
    const layer = this.layer;
    layer.clearLayers();
    const colorByTerritory: Record<string, string> = {};
    this.territories.forEach((territory, index) => {
      colorByTerritory[territory.terrNbr] = TERRITORY_COLORS[index % TERRITORY_COLORS.length];
    });
    const zipByCode = new Map(this.zips.map((zip) => [zip.zipCode, zip]));
    const maxDoctors = Math.max(1, ...this.zips.map((zip) => zip.doctorCount));
    const bounds = L.latLngBounds([]);

    this.boundaries.features.forEach((feature) => {
      const zip = zipByCode.get(feature.properties.zip);
      if (!zip) return;
      const color = colorByTerritory[zip.terrNbr] || '#94a3b8';
      const opacity = 0.3 + 0.4 * (zip.doctorCount / maxDoctors);
      const shape = L.geoJSON(feature, {
        style: { color, weight: 2, opacity: 0.95, fillColor: color, fillOpacity: opacity },
      });
      shape.eachLayer((polygon) => {
        polygon.on('mouseover', () => (polygon as L.Path).setStyle({ weight: 3.5, fillOpacity: 0.75 }));
        polygon.on('mouseout', () => (polygon as L.Path).setStyle({ weight: 2, fillOpacity: opacity }));
        polygon.bindPopup(this.popupHtml(zip, color), { className: 'dark-popup', minWidth: 230 });
      });
      shape.addTo(layer);
      bounds.extend(shape.getBounds());
    });

    this.zips.forEach((zip) => {
      const color = colorByTerritory[zip.terrNbr] || '#94a3b8';
      L.marker([zip.latitude, zip.longitude], {
        interactive: false,
        icon: L.divIcon({
          className: 'zip-label-wrap',
          html: `<div class="zip-label" style="--c:${color}"><b class="zip-count">${number(zip.doctorCount)}</b><strong>${this.escapeHtml(zip.zipCode)}</strong><span>${number(zip.doctorCount)} HCPs</span></div>`,
          iconSize: [0, 0],
        }),
      }).addTo(layer);
    });
    if (!this.fitted && bounds.isValid()) {
      map.fitBounds(bounds.pad(0.1));
      this.fitted = true;
    }
  }

  private popupHtml(zip: Zip, color: string): string {
    return `<div class="map-popup"><div class="popup-head"><span class="popup-zip">ZIP ${this.escapeHtml(zip.zipCode)}</span>
      <span class="popup-chip" style="border-color:${color};color:${color}">${this.escapeHtml(zip.terrNbr)}</span></div>
      <div class="popup-territory">${this.escapeHtml(zip.terrName)}</div><dl class="popup-grid">
      <dt>HCP doctors</dt><dd>${number(zip.doctorCount)}</dd><dt>Top drug</dt><dd>${this.escapeHtml(zip.topDrug)}</dd>
      <dt>Total TRx</dt><dd>${number(zip.trx)}</dd></dl><div class="popup-rep">
      <span class="popup-avatar">${this.escapeHtml(initials(zip.repName))}</span><span><span class="popup-rep-label">Assigned rep</span><br/>
      <strong>${this.escapeHtml(zip.repName)}</strong></span></div></div>`;
  }

  private escapeHtml(value: unknown): string {
    const entities: Record<string, string> = {
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    };
    return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character] || character);
  }
}
