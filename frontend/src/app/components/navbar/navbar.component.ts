import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav class="top-navbar">
      <button class="btn btn-link text-dark p-0 me-3" (click)="toggleSidebar.emit()">
        <i class="bi bi-list" style="font-size: 1.4rem;"></i>
      </button>
      <div class="ms-auto d-flex align-items-center gap-3">
        <span class="text-muted" style="font-size: 0.85rem;">
          <i class="bi bi-person-circle me-1"></i>
          {{ getUser()?.name || 'Usuario' }}
        </span>
      </div>
    </nav>
  `
})
export class NavbarComponent {
  @Output() toggleSidebar = new EventEmitter<void>();

  constructor(private authService: AuthService) {}

  getUser() {
    return this.authService.getUser();
  }
}
