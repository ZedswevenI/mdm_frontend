import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Device } from '../models';
import { ConfirmService } from './confirm.service';
import { DeviceService } from './device.service';
import { DeviceStoreService } from './device-store.service';
import { ToastService } from './toast.service';

/** Deletes a device, warning first when the tablet is still managed. */
@Injectable({ providedIn: 'root' })
export class DeviceDeleteService {
  private devices = inject(DeviceService);
  private store = inject(DeviceStoreService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  async delete(device: Device, studentName?: string): Promise<boolean> {
    const ok = await firstValueFrom(this.confirm.confirm({
      title: 'Delete Device',
      message: `Remove ${device.deviceName} (${device.deviceId}) from the portal?` +
               (studentName ? ` It will be unassigned from ${studentName}.` : '') + ' Its history is kept.',
      confirmLabel: 'Delete',
      type: 'danger'
    }));
    return ok && this.send(device, false);
  }

  private async send(device: Device, force: boolean): Promise<boolean> {
    try {
      await firstValueFrom(this.devices.deleteDevice(device.deviceId, force));
      this.store.removeDevice(device.deviceId);
      this.toast.success('Device deleted');
      return true;
    } catch (e) {
      const error = (e as HttpErrorResponse).error;
      if (error?.code !== 'NOT_RELEASED') {
        this.toast.error(error?.message || 'Delete failed');
        return false;
      }
      const anyway = await firstValueFrom(this.confirm.confirm({
        title: 'Tablet is still managed',
        message: 'If you delete it now, the tablet stays restricted and can no longer be controlled from here. ' +
                 'Use Remove MDM or Factory Reset first. Only continue if the tablet is lost or destroyed.',
        confirmLabel: 'Delete anyway',
        type: 'danger'
      }));
      return anyway && this.send(device, true);
    }
  }
}
