import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/auth/login.component').then(m => m.LoginComponent) },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent), canActivate: [authGuard] },
  { path: 'products', loadComponent: () => import('./pages/products/product-list.component').then(m => m.ProductListComponent), canActivate: [authGuard] },
  { path: 'products/new', loadComponent: () => import('./pages/products/product-form.component').then(m => m.ProductFormComponent), canActivate: [authGuard] },
  { path: 'products/:id/edit', loadComponent: () => import('./pages/products/product-form.component').then(m => m.ProductFormComponent), canActivate: [authGuard] },
  { path: 'categories', loadComponent: () => import('./pages/categories/category-list.component').then(m => m.CategoryListComponent), canActivate: [authGuard] },
  { path: 'customers', loadComponent: () => import('./pages/customers/customer-list.component').then(m => m.CustomerListComponent), canActivate: [authGuard] },
  { path: 'suppliers', loadComponent: () => import('./pages/suppliers/supplier-list.component').then(m => m.SupplierListComponent), canActivate: [authGuard] },
  { path: 'purchases', loadComponent: () => import('./pages/purchases/purchase-list.component').then(m => m.PurchaseListComponent), canActivate: [authGuard] },
  { path: 'purchases/new', loadComponent: () => import('./pages/purchases/purchase-form.component').then(m => m.PurchaseFormComponent), canActivate: [authGuard] },
  { path: 'sales', loadComponent: () => import('./pages/sales/sale-list.component').then(m => m.SaleListComponent), canActivate: [authGuard] },
  { path: 'pos', loadComponent: () => import('./pages/pos/pos.component').then(m => m.PosComponent), canActivate: [authGuard] },
  { path: 'inventory', loadComponent: () => import('./pages/inventory/inventory.component').then(m => m.InventoryComponent), canActivate: [authGuard] },
  { path: 'cash-register', loadComponent: () => import('./pages/cash-register/cash-register.component').then(m => m.CashRegisterComponent), canActivate: [authGuard] },
  { path: 'reports', loadComponent: () => import('./pages/reports/reports.component').then(m => m.ReportsComponent), canActivate: [authGuard] },
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: '/dashboard' }
];
