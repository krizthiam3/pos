import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CategoryService } from '../../services/category.service';
import { Category } from '../../models/product.model';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="page-header d-flex justify-content-between align-items-start">
      <div>
        <h2>Categorias</h2>
        <p>Gestiona las categorias de productos</p>
      </div>
      <button class="btn btn-primary" (click)="openModal()">
        <i class="bi bi-plus-circle me-1"></i> Nueva Categoria
      </button>
    </div>

    <div class="alert alert-success" *ngIf="successMessage">
      <i class="bi bi-check-circle me-2"></i>{{ successMessage }}
    </div>

    <div class="alert alert-danger" *ngIf="error">
      <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
    </div>

    <div *ngIf="loading" class="loading-spinner">
      <div class="spinner-border text-primary"></div>
    </div>

    <div class="table-container" *ngIf="!loading">
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Descripcion</th>
              <th class="text-center">Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let cat of categories">
              <td>{{ cat.id }}</td>
              <td class="fw-semibold">{{ cat.name }}</td>
              <td>{{ cat.description || '-' }}</td>
              <td class="text-center">
                <span class="badge" [class]="cat.is_active ? 'bg-success' : 'bg-secondary'">
                  {{ cat.is_active ? 'Activa' : 'Inactiva' }}
                </span>
              </td>
              <td class="text-center">
                <button class="btn btn-sm btn-outline-primary" (click)="editCategory(cat)">
                  <i class="bi bi-pencil"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="categories.length === 0">
              <td colspan="5" class="text-center text-muted py-4">No hay categorias registradas</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    <div class="modal fade" [class.show]="showModal" [style.display]="showModal ? 'block' : 'none'" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editingCategory ? 'Editar Categoria' : 'Nueva Categoria' }}</h5>
            <button type="button" class="btn-close" (click)="closeModal()"></button>
          </div>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="modal-body">
              <div class="mb-3">
                <label class="form-label fw-semibold">Nombre</label>
                <input type="text" class="form-control" formControlName="name" placeholder="Nombre de la categoria">
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold">Descripcion</label>
                <textarea class="form-control" formControlName="description" rows="3" placeholder="Descripcion"></textarea>
              </div>
              <div class="form-check form-switch mb-3" *ngIf="editingCategory">
                <input class="form-check-input" type="checkbox" formControlName="is_active" id="categoryActive">
                <label class="form-check-label fw-semibold" for="categoryActive">
                  {{ form.get('is_active')?.value ? 'Activa' : 'Inactiva' }}
                </label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving">
                <span *ngIf="saving" class="spinner-border spinner-border-sm me-1"></span>
                {{ editingCategory ? 'Guardar Cambios' : 'Crear Categoria' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" *ngIf="showModal"></div>
  `
})
export class CategoryListComponent implements OnInit {
  categories: Category[] = [];
  form: FormGroup;
  showModal = false;
  editingCategory: Category | null = null;
  loading = false;
  saving = false;
  error = '';
  successMessage = '';

  constructor(private categoryService: CategoryService, private fb: FormBuilder) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      is_active: [true]
    });
  }

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.loading = true;
    this.categoryService.getAll().subscribe({
      next: (data) => { this.categories = data; this.loading = false; },
      error: () => { this.error = 'Error al cargar categorias'; this.loading = false; }
    });
  }

  openModal() {
    this.editingCategory = null;
    this.form.reset({ name: '', description: '', is_active: true });
    this.showModal = true;
  }

  editCategory(cat: Category) {
    this.editingCategory = cat;
    this.form.patchValue({ ...cat, is_active: !!cat.is_active });
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
    this.editingCategory = null;
  }

  onSubmit() {
    if (this.form.invalid) return;
    this.saving = true;
    this.error = '';

    const data = { ...this.form.value, is_active: this.form.value.is_active ? 1 : 0 };
    const request = this.editingCategory
      ? this.categoryService.update(this.editingCategory.id, data)
      : this.categoryService.create(data);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.closeModal();
        this.successMessage = this.editingCategory ? 'Categoria actualizada' : 'Categoria creada';
        setTimeout(() => this.successMessage = '', 3000);
        this.loadCategories();
      },
      error: (err) => {
        this.saving = false;
        this.error = err.error?.message || 'Error al guardar';
      }
    });
  }
}
