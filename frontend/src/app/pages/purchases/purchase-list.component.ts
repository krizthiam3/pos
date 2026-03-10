import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PurchaseService } from '../../services/purchase.service';
import { SupplierService } from '../../services/supplier.service';
import { Purchase } from '../../models/purchase.model';
import { Supplier } from '../../models/supplier.model';

@Component({
  selector: 'app-purchase-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="page-header d-flex justify-content-between align-items-start">
      <div>
        <h2>Compras</h2>
        <p>Historial de compras a proveedores</p>
      </div>
      <a routerLink="/purchases/new" class="btn btn-primary">
        <i class="bi bi-plus-circle me-1"></i> Nueva Compra
      </a>
    </div>

    <div *ngIf="loading" class="loading-spinner">
      <div class="spinner-border text-primary"></div>
    </div>

    <div class="alert alert-danger" *ngIf="error">
      <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
    </div>

    <div class="table-container" *ngIf="!loading">
      <div class="p-3 border-bottom d-flex gap-3 flex-wrap align-items-end">
        <div>
          <label class="form-label small mb-1">Proveedor</label>
          <select class="form-select" style="width: 250px;" [(ngModel)]="selectedSupplierId" (change)="loadPurchases()">
            <option value="">Todos</option>
            <option *ngFor="let s of suppliers" [value]="s.id">{{ s.name }}</option>
          </select>
        </div>
        <div>
          <label class="form-label small mb-1">Desde</label>
          <input type="date" class="form-control" [(ngModel)]="dateFrom" (change)="loadPurchases()">
        </div>
        <div>
          <label class="form-label small mb-1">Hasta</label>
          <input type="date" class="form-control" [(ngModel)]="dateTo" (change)="loadPurchases()">
        </div>
        <button class="btn btn-outline-secondary" (click)="clearFilters()" *ngIf="selectedSupplierId || dateFrom || dateTo">
          <i class="bi bi-x-circle me-1"></i>Limpiar
        </button>
      </div>
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>ID</th>
              <th>Fecha</th>
              <th>Proveedor</th>
              <th class="text-end">Total</th>
              <th class="text-center">Estado</th>
              <th>Notas</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let purchase of purchases">
              <td>#{{ purchase.id }}</td>
              <td>{{ purchase.date || purchase.created_at | date:'dd/MM/yyyy' }}</td>
              <td class="fw-semibold">{{ purchase.supplier_name || '-' }}</td>
              <td class="text-end fw-semibold">\$ {{ purchase.total | number:'1.2-2' }}</td>
              <td class="text-center">
                <span class="badge bg-success">{{ purchase.status || 'completada' }}</span>
              </td>
              <td>{{ purchase.notes || '-' }}</td>
            </tr>
            <tr *ngIf="purchases.length === 0">
              <td colspan="6" class="text-center text-muted py-4">No hay compras registradas</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class PurchaseListComponent implements OnInit {
  purchases: Purchase[] = [];
  suppliers: Supplier[] = [];
  selectedSupplierId = '';
  dateFrom = '';
  dateTo = '';
  loading = false;
  error = '';

  constructor(private purchaseService: PurchaseService, private supplierService: SupplierService) {}

  ngOnInit() {
    this.supplierService.getAll().subscribe({ next: (d) => this.suppliers = d });
    this.loadPurchases();
  }

  loadPurchases() {
    this.loading = true;
    const supplierId = this.selectedSupplierId ? +this.selectedSupplierId : undefined;
    this.purchaseService.getAll(supplierId, this.dateFrom || undefined, this.dateTo || undefined).subscribe({
      next: (d) => { this.purchases = d; this.loading = false; },
      error: () => { this.error = 'Error al cargar compras'; this.loading = false; }
    });
  }

  clearFilters() {
    this.selectedSupplierId = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.loadPurchases();
  }
}
