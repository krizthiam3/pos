import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { SupplierService } from '../../services/supplier.service';
import { Supplier } from '../../models/supplier.model';

@Component({
  selector: 'app-supplier-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="page-header d-flex justify-content-between align-items-start">
      <div>
        <h2>Proveedores</h2>
        <p>Gestiona tus proveedores</p>
      </div>
      <button class="btn btn-primary" (click)="openModal()">
        <i class="bi bi-plus-circle me-1"></i> Nuevo Proveedor
      </button>
    </div>

    <div class="alert alert-success" *ngIf="successMessage">
      <i class="bi bi-check-circle me-2"></i>{{ successMessage }}
    </div>
    <div class="alert alert-danger" *ngIf="error">
      <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
    </div>

    <div class="table-container">
      <div class="p-3 border-bottom">
        <div class="search-box">
          <i class="bi bi-search"></i>
          <input type="text" class="form-control" placeholder="Buscar proveedor..."
                 [(ngModel)]="searchTerm" (input)="filterSuppliers()">
        </div>
      </div>

      <div *ngIf="loading" class="loading-spinner">
        <div class="spinner-border text-primary"></div>
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Contacto</th>
              <th>Email</th>
              <th>Telefono</th>
              <th class="text-center">Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let sup of filteredSuppliers">
              <td class="fw-semibold">{{ sup.name }}</td>
              <td>{{ sup.contact_name || '-' }}</td>
              <td>{{ sup.email || '-' }}</td>
              <td>{{ sup.phone || '-' }}</td>
              <td class="text-center">
                <span class="badge" [class]="sup.is_active ? 'bg-success' : 'bg-secondary'">
                  {{ sup.is_active ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td class="text-center">
                <button class="btn btn-sm btn-outline-primary" (click)="editSupplier(sup)">
                  <i class="bi bi-pencil"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredSuppliers.length === 0 && !loading">
              <td colspan="6" class="text-center text-muted py-4">No se encontraron proveedores</td>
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
            <h5 class="modal-title fw-bold">{{ editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor' }}</h5>
            <button type="button" class="btn-close" (click)="closeModal()"></button>
          </div>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="modal-body">
              <div class="mb-3">
                <label class="form-label fw-semibold">Nombre Empresa</label>
                <input type="text" class="form-control" formControlName="name">
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold">Nombre Contacto</label>
                <input type="text" class="form-control" formControlName="contact_name">
              </div>
              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label class="form-label fw-semibold">Email</label>
                  <input type="email" class="form-control" formControlName="email">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-semibold">Telefono</label>
                  <input type="text" class="form-control" formControlName="phone">
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold">Direccion</label>
                <input type="text" class="form-control" formControlName="address">
              </div>
              <div class="form-check form-switch mb-3" *ngIf="editingSupplier">
                <input class="form-check-input" type="checkbox" formControlName="is_active" id="supplierActive">
                <label class="form-check-label fw-semibold" for="supplierActive">
                  {{ form.get('is_active')?.value ? 'Activo' : 'Inactivo' }}
                </label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving">
                <span *ngIf="saving" class="spinner-border spinner-border-sm me-1"></span>
                {{ editingSupplier ? 'Guardar' : 'Crear' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" *ngIf="showModal"></div>
  `
})
export class SupplierListComponent implements OnInit {
  suppliers: Supplier[] = [];
  filteredSuppliers: Supplier[] = [];
  form: FormGroup;
  searchTerm = '';
  showModal = false;
  editingSupplier: Supplier | null = null;
  loading = false;
  saving = false;
  error = '';
  successMessage = '';

  constructor(private supplierService: SupplierService, private fb: FormBuilder) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      contact_name: [''],
      email: [''],
      phone: [''],
      address: [''],
      is_active: [true]
    });
  }

  ngOnInit() { this.loadSuppliers(); }

  loadSuppliers() {
    this.loading = true;
    this.supplierService.getAll().subscribe({
      next: (d) => { this.suppliers = d; this.filterSuppliers(); this.loading = false; },
      error: () => { this.error = 'Error al cargar proveedores'; this.loading = false; }
    });
  }

  filterSuppliers() {
    if (!this.searchTerm) { this.filteredSuppliers = [...this.suppliers]; return; }
    const t = this.searchTerm.toLowerCase();
    this.filteredSuppliers = this.suppliers.filter(s =>
      s.name.toLowerCase().includes(t) || s.contact_name?.toLowerCase().includes(t)
    );
  }

  openModal() { this.editingSupplier = null; this.form.reset({ is_active: true }); this.showModal = true; }
  editSupplier(s: Supplier) { this.editingSupplier = s; this.form.patchValue({ ...s, is_active: !!s.is_active }); this.showModal = true; }
  closeModal() { this.showModal = false; this.editingSupplier = null; }

  onSubmit() {
    if (this.form.invalid) return;
    this.saving = true;
    const data = { ...this.form.value, is_active: this.form.value.is_active ? 1 : 0 };
    const req = this.editingSupplier
      ? this.supplierService.update(this.editingSupplier.id, data)
      : this.supplierService.create(data);
    req.subscribe({
      next: () => {
        this.saving = false; this.closeModal();
        this.successMessage = this.editingSupplier ? 'Proveedor actualizado' : 'Proveedor creado';
        setTimeout(() => this.successMessage = '', 3000);
        this.loadSuppliers();
      },
      error: (e) => { this.saving = false; this.error = e.error?.message || 'Error'; }
    });
  }
}
