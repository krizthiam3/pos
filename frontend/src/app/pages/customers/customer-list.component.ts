import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { CustomerService } from '../../services/customer.service';
import { Customer } from '../../models/customer.model';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="page-header d-flex justify-content-between align-items-start">
      <div>
        <h2>Clientes</h2>
        <p>Gestiona tu base de clientes</p>
      </div>
      <button class="btn btn-primary" (click)="openModal()">
        <i class="bi bi-plus-circle me-1"></i> Nuevo Cliente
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
          <input type="text" class="form-control" placeholder="Buscar cliente..."
                 [(ngModel)]="searchTerm" (input)="filterCustomers()">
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
              <th>Email</th>
              <th>Telefono</th>
              <th>Documento</th>
              <th class="text-center">Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let customer of filteredCustomers">
              <td class="fw-semibold">{{ customer.name }}</td>
              <td>{{ customer.email || '-' }}</td>
              <td>{{ customer.phone || '-' }}</td>
              <td>{{ customer.document_type }} {{ customer.document_number }}</td>
              <td class="text-center">
                <span class="badge" [class]="customer.is_active ? 'bg-success' : 'bg-secondary'">
                  {{ customer.is_active ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td class="text-center">
                <button class="btn btn-sm btn-outline-info me-1" (click)="viewHistory(customer)">
                  <i class="bi bi-clock-history"></i>
                </button>
                <button class="btn btn-sm btn-outline-primary" (click)="editCustomer(customer)">
                  <i class="bi bi-pencil"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredCustomers.length === 0 && !loading">
              <td colspan="6" class="text-center text-muted py-4">No se encontraron clientes</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Form Modal -->
    <div class="modal fade" [class.show]="showModal" [style.display]="showModal ? 'block' : 'none'" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editingCustomer ? 'Editar Cliente' : 'Nuevo Cliente' }}</h5>
            <button type="button" class="btn-close" (click)="closeModal()"></button>
          </div>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="modal-body">
              <div class="mb-3">
                <label class="form-label fw-semibold">Nombre</label>
                <input type="text" class="form-control" formControlName="name">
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
              <div class="row g-3 mb-3">
                <div class="col-md-4">
                  <label class="form-label fw-semibold">Tipo Doc.</label>
                  <select class="form-select" formControlName="document_type">
                    <option value="DNI">DNI</option>
                    <option value="RUC">RUC</option>
                    <option value="CE">CE</option>
                    <option value="CC">CC</option>
                    <option value="NIT">NIT</option>
                  </select>
                </div>
                <div class="col-md-8">
                  <label class="form-label fw-semibold">Nro. Documento</label>
                  <input type="text" class="form-control" formControlName="document_number">
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold">Direccion</label>
                <input type="text" class="form-control" formControlName="address">
              </div>
              <div class="form-check form-switch mb-3" *ngIf="editingCustomer">
                <input class="form-check-input" type="checkbox" formControlName="is_active" id="customerActive">
                <label class="form-check-label fw-semibold" for="customerActive">
                  {{ form.get('is_active')?.value ? 'Activo' : 'Inactivo' }}
                </label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="closeModal()">Cancelar</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving">
                <span *ngIf="saving" class="spinner-border spinner-border-sm me-1"></span>
                {{ editingCustomer ? 'Guardar' : 'Crear' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- History Modal -->
    <div class="modal fade" [class.show]="showHistoryModal" [style.display]="showHistoryModal ? 'block' : 'none'" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Historial de Compras - {{ selectedCustomer?.name }}</h5>
            <button type="button" class="btn-close" (click)="showHistoryModal = false"></button>
          </div>
          <div class="modal-body">
            <div *ngIf="historyLoading" class="text-center py-3">
              <div class="spinner-border text-primary"></div>
            </div>
            <div class="table-responsive" *ngIf="!historyLoading">
              <table class="table table-sm">
                <thead>
                  <tr><th>Fecha</th><th>Total</th><th>Metodo Pago</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let h of purchaseHistory">
                    <td>{{ h.date || h.created_at | date:'dd/MM/yyyy' }}</td>
                    <td>\$ {{ h.total | number:'1.2-2' }}</td>
                    <td>{{ h.payment_method }}</td>
                    <td>{{ h.status }}</td>
                  </tr>
                  <tr *ngIf="purchaseHistory.length === 0">
                    <td colspan="4" class="text-center text-muted">Sin historial</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" *ngIf="showModal || showHistoryModal"></div>
  `
})
export class CustomerListComponent implements OnInit {
  customers: Customer[] = [];
  filteredCustomers: Customer[] = [];
  form: FormGroup;
  searchTerm = '';
  showModal = false;
  showHistoryModal = false;
  editingCustomer: Customer | null = null;
  selectedCustomer: Customer | null = null;
  purchaseHistory: any[] = [];
  loading = false;
  saving = false;
  historyLoading = false;
  error = '';
  successMessage = '';

  constructor(private customerService: CustomerService, private fb: FormBuilder) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: [''],
      phone: [''],
      document_type: ['DNI'],
      document_number: [''],
      address: [''],
      is_active: [true]
    });
  }

  ngOnInit() { this.loadCustomers(); }

  loadCustomers() {
    this.loading = true;
    this.customerService.getAll().subscribe({
      next: (d) => { this.customers = d; this.filterCustomers(); this.loading = false; },
      error: () => { this.error = 'Error al cargar clientes'; this.loading = false; }
    });
  }

  filterCustomers() {
    if (!this.searchTerm) { this.filteredCustomers = [...this.customers]; return; }
    const t = this.searchTerm.toLowerCase();
    this.filteredCustomers = this.customers.filter(c =>
      c.name.toLowerCase().includes(t) || c.email?.toLowerCase().includes(t) || c.document_number?.includes(t)
    );
  }

  openModal() { this.editingCustomer = null; this.form.reset({ document_type: 'DNI', is_active: true }); this.showModal = true; }

  editCustomer(c: Customer) { this.editingCustomer = c; this.form.patchValue({ ...c, is_active: !!c.is_active }); this.showModal = true; }

  closeModal() { this.showModal = false; this.editingCustomer = null; }

  onSubmit() {
    if (this.form.invalid) return;
    this.saving = true;
    const data = { ...this.form.value, is_active: this.form.value.is_active ? 1 : 0 };
    const req = this.editingCustomer
      ? this.customerService.update(this.editingCustomer.id, data)
      : this.customerService.create(data);
    req.subscribe({
      next: () => {
        this.saving = false; this.closeModal();
        this.successMessage = this.editingCustomer ? 'Cliente actualizado' : 'Cliente creado';
        setTimeout(() => this.successMessage = '', 3000);
        this.loadCustomers();
      },
      error: (e) => { this.saving = false; this.error = e.error?.message || 'Error'; }
    });
  }

  viewHistory(c: Customer) {
    this.selectedCustomer = c;
    this.showHistoryModal = true;
    this.historyLoading = true;
    this.customerService.getPurchaseHistory(c.id).subscribe({
      next: (d) => { this.purchaseHistory = d; this.historyLoading = false; },
      error: () => { this.purchaseHistory = []; this.historyLoading = false; }
    });
  }
}
