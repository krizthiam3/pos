import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-container">
      <div class="login-card">
        <div class="text-center">
          <div class="login-logo">
            <i class="bi bi-shop"></i>
          </div>
          <h2>Sistema POS</h2>
          <p class="login-subtitle">Ingresa tus credenciales para continuar</p>
        </div>

        <div class="alert alert-danger" *ngIf="errorMessage">
          <i class="bi bi-exclamation-circle me-2"></i>{{ errorMessage }}
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="mb-3">
            <label class="form-label fw-semibold">Usuario</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-person"></i></span>
              <input type="text" class="form-control" formControlName="username"
                     placeholder="Ingresa tu usuario" [class.is-invalid]="submitted && f['username'].errors">
            </div>
            <div class="invalid-feedback d-block" *ngIf="submitted && f['username'].errors?.['required']">
              El usuario es requerido
            </div>
          </div>

          <div class="mb-4">
            <label class="form-label fw-semibold">Contrasena</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-lock"></i></span>
              <input type="password" class="form-control" formControlName="password"
                     placeholder="Ingresa tu contrasena" [class.is-invalid]="submitted && f['password'].errors">
            </div>
            <div class="invalid-feedback d-block" *ngIf="submitted && f['password'].errors?.['required']">
              La contrasena es requerida
            </div>
          </div>

          <button type="submit" class="btn btn-primary w-100 py-2 fw-semibold" [disabled]="loading">
            <span *ngIf="loading" class="spinner-border spinner-border-sm me-2"></span>
            {{ loading ? 'Ingresando...' : 'Iniciar Sesion' }}
          </button>
        </form>
      </div>
    </div>
  `
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  submitted = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });

    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  get f() { return this.loginForm.controls; }

  onSubmit() {
    this.submitted = true;
    this.errorMessage = '';

    if (this.loginForm.invalid) return;

    this.loading = true;
    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Error al iniciar sesion. Verifica tus credenciales.';
      }
    });
  }
}
