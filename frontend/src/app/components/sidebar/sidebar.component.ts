import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="sidebar" [class.show]="isOpen">
      <div class="sidebar-brand">
        <i class="bi bi-shop"></i>
        <h4>Sistema POS</h4>
        <button class="btn btn-link text-white ms-auto d-lg-none" (click)="closeSidebar()">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="sidebar-nav">
        <div class="nav-section-title">Principal</div>
        <a class="nav-link" routerLink="/dashboard" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-grid-1x2-fill"></i> Dashboard
        </a>
        <a class="nav-link" routerLink="/pos" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-cart-check-fill"></i> Punto de Venta
        </a>

        <div class="nav-section-title">Ventas</div>
        <a class="nav-link" routerLink="/sales" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-receipt"></i> Ventas
        </a>
        <a class="nav-link" routerLink="/customers" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-people-fill"></i> Clientes
        </a>

        <div class="nav-section-title">Inventario</div>
        <a class="nav-link" routerLink="/products" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-box-seam-fill"></i> Productos
        </a>
        <a class="nav-link" routerLink="/categories" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-tags-fill"></i> Categorias
        </a>
        <a class="nav-link" routerLink="/inventory" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-clipboard-data-fill"></i> Inventario
        </a>

        <div class="nav-section-title">Compras</div>
        <a class="nav-link" routerLink="/purchases" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-bag-fill"></i> Compras
        </a>
        <a class="nav-link" routerLink="/suppliers" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-truck"></i> Proveedores
        </a>

        <div class="nav-section-title">Caja</div>
        <a class="nav-link" routerLink="/cash-register" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-cash-stack"></i> Caja Registradora
        </a>
        <a class="nav-link" routerLink="/reports" routerLinkActive="active" (click)="closeSidebar()">
          <i class="bi bi-bar-chart-line-fill"></i> Reportes
        </a>
      </div>

      <div class="sidebar-footer">
        <div class="user-info">
          <div class="user-avatar">{{ getUserInitials() }}</div>
          <div>
            <div class="text-white fw-semibold" style="font-size: 0.85rem;">{{ getUser()?.name || 'Usuario' }}</div>
            <div style="font-size: 0.75rem; color: #94a3b8;">{{ getUser()?.role || 'admin' }}</div>
          </div>
        </div>
        <button class="btn btn-outline-light btn-sm w-100" (click)="onLogout()">
          <i class="bi bi-box-arrow-left me-2"></i>Cerrar Sesion
        </button>
      </div>
    </nav>
  `
})
export class SidebarComponent {
  @Output() sidebarToggle = new EventEmitter<boolean>();
  isOpen = true;

  constructor(private authService: AuthService, private router: Router) {}

  getUser() {
    return this.authService.getUser();
  }

  getUserInitials(): string {
    const user = this.authService.getUser();
    if (!user || !user.name) return 'U';
    return user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  closeSidebar() {
    if (window.innerWidth < 992) {
      this.isOpen = false;
      this.sidebarToggle.emit(false);
    }
  }

  toggle() {
    this.isOpen = !this.isOpen;
    this.sidebarToggle.emit(this.isOpen);
  }
}
