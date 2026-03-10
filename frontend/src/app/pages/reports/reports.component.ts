import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../services/report.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Reportes</h2>
      <p>Analisis y reportes del negocio</p>
    </div>

    <!-- Tabs -->
    <ul class="nav nav-tabs mb-4">
      <li class="nav-item">
        <a class="nav-link" [class.active]="activeTab === 'salesByDay'" (click)="setTab('salesByDay')" style="cursor:pointer;">
          <i class="bi bi-calendar-event me-1"></i> Ventas por Dia
        </a>
      </li>
      <li class="nav-item">
        <a class="nav-link" [class.active]="activeTab === 'salesByProduct'" (click)="setTab('salesByProduct')" style="cursor:pointer;">
          <i class="bi bi-box me-1"></i> Ventas por Producto
        </a>
      </li>
      <li class="nav-item">
        <a class="nav-link" [class.active]="activeTab === 'topProducts'" (click)="setTab('topProducts')" style="cursor:pointer;">
          <i class="bi bi-trophy me-1"></i> Top Productos
        </a>
      </li>
      <li class="nav-item">
        <a class="nav-link" [class.active]="activeTab === 'inventory'" (click)="setTab('inventory')" style="cursor:pointer;">
          <i class="bi bi-clipboard-data me-1"></i> Inventario
        </a>
      </li>
      <li class="nav-item">
        <a class="nav-link" [class.active]="activeTab === 'purchasesBySupplier'" (click)="setTab('purchasesBySupplier')" style="cursor:pointer;">
          <i class="bi bi-truck me-1"></i> Compras por Proveedor
        </a>
      </li>
    </ul>

    <!-- Date filters -->
    <div class="d-flex gap-3 mb-4 flex-wrap" *ngIf="activeTab !== 'inventory' && activeTab !== 'topProducts'">
      <div>
        <label class="form-label fw-semibold">Desde</label>
        <input type="date" class="form-control" [(ngModel)]="startDate">
      </div>
      <div>
        <label class="form-label fw-semibold">Hasta</label>
        <input type="date" class="form-control" [(ngModel)]="endDate">
      </div>
      <div class="d-flex align-items-end">
        <button class="btn btn-primary" (click)="loadReport()">
          <i class="bi bi-funnel me-1"></i> Filtrar
        </button>
      </div>
    </div>

    <div *ngIf="loading" class="loading-spinner">
      <div class="spinner-border text-primary"></div>
    </div>

    <!-- Sales by Day -->
    <div class="table-container" *ngIf="activeTab === 'salesByDay' && !loading">
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Fecha</th>
              <th class="text-center">Num. Ventas</th>
              <th class="text-end">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of reportData">
              <td>{{ row.date || row.day }}</td>
              <td class="text-center">{{ row.count || row.total_sales || 0 }}</td>
              <td class="text-end fw-semibold">\$ {{ (row.total || row.total_amount || 0) | number:'1.2-2' }}</td>
            </tr>
            <tr *ngIf="reportData.length === 0">
              <td colspan="3" class="text-center text-muted py-4">Sin datos para mostrar</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Sales by Product -->
    <div class="table-container" *ngIf="activeTab === 'salesByProduct' && !loading">
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Producto</th>
              <th class="text-center">Cantidad Vendida</th>
              <th class="text-end">Total Ventas</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of reportData">
              <td class="fw-semibold">{{ row.product_name || row.name }}</td>
              <td class="text-center">{{ row.quantity || row.total_quantity || 0 }}</td>
              <td class="text-end fw-semibold">\$ {{ (row.total || row.total_amount || 0) | number:'1.2-2' }}</td>
            </tr>
            <tr *ngIf="reportData.length === 0">
              <td colspan="3" class="text-center text-muted py-4">Sin datos para mostrar</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Top Products -->
    <div class="table-container" *ngIf="activeTab === 'topProducts' && !loading">
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th style="width: 50px;">#</th>
              <th>Producto</th>
              <th class="text-center">Cantidad Vendida</th>
              <th class="text-end">Ingresos</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of reportData; let i = index">
              <td>
                <span class="badge bg-primary rounded-pill">{{ i + 1 }}</span>
              </td>
              <td class="fw-semibold">{{ row.product_name || row.name }}</td>
              <td class="text-center">{{ row.quantity || row.total_quantity || 0 }}</td>
              <td class="text-end fw-semibold">\$ {{ (row.total || row.total_amount || row.revenue || 0) | number:'1.2-2' }}</td>
            </tr>
            <tr *ngIf="reportData.length === 0">
              <td colspan="4" class="text-center text-muted py-4">Sin datos para mostrar</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Inventory -->
    <div class="table-container" *ngIf="activeTab === 'inventory' && !loading">
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoria</th>
              <th class="text-center">Stock</th>
              <th class="text-center">Stock Min.</th>
              <th class="text-end">Valor Stock</th>
              <th class="text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of reportData">
              <td class="fw-semibold">{{ row.name || row.product_name }}</td>
              <td>{{ row.category_name || '-' }}</td>
              <td class="text-center">{{ row.stock || 0 }}</td>
              <td class="text-center">{{ row.stock_min || 0 }}</td>
              <td class="text-end">\$ {{ ((row.stock || 0) * (row.sale_price || row.purchase_price || 0)) | number:'1.2-2' }}</td>
              <td class="text-center">
                <span class="badge"
                      [class]="(row.stock || 0) === 0 ? 'badge-stock-out' : (row.stock || 0) <= (row.stock_min || 0) ? 'badge-stock-low' : 'badge-stock-ok'">
                  {{ (row.stock || 0) === 0 ? 'Sin stock' : (row.stock || 0) <= (row.stock_min || 0) ? 'Stock bajo' : 'OK' }}
                </span>
              </td>
            </tr>
            <tr *ngIf="reportData.length === 0">
              <td colspan="6" class="text-center text-muted py-4">Sin datos para mostrar</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Purchases by Supplier -->
    <div class="table-container" *ngIf="activeTab === 'purchasesBySupplier' && !loading">
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Proveedor</th>
              <th class="text-center">Num. Compras</th>
              <th class="text-end">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of reportData">
              <td class="fw-semibold">{{ row.supplier_name || row.name }}</td>
              <td class="text-center">{{ row.count || row.total_purchases || 0 }}</td>
              <td class="text-end fw-semibold">\$ {{ (row.total || row.total_amount || 0) | number:'1.2-2' }}</td>
            </tr>
            <tr *ngIf="reportData.length === 0">
              <td colspan="3" class="text-center text-muted py-4">Sin datos para mostrar</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class ReportsComponent implements OnInit {
  activeTab = 'salesByDay';
  reportData: any[] = [];
  startDate = '';
  endDate = '';
  loading = false;

  constructor(private reportService: ReportService) {}

  ngOnInit() {
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    this.startDate = thirtyDaysAgo.toISOString().split('T')[0];
    this.endDate = today.toISOString().split('T')[0];
    this.loadReport();
  }

  setTab(tab: string) {
    this.activeTab = tab;
    this.loadReport();
  }

  loadReport() {
    this.loading = true;
    this.reportData = [];
    let request;

    switch (this.activeTab) {
      case 'salesByDay':
        request = this.reportService.salesByDay(this.startDate, this.endDate);
        break;
      case 'salesByProduct':
        request = this.reportService.salesByProduct(this.startDate, this.endDate);
        break;
      case 'topProducts':
        request = this.reportService.topProducts(10);
        break;
      case 'inventory':
        request = this.reportService.inventory();
        break;
      case 'purchasesBySupplier':
        request = this.reportService.purchasesBySupplier(this.startDate, this.endDate);
        break;
      default:
        this.loading = false;
        return;
    }

    request.subscribe({
      next: (d) => { this.reportData = d; this.loading = false; },
      error: () => { this.reportData = []; this.loading = false; }
    });
  }
}
