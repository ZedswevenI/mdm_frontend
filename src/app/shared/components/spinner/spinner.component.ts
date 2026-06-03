import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mdm-spinner-wrapper" [class.full-screen]="fullScreen">
      <div 
        class="spinner-border" 
        [class]="'text-' + color"
        [style.width.px]="diameter" 
        [style.height.px]="diameter" 
        role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      @if (message) {
        <span class="spinner-message">{{ message }}</span>
      }
    </div>
  `,
  styles: [`
    .mdm-spinner-wrapper {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    
    .mdm-spinner-wrapper.full-screen {
      position: fixed;
      top: 0; 
      left: 0; 
      right: 0; 
      bottom: 0;
      background: rgba(17, 24, 39, 0.4);
      backdrop-filter: blur(4px);
      z-index: 10090;
      flex-direction: column;
    }
    
    .spinner-message {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--text-secondary);
      font-family: 'DM Sans', sans-serif;
    }
  `]
})
export class SpinnerComponent {
  @Input() diameter = 24;
  @Input() message = '';
  @Input() color = 'primary';
  @Input() fullScreen = false;
}
