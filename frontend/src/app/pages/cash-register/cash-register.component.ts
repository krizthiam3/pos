import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { CashRegisterService, CashRegister, CashMovement } from '../../services/cash-register.service';

@Component({
  selector: 'app-cash-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="page-header">
      <h2>Caja Registradora</h2>
      <p>Control de apertura, cierre y movimientos de caja</p>
    </div>

    <div class="alert alert-danger" *ngIf="error">
      <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
    </div>
    <div class="alert alert-success" *ngIf="successMessage">
      <i class="bi bi-check-circle me-2"></i>{{ successMessage }}
    </div>

    <div class="row g-4">
      <!-- Status Card -->
      <div class="col-md-6">
        <div class="stat-card">
          <h5 class="fw-bold mb-3"><i class="bi bi-cash-stack me-2"></i>Estado de Caja</h5>

          <div *ngIf="loadingStatus" class="text-center py-3">
            <div class="spinner-border text-primary"></div>
          </div>

          <div *ngIf="!loadingStatus">
            <div class="d-flex align-items-center mb-3">
              <span class="badge fs-6 py-2 px-3" [class]="register?.status === 'open' ? 'bg-success' : 'bg-danger'">
                <i class="bi" [class]="register?.status === 'open' ? 'bi-unlock' : 'bi-lock'"></i>
                {{ register?.status === 'open' ? 'Caja Abierta' : 'Caja Cerrada' }}
              </span>
            </div>

            <div *ngIf="register?.status === 'open'">
              <div class="row g-3 mb-3">
                <div class="col-6">
                  <div class="text-muted" style="font-size: 0.8rem;">Monto Apertura</div>
                  <div class="fw-bold">\$ {{ register?.opening_amount | number:'1.2-2' }}</div>
                </div>
                <div class="col-6">
                  <div class="text-muted" style="font-size: 0.8rem;">Apertura</div>
                  <div class="fw-bold">{{ register?.opened_at | date:'dd/MM/yyyy HH:mm' }}</div>
                </div>
              </div>
            </div>

            <!-- Open register form -->
            <div *ngIf="register?.status !== 'open'" class="mt-3">
              <label class="form-label fw-semibold">Monto de Apertura</label>
              <div class="input-group mb-3">
                <span class="input-group-text">$</span>
                <input type="number" class="form-control" [(ngModel)]="openAmount" min="0" step="0.01">
              </div>
              <button class="btn btn-success w-100" (click)="openRegister()" [disabled]="processing">
                <span *ngIf="processing" class="spinner-border spinner-border-sm me-1"></span>
                <i class="bi bi-unlock me-1" *ngIf="!processing"></i> Abrir Caja
              </button>
            </div>

            <!-- Close register form -->
            <div *ngIf="register?.status === 'open'" class="mt-3">
              <label class="form-label fw-semibold">Monto de Cierre</label>
              <div class="input-group mb-2">
                <span class="input-group-text">$</span>
                <input type="number" class="form-control" [(ngModel)]="closeAmount" min="0" step="0.01">
              </div>
              <label class="form-label fw-semibold">Notas</label>
              <input type="text" class="form-control mb-3" [(ngModel)]="closeNotes" placeholder="Notas opcionales">
              <button class="btn btn-danger w-100" (click)="closeRegister()" [disabled]="processing">
                <span *ngIf="processing" class="spinner-border spinner-border-sm me-1"></span>
                <i class="bi bi-lock me-1" *ngIf="!processing"></i> Cerrar Caja
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Add Movement Card -->
      <div class="col-md-6">
        <div class="stat-card">
          <h5 class="fw-bold mb-3"><i class="bi bi-plus-circle me-2"></i>Registrar Movimiento</h5>
          <form [formGroup]="movementForm" (ngSubmit)="addMovement()">
            <div class="mb-3">
              <label class="form-label fw-semibold">Tipo</label>
              <div class="d-flex gap-2">
                <button type="button" class="btn flex-fill" (click)="movementForm.patchValue({ type: 'income' })"
                        [class]="movementForm.value.type === 'income' ? 'btn-success' : 'btn-outline-secondary'">
                  <i class="bi bi-arrow-down-circle me-1"></i> Ingreso
                </button>
                <button type="button" class="btn flex-fill" (click)="movementForm.patchValue({ type: 'expense' })"
                        [class]="movementForm.value.type === 'expense' ? 'btn-danger' : 'btn-outline-secondary'">
                  <i class="bi bi-arrow-up-circle me-1"></i> Egreso
                </button>
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Monto</label>
              <div class="input-group">
                <span class="input-group-text">$</span>
                <input type="number" class="form-control" formControlName="amount" min="0.01" step="0.01">
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Descripcion</label>
              <input type="text" class="form-control" formControlName="description" placeholder="Descripcion del movimiento">
            </div>
            <button type="submit" class="btn btn-primary w-100" [disabled]="movementForm.invalid || processingMovement">
              <span *ngIf="processingMovement" class="spinner-border spinner-border-sm me-1"></span>
              Registrar Movimiento
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- Movements Table -->
    <div class="mt-4">
      <div class="table-container">
        <div class="p-3 border-bottom">
          <h5 class="fw-bold mb-0">Movimientos de Caja</h5>
        </div>

        <div *ngIf="loadingMovements" class="loading-spinner">
          <div class="spinner-border text-primary"></div>
        </div>

        <div class="table-responsive" *ngIf="!loadingMovements">
          <table class="table table-hover">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th class="text-end">Monto</th>
                <th>Descripcion</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let m of movements">
                <td>{{ m.created_at | date:'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  <span class="badge" [class]="m.type === 'income' || m.type === 'ingreso' || m.type === 'sale' ? 'bg-success' : 'bg-danger'">
                    {{ m.type === 'sale' ? 'Venta' : (m.type === 'income' || m.type === 'ingreso' ? 'Ingreso' : 'Egreso') }}
                  </span>
                </td>
                <td class="text-end fw-semibold"
                    [class]="m.type === 'income' || m.type === 'ingreso' || m.type === 'sale' ? 'text-success' : 'text-danger'">
                  {{ m.type === 'income' || m.type === 'ingreso' || m.type === 'sale' ? '+' : '-' }}\$ {{ m.amount | number:'1.2-2' }}
                </td>
                <td>{{ m.description || '-' }}</td>
              </tr>
              <tr *ngIf="movements.length === 0">
                <td colspan="4" class="text-center text-muted py-4">No hay movimientos registrados</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class CashRegisterComponent implements OnInit {
  register: CashRegister | null = null;
  movements: CashMovement[] = [];
  movementForm: FormGroup;
  openAmount = 0;
  closeAmount = 0;
  closeNotes = '';
  loadingStatus = false;
  loadingMovements = false;
  processing = false;
  processingMovement = false;
  error = '';
  successMessage = '';

  constructor(
    private cashRegisterService: CashRegisterService,
    private fb: FormBuilder
  ) {
    this.movementForm = this.fb.group({
      type: ['income', Validators.required],
      amount: [0, [Validators.required, Validators.min(0.01)]],
      description: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.loadStatus();
    this.loadMovements();
  }

  loadStatus() {
    this.loadingStatus = true;
    this.cashRegisterService.getStatus().subscribe({
      next: (d: any) => {
        if (d?.is_open) {
          this.register = {
            ...d,
            id: d.register_id,
            status: 'open'
          } as any;
        } else {
          this.register = { status: 'closed' } as any;
        }
        this.loadingStatus = false;
      },
      error: () => { this.loadingStatus = false; }
    });
  }

  loadMovements() {
    this.loadingMovements = true;
    this.cashRegisterService.getMovements().subscribe({
      next: (d) => { this.movements = d; this.loadingMovements = false; },
      error: () => { this.loadingMovements = false; }
    });
  }

  openRegister() {
    this.processing = true;
    this.error = '';
    this.cashRegisterService.open(this.openAmount).subscribe({
      next: () => {
        this.processing = false;
        this.successMessage = 'Caja abierta exitosamente';
        setTimeout(() => this.successMessage = '', 3000);
        this.loadStatus();
        this.loadMovements();
      },
      error: (e) => { this.processing = false; this.error = e.error?.message || 'Error al abrir caja'; }
    });
  }

  closeRegister() {
    if (!confirm('Estas seguro de cerrar la caja?')) return;
    this.processing = true;
    this.error = '';
    this.cashRegisterService.close(this.closeAmount).subscribe({
      next: () => {
        this.processing = false;
        this.successMessage = 'Caja cerrada exitosamente';
        setTimeout(() => this.successMessage = '', 3000);
        this.loadStatus();
        this.loadMovements();
      },
      error: (e) => { this.processing = false; this.error = e.error?.message || 'Error al cerrar caja'; }
    });
  }

  addMovement() {
    if (this.movementForm.invalid) return;
    this.processingMovement = true;
    this.error = '';
    this.cashRegisterService.addMovement(this.movementForm.value).subscribe({
      next: () => {
        this.processingMovement = false;
        this.movementForm.patchValue({ amount: 0, description: '' });
        this.successMessage = 'Movimiento registrado';
        setTimeout(() => this.successMessage = '', 3000);
        this.loadMovements();
      },
      error: (e) => { this.processingMovement = false; this.error = e.error?.message || 'Error al registrar movimiento'; }
    });
  }
}
