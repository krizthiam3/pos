import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CategoryService } from '../../services/category.service';
import { SupplierService } from '../../services/supplier.service';
import { ProductImageService } from '../../services/product-image.service';
import { Category } from '../../models/product.model';
import { Supplier } from '../../models/supplier.model';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="page-header">
      <h2>{{ isEdit ? 'Editar Producto' : 'Nuevo Producto' }}</h2>
      <p>{{ isEdit ? 'Modifica la informacion del producto' : 'Agrega un nuevo producto al catalogo' }}</p>
    </div>

    <div class="row">
      <div class="col-lg-8">
        <div class="stat-card mb-4">
          <h5 class="fw-bold mb-3">Informacion del Producto</h5>

          <div class="alert alert-danger" *ngIf="error">
            <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="row g-3">
              <div class="col-md-8">
                <label class="form-label fw-semibold">Nombre</label>
                <input type="text" class="form-control" formControlName="name" placeholder="Nombre del producto">
              </div>
              <div class="col-md-4">
                <label class="form-label fw-semibold">Codigo de barras</label>
                <input type="text" class="form-control" formControlName="barcode" placeholder="Codigo">
              </div>
              <div class="col-12">
                <label class="form-label fw-semibold">Descripcion</label>
                <textarea class="form-control" formControlName="description" rows="2" placeholder="Descripcion del producto"></textarea>
              </div>
              <div class="col-md-6">
                <label class="form-label fw-semibold">Categoria</label>
                <select class="form-select" formControlName="category_id">
                  <option value="">Seleccionar categoria</option>
                  <option *ngFor="let cat of categories" [value]="cat.id">{{ cat.name }}</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label fw-semibold">Proveedor</label>
                <select class="form-select" formControlName="supplier_id">
                  <option value="">Seleccionar proveedor</option>
                  <option *ngFor="let sup of suppliers" [value]="sup.id">{{ sup.name }}</option>
                </select>
              </div>
              <div class="col-md-3">
                <label class="form-label fw-semibold">Precio Compra</label>
                <div class="input-group">
                  <span class="input-group-text">$</span>
                  <input type="number" class="form-control" formControlName="purchase_price" step="0.01" min="0">
                </div>
              </div>
              <div class="col-md-3">
                <label class="form-label fw-semibold">Precio Venta</label>
                <div class="input-group">
                  <span class="input-group-text">$</span>
                  <input type="number" class="form-control" formControlName="sale_price" step="0.01" min="0">
                </div>
              </div>
              <div class="col-md-2">
                <label class="form-label fw-semibold">IVA %</label>
                <div class="input-group">
                  <input type="number" class="form-control" formControlName="tax_rate" step="0.01" min="0" max="100">
                  <span class="input-group-text">%</span>
                </div>
              </div>
              <div class="col-md-2">
                <label class="form-label fw-semibold">Stock</label>
                <input type="number" class="form-control" formControlName="stock" min="0">
              </div>
              <div class="col-md-2">
                <label class="form-label fw-semibold">Stock Min</label>
                <input type="number" class="form-control" formControlName="stock_min" min="0">
              </div>
            </div>

            <div class="form-check form-switch mt-3" *ngIf="isEdit">
              <input class="form-check-input" type="checkbox" id="productStatus"
                     [checked]="form.get('status')?.value === 1"
                     (change)="form.patchValue({ status: $any($event.target).checked ? 1 : 0 })">
              <label class="form-check-label fw-semibold" for="productStatus">
                {{ form.get('status')?.value === 1 ? 'Activo' : 'Inactivo' }}
              </label>
            </div>

            <div class="mt-4 d-flex gap-2">
              <button type="submit" class="btn btn-primary" [disabled]="saving">
                <span *ngIf="saving" class="spinner-border spinner-border-sm me-1"></span>
                {{ isEdit ? 'Guardar Cambios' : 'Crear Producto' }}
              </button>
              <a routerLink="/products" class="btn btn-outline-secondary">Cancelar</a>
            </div>
          </form>
        </div>
      </div>

      <div class="col-lg-4" *ngIf="isEdit">
        <div class="stat-card">
          <h5 class="fw-bold mb-3">Imagenes</h5>
          <div class="mb-3">
            <input type="file" class="form-control" accept="image/*" (change)="onFileSelected($event)">
          </div>
          <div class="row g-2">
            <div class="col-6" *ngFor="let img of images">
              <div class="position-relative">
                <img [src]="img.image_url" class="img-fluid rounded" style="height: 100px; width: 100%; object-fit: cover;">
                <button class="btn btn-sm btn-danger position-absolute top-0 end-0 m-1" (click)="deleteImage(img.id)">
                  <i class="bi bi-x"></i>
                </button>
                <span *ngIf="img.is_primary" class="badge bg-primary position-absolute bottom-0 start-0 m-1">Principal</span>
              </div>
            </div>
          </div>
          <div *ngIf="images.length === 0" class="text-muted text-center py-3">
            <i class="bi bi-image" style="font-size: 2rem;"></i>
            <p class="mb-0 mt-1">Sin imagenes</p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProductFormComponent implements OnInit {
  form: FormGroup;
  isEdit = false;
  productId: number | null = null;
  categories: Category[] = [];
  suppliers: Supplier[] = [];
  images: any[] = [];
  saving = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private categoryService: CategoryService,
    private supplierService: SupplierService,
    private imageService: ProductImageService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      category_id: [''],
      supplier_id: [''],
      purchase_price: [0, [Validators.required, Validators.min(0)]],
      sale_price: [0, [Validators.required, Validators.min(0)]],
      tax_rate: [0],
      stock: [0, [Validators.required, Validators.min(0)]],
      stock_min: [0, [Validators.min(0)]],
      barcode: [''],
      status: [1]
    });
  }

  ngOnInit() {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.isEdit = true;
      this.productId = +id;
      // Al editar, cargar todos para mostrar el actual aunque esté inactivo
      this.categoryService.getAll().subscribe({ next: (d) => this.categories = d });
      this.supplierService.getAll().subscribe({ next: (d) => this.suppliers = d });
      this.productService.getById(this.productId).subscribe({
        next: (product: any) => {
          this.form.patchValue({
            ...product,
            category_id: product.category_id || '',
            supplier_id: product.supplier_id || '',
            status: product.status !== undefined ? product.status : 1
          });
          if (product.images) this.images = product.images;
        },
        error: () => this.error = 'Error al cargar el producto'
      });
      this.imageService.getByProduct(this.productId).subscribe({
        next: (imgs) => this.images = imgs,
        error: () => {}
      });
    } else {
      // Al crear, solo activos
      this.categoryService.getActive().subscribe({ next: (d) => this.categories = d });
      this.supplierService.getActive().subscribe({ next: (d) => this.suppliers = d });
    }
  }

  onSubmit() {
    if (this.form.invalid) return;
    this.saving = true;
    this.error = '';

    const data = this.form.value;
    if (data.category_id) data.category_id = +data.category_id;
    if (data.supplier_id) data.supplier_id = +data.supplier_id;

    const request = this.isEdit
      ? this.productService.update(this.productId!, data)
      : this.productService.create(data);

    request.subscribe({
      next: () => this.router.navigate(['/products']),
      error: (err) => {
        this.saving = false;
        this.error = err.error?.message || 'Error al guardar el producto';
      }
    });
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file && this.productId) {
      this.imageService.upload(this.productId, file, this.images.length === 0).subscribe({
        next: (img) => this.images.push(img),
        error: () => this.error = 'Error al subir la imagen'
      });
    }
  }

  deleteImage(id: number) {
    this.imageService.delete(id).subscribe({
      next: () => this.images = this.images.filter(i => i.id !== id),
      error: () => this.error = 'Error al eliminar la imagen'
    });
  }
}
