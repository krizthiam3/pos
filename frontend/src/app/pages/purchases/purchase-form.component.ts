import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PurchaseService } from '../../services/purchase.service';
import { SupplierService } from '../../services/supplier.service';
import { ProductService } from '../../services/product.service';
import { Supplier } from '../../models/supplier.model';
import { Product } from '../../models/product.model';

interface PurchaseItemRow {
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

@Component({
  selector: 'app-purchase-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule],
  template: `
    <div class="page-header">
      <h2>Nueva Compra</h2>
      <p>Registra una compra a proveedor</p>
    </div>

    <div class="alert alert-danger" *ngIf="error">
      <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
    </div>

    <div class="row">
      <div class="col-lg-8">
        <div class="stat-card mb-4">
          <h5 class="fw-bold mb-3">Datos de la Compra</h5>
          <div class="row g-3 mb-4">
            <div class="col-md-6">
              <label class="form-label fw-semibold">Proveedor</label>
              <select class="form-select" [(ngModel)]="selectedSupplierId">
                <option value="">Seleccionar proveedor</option>
                <option *ngFor="let s of suppliers" [value]="s.id">{{ s.name }}</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Notas</label>
              <input type="text" class="form-control" [(ngModel)]="notes" placeholder="Notas opcionales">
            </div>
          </div>

          <h5 class="fw-bold mb-3">Agregar Productos</h5>
          <div class="row g-2 mb-3">
            <div class="col-md-5">
              <select class="form-select" [(ngModel)]="selectedProductId" (change)="onProductSelected()">
                <option value="">Seleccionar producto</option>
                <option *ngFor="let p of products" [value]="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div class="col-md-2">
              <input type="number" class="form-control" [(ngModel)]="newItemQty" placeholder="Cant." min="1">
            </div>
            <div class="col-md-3">
              <div class="input-group">
                <span class="input-group-text">$</span>
                <input type="number" class="form-control" [(ngModel)]="newItemPrice" placeholder="Precio" step="0.01" min="0">
              </div>
            </div>
            <div class="col-md-2">
              <button class="btn btn-primary w-100" (click)="addItem()" [disabled]="!selectedProductId || !newItemQty || !newItemPrice">
                <i class="bi bi-plus"></i> Agregar
              </button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th class="text-center">Cantidad</th>
                  <th class="text-end">P. Unitario</th>
                  <th class="text-end">Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let item of items; let i = index">
                  <td>{{ item.product_name }}</td>
                  <td class="text-center">{{ item.quantity }}</td>
                  <td class="text-end">\$ {{ item.unit_price | number:'1.2-2' }}</td>
                  <td class="text-end fw-semibold">\$ {{ item.subtotal | number:'1.2-2' }}</td>
                  <td class="text-center">
                    <button class="btn btn-sm btn-outline-danger" (click)="removeItem(i)">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
                <tr *ngIf="items.length === 0">
                  <td colspan="5" class="text-center text-muted py-3">Agrega productos a la compra</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="stat-card">
          <h5 class="fw-bold mb-3">Resumen</h5>
          <div class="d-flex justify-content-between mb-2">
            <span class="text-muted">Items:</span>
            <span class="fw-semibold">{{ items.length }}</span>
          </div>
          <div class="d-flex justify-content-between mb-2">
            <span class="text-muted">Unidades:</span>
            <span class="fw-semibold">{{ getTotalUnits() }}</span>
          </div>
          <hr>
          <div class="d-flex justify-content-between mb-3">
            <span class="fw-bold fs-5">Total:</span>
            <span class="fw-bold fs-5">\$ {{ getTotal() | number:'1.2-2' }}</span>
          </div>
          <button class="btn btn-primary w-100 py-2" (click)="submitPurchase()"
                  [disabled]="saving || items.length === 0 || !selectedSupplierId">
            <span *ngIf="saving" class="spinner-border spinner-border-sm me-1"></span>
            Registrar Compra
          </button>
          <a routerLink="/purchases" class="btn btn-outline-secondary w-100 mt-2">Cancelar</a>
        </div>
      </div>
    </div>
  `
})
export class PurchaseFormComponent implements OnInit {
  suppliers: Supplier[] = [];
  products: Product[] = [];
  items: PurchaseItemRow[] = [];
  selectedSupplierId = '';
  selectedProductId = '';
  newItemQty = 1;
  newItemPrice = 0;
  notes = '';
  saving = false;
  error = '';

  constructor(
    private purchaseService: PurchaseService,
    private supplierService: SupplierService,
    private productService: ProductService,
    private router: Router
  ) {}

  ngOnInit() {
    this.supplierService.getActive().subscribe({ next: (d) => this.suppliers = d });
    this.productService.getActive().subscribe({ next: (d) => this.products = d });
  }

  onProductSelected() {
    const product = this.products.find(p => p.id == +this.selectedProductId);
    if (product) {
      this.newItemPrice = product.purchase_price;
    }
  }

  addItem() {
    const product = this.products.find(p => p.id == +this.selectedProductId);
    if (!product) return;
    const existing = this.items.find(i => i.product_id === product.id);
    if (existing) {
      existing.quantity += this.newItemQty;
      existing.subtotal = existing.quantity * existing.unit_price;
    } else {
      this.items.push({
        product_id: product.id,
        product_name: product.name,
        quantity: this.newItemQty,
        unit_price: this.newItemPrice,
        subtotal: this.newItemQty * this.newItemPrice
      });
    }
    this.selectedProductId = '';
    this.newItemQty = 1;
    this.newItemPrice = 0;
  }

  removeItem(i: number) { this.items.splice(i, 1); }
  getTotalUnits() { return this.items.reduce((s, i) => s + i.quantity, 0); }
  getTotal() { return this.items.reduce((s, i) => s + i.subtotal, 0); }

  submitPurchase() {
    this.saving = true;
    this.error = '';
    this.purchaseService.create({
      supplier_id: +this.selectedSupplierId,
      notes: this.notes,
      items: this.items.map(i => ({ product_id: i.product_id, quantity: i.quantity, unit_price: i.unit_price }))
    }).subscribe({
      next: () => this.router.navigate(['/purchases']),
      error: (e) => { this.saving = false; this.error = e.error?.message || 'Error al registrar la compra'; }
    });
  }
}
