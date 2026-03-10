import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventoryService, InventoryMovement } from '../../services/inventory.service';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Inventario</h2>
      <p>Movimientos de inventario</p>
    </div>

    <div class="table-container">
      <div class="p-3 border-bottom d-flex gap-3 flex-wrap align-items-end">
        <div>
          <label class="form-label small mb-1">Producto</label>
          <select class="form-select" style="width: 250px;" [(ngModel)]="selectedProductId" (change)="loadMovements()">
            <option value="">Todos los productos</option>
            <option *ngFor="let p of products" [value]="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div>
          <label class="form-label small mb-1">Desde</label>
          <input type="date" class="form-control" [(ngModel)]="dateFrom" (change)="loadMovements()">
        </div>
        <div>
          <label class="form-label small mb-1">Hasta</label>
          <input type="date" class="form-control" [(ngModel)]="dateTo" (change)="loadMovements()">
        </div>
        <button class="btn btn-outline-secondary" (click)="clearFilters()" *ngIf="dateFrom || dateTo">
          <i class="bi bi-x-circle me-1"></i>Limpiar
        </button>
      </div>

      <div *ngIf="loading" class="loading-spinner">
        <div class="spinner-border text-primary"></div>
      </div>

      <div class="alert alert-danger m-3" *ngIf="error">
        <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Producto</th>
              <th class="text-center">Tipo</th>
              <th class="text-center">Cantidad</th>
              <th>Referencia</th>
              <th>Notas</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let m of movements">
              <td>{{ m.date || m.created_at | date:'dd/MM/yyyy HH:mm' }}</td>
              <td class="fw-semibold">{{ m.product_name || 'Producto #' + m.product_id }}</td>
              <td class="text-center">
                <span class="badge" [class]="getTypeBadge(m.type)">{{ getTypeLabel(m.type) }}</span>
              </td>
              <td class="text-center fw-semibold" [class]="isEntry(m.type) ? 'text-success' : 'text-danger'">
                {{ isEntry(m.type) ? '+' : '-' }}{{ m.quantity }}
              </td>
              <td>{{ getReferenceLabel(m.reference_type) }} {{ m.reference_id ? '#' + m.reference_id : '' }}</td>
              <td>{{ m.notes || '-' }}</td>
            </tr>
            <tr *ngIf="movements.length === 0 && !loading">
              <td colspan="6" class="text-center text-muted py-4">No hay movimientos registrados</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class InventoryComponent implements OnInit {
  movements: InventoryMovement[] = [];
  products: Product[] = [];
  selectedProductId = '';
  dateFrom = '';
  dateTo = '';
  loading = false;
  error = '';

  constructor(
    private inventoryService: InventoryService,
    private productService: ProductService
  ) {}

  ngOnInit() {
    this.productService.getAll().subscribe({ next: (d) => this.products = d });
    this.loadMovements();
  }

  loadMovements() {
    this.loading = true;
    this.error = '';
    const productId = this.selectedProductId ? +this.selectedProductId : undefined;
    this.inventoryService.getMovements(productId, this.dateFrom || undefined, this.dateTo || undefined).subscribe({
      next: (d) => { this.movements = d; this.loading = false; },
      error: () => { this.error = 'Error al cargar movimientos'; this.loading = false; }
    });
  }

  clearFilters() {
    this.dateFrom = '';
    this.dateTo = '';
    this.loadMovements();
  }

  isEntry(type: string): boolean {
    return ['entrada', 'in', 'entry'].includes(type);
  }

  getTypeBadge(type: string): string {
    if (this.isEntry(type)) return 'bg-success';
    if (['salida', 'out', 'exit'].includes(type)) return 'bg-danger';
    return 'bg-warning';
  }

  getTypeLabel(type: string): string {
    if (this.isEntry(type)) return 'Entrada';
    if (['salida', 'out', 'exit'].includes(type)) return 'Salida';
    if (type === 'adjustment') return 'Ajuste';
    return type;
  }

  getReferenceLabel(ref: string): string {
    const labels: any = { sale: 'Venta', purchase: 'Compra' };
    return labels[ref] || ref;
  }
}
