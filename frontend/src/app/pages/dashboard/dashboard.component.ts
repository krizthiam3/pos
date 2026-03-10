import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReportService } from '../../services/report.service';
import { ProductService } from '../../services/product.service';
import { SaleService } from '../../services/sale.service';
import { CashRegisterService } from '../../services/cash-register.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page-header">
      <h2>Dashboard</h2>
      <p>Resumen general del sistema</p>
    </div>

    <div class="row g-4 mb-4">
      <div class="col-md-6 col-xl-3">
        <div class="stat-card">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div class="stat-icon" style="background: #dbeafe; color: #3b82f6;">
              <i class="bi bi-currency-dollar"></i>
            </div>
          </div>
          <div class="stat-value">\$ {{ (todaySales || 0) | number:'1.2-2' }}</div>
          <div class="stat-label">Ventas de Hoy</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="stat-card">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div class="stat-icon" style="background: #dcfce7; color: #10b981;">
              <i class="bi bi-box-seam"></i>
            </div>
          </div>
          <div class="stat-value">{{ totalProducts }}</div>
          <div class="stat-label">Total Productos</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="stat-card">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div class="stat-icon" style="background: #fef3c7; color: #f59e0b;">
              <i class="bi bi-exclamation-triangle"></i>
            </div>
          </div>
          <div class="stat-value">{{ lowStockCount }}</div>
          <div class="stat-label">Stock Bajo</div>
        </div>
      </div>

      <div class="col-md-6 col-xl-3">
        <div class="stat-card">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <div class="stat-icon" [style.background]="cashRegisterOpen ? '#dcfce7' : '#fee2e2'"
                 [style.color]="cashRegisterOpen ? '#10b981' : '#ef4444'">
              <i class="bi bi-cash-stack"></i>
            </div>
          </div>
          <div class="stat-value">{{ cashRegisterOpen ? 'Abierta' : 'Cerrada' }}</div>
          <div class="stat-label">Caja Registradora</div>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-md-6">
        <div class="stat-card">
          <h5 class="fw-bold mb-3"><i class="bi bi-lightning-fill text-warning me-2"></i>Acciones Rapidas</h5>
          <div class="d-flex flex-wrap gap-2">
            <a routerLink="/pos" class="btn btn-primary">
              <i class="bi bi-cart-check me-1"></i> Punto de Venta
            </a>
            <a routerLink="/products/new" class="btn btn-outline-primary">
              <i class="bi bi-plus-circle me-1"></i> Nuevo Producto
            </a>
            <a routerLink="/purchases/new" class="btn btn-outline-primary">
              <i class="bi bi-bag-plus me-1"></i> Nueva Compra
            </a>
            <a routerLink="/reports" class="btn btn-outline-primary">
              <i class="bi bi-bar-chart me-1"></i> Ver Reportes
            </a>
          </div>
        </div>
      </div>

      <div class="col-md-6">
        <div class="stat-card">
          <h5 class="fw-bold mb-3"><i class="bi bi-exclamation-triangle-fill text-warning me-2"></i>Productos con Stock Bajo</h5>
          <div *ngIf="lowStockProducts.length === 0" class="text-muted">
            No hay productos con stock bajo
          </div>
          <div class="table-responsive" *ngIf="lowStockProducts.length > 0">
            <table class="table table-sm mb-0">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th class="text-center">Stock</th>
                  <th class="text-center">Minimo</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of lowStockProducts.slice(0, 5)">
                  <td>{{ p.name }}</td>
                  <td class="text-center">
                    <span class="badge" [class]="p.stock === 0 ? 'badge-stock-out' : 'badge-stock-low'">
                      {{ p.stock }}
                    </span>
                  </td>
                  <td class="text-center">{{ p.stock_min }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  todaySales = 0;
  totalProducts = 0;
  lowStockCount = 0;
  cashRegisterOpen = false;
  lowStockProducts: any[] = [];

  constructor(
    private productService: ProductService,
    private saleService: SaleService,
    private cashRegisterService: CashRegisterService
  ) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.productService.getAll().subscribe({
      next: (products) => {
        this.totalProducts = products.length;
        this.lowStockProducts = products.filter(p => p.stock <= p.stock_min);
        this.lowStockCount = this.lowStockProducts.length;
      },
      error: () => {}
    });

    const now = new Date();
    const today = now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
    this.saleService.getAll(today, today).subscribe({
      next: (sales) => {
        this.todaySales = sales
          .filter(s => s.status !== 'cancelled')
          .reduce((sum, s) => sum + (parseFloat(s.total as any) || 0), 0);
      },
      error: () => {}
    });

    this.cashRegisterService.getStatus().subscribe({
      next: (data: any) => {
        this.cashRegisterOpen = !!data?.is_open;
      },
      error: () => {}
    });
  }
}
