import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { CategoryService } from '../../services/category.service';
import { Product, Category } from '../../models/product.model';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-header d-flex justify-content-between align-items-start">
      <div>
        <h2>Productos</h2>
        <p>Gestiona tu catalogo de productos</p>
      </div>
      <a routerLink="/products/new" class="btn btn-primary">
        <i class="bi bi-plus-circle me-1"></i> Nuevo Producto
      </a>
    </div>

    <div class="table-container">
      <div class="p-3 border-bottom d-flex gap-3 flex-wrap">
        <div class="search-box flex-grow-1">
          <i class="bi bi-search"></i>
          <input type="text" class="form-control" placeholder="Buscar producto..."
                 [(ngModel)]="searchTerm" (input)="filterProducts()">
        </div>
        <select class="form-select" style="width: 200px;" [(ngModel)]="selectedCategory" (change)="filterProducts()">
          <option value="">Todas las categorias</option>
          <option *ngFor="let cat of categories" [value]="cat.id">{{ cat.name }}</option>
        </select>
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
              <th>Nombre</th>
              <th>Categoria</th>
              <th class="text-end">P. Compra</th>
              <th class="text-end">P. Venta</th>
              <th class="text-center">Stock</th>
              <th>Codigo</th>
              <th class="text-center">Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of filteredProducts">
              <td class="fw-semibold">{{ product.name }}</td>
              <td>{{ product.category_name || '-' }}</td>
              <td class="text-end">\$ {{ product.purchase_price | number:'1.2-2' }}</td>
              <td class="text-end">\$ {{ product.sale_price | number:'1.2-2' }}</td>
              <td class="text-center">
                <span class="badge" [class]="getStockBadgeClass(product)">
                  {{ product.stock }}
                </span>
              </td>
              <td><code>{{ product.barcode || '-' }}</code></td>
              <td class="text-center">
                <span class="badge" [class]="product.status ? 'bg-success' : 'bg-secondary'">
                  {{ product.status ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td class="text-center">
                <a [routerLink]="['/products', product.id, 'edit']" class="btn btn-sm btn-outline-primary me-1">
                  <i class="bi bi-pencil"></i>
                </a>
                <button class="btn btn-sm" [class]="product.status ? 'btn-outline-danger' : 'btn-outline-success'"
                        (click)="toggleProductStatus(product)" [title]="product.status ? 'Desactivar' : 'Activar'">
                  <i class="bi" [class]="product.status ? 'bi-toggle-on' : 'bi-toggle-off'"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredProducts.length === 0 && !loading">
              <td colspan="8" class="text-center text-muted py-4">No se encontraron productos</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  categories: Category[] = [];
  searchTerm = '';
  selectedCategory = '';
  loading = false;
  error = '';

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService
  ) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.loading = true;
    this.productService.getAll().subscribe({
      next: (data) => {
        this.products = data;
        this.filterProducts();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar los productos';
        this.loading = false;
      }
    });

    this.categoryService.getAll().subscribe({
      next: (data) => this.categories = data,
      error: () => {}
    });
  }

  filterProducts() {
    let result = [...this.products];
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.barcode?.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term)
      );
    }
    if (this.selectedCategory) {
      result = result.filter(p => p.category_id == +this.selectedCategory);
    }
    this.filteredProducts = result;
  }

  getStockBadgeClass(product: Product): string {
    if (product.stock === 0) return 'badge-stock-out';
    if (product.stock <= product.stock_min) return 'badge-stock-low';
    return 'badge-stock-ok';
  }

  toggleProductStatus(product: Product) {
    const newStatus = product.status ? 0 : 1;
    const action = newStatus ? 'activar' : 'desactivar';
    if (!confirm(`${newStatus ? 'Activar' : 'Desactivar'} el producto "${product.name}"?`)) return;
    this.productService.toggleStatus(product.id, newStatus).subscribe({
      next: () => this.loadData(),
      error: () => { this.error = 'Error al ' + action + ' el producto'; }
    });
  }
}
