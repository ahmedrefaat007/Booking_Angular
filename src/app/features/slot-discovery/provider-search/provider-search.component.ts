import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { ProviderCardComponent } from '../components/provider-card/provider-card.component';
import { Provider } from '../models/provider.model';
import { SlotDiscoveryStore } from '../slot-discovery.store';

@Component({
  selector: 'app-provider-search',
  standalone: true,
  imports: [ReactiveFormsModule, ProviderCardComponent, SpinnerComponent, RouterLink],
  templateUrl: './provider-search.component.html',
})
export class ProviderSearchComponent implements OnInit {
  readonly store   = inject(SlotDiscoveryStore);
  readonly #fb     = inject(FormBuilder);

  readonly SPECIALTIES = [
    'General Practice', 'Cardiology', 'Dermatology', 'Endocrinology',
    'Gastroenterology', 'Neurology', 'Obstetrics & Gynecology',
    'Oncology', 'Orthopedics', 'Psychiatry', 'Pulmonology', 'Urology',
  ];

  readonly form = this.#fb.group({
    specialty:          [''],
    city:               [''],
    name:               [''],
    locationType:       ['any'],
    acceptsNewPatients: [false],
  });

  ngOnInit(): void {
    // Load initial result set with default params
    this.store.search({ page: 1, pageSize: 12 });
  }

  onSearch(): void {
    const v = this.form.value;
    this.store.search({
      specialty:          v.specialty     || undefined,
      city:               v.city          || undefined,
      name:               v.name          || undefined,
      locationType:       (v.locationType as any) || 'any',
      acceptsNewPatients: v.acceptsNewPatients || undefined,
    });
  }

  onProviderSelected(provider: Provider): void {
    this.store.selectProvider(provider);
  }

  onLoadMore(): void {
    this.store.loadNextPage();
  }
}
