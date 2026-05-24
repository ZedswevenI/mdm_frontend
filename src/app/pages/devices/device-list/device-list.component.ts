import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DeviceService } from '../../../core/services/device.service';
import { Device } from '../../../core/models';

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule],
  templateUrl: './device-list.component.html',
  styleUrl: './device-list.component.scss',
})
export class DeviceListComponent implements OnInit {
  private deviceService = inject(DeviceService);

  devices      = signal<Device[]>([]);
  loading      = signal(true);
  search       = '';
  statusFilter = 'all';

  filtered = computed(() => {
    const s = this.search.toLowerCase();
    return this.devices().filter(d => {
      const matchSearch = !s || d.deviceName.toLowerCase().includes(s) || d.model.toLowerCase().includes(s) || d.deviceId.toLowerCase().includes(s);
      const matchStatus = this.statusFilter === 'all' || (this.statusFilter === 'online' && d.connected) || (this.statusFilter === 'offline' && !d.connected);
      return matchSearch && matchStatus;
    });
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.deviceService.getDevices().subscribe({
      next: (res) => { if (res.success && res.data) this.devices.set(res.data.devices); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }
}
