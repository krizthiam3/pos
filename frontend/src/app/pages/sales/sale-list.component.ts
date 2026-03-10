import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SaleService } from '../../services/sale.service';
import { Sale } from '../../models/sale.model';

@Component({
  selector: 'app-sale-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-header d-flex justify-content-between align-items-start">
      <div>
        <h2>Ventas</h2>
        <p>Historial de ventas realizadas</p>
      </div>
      <a routerLink="/pos" class="btn btn-primary">
        <i class="bi bi-cart-check me-1"></i> Ir al POS
      </a>
    </div>

    <div *ngIf="loading" class="text-center py-5">
      <div class="spinner-border text-primary"></div>
    </div>

    <div class="alert alert-danger" *ngIf="error">
      <i class="bi bi-exclamation-circle me-2"></i>{{ error }}
    </div>
    <div class="alert alert-success" *ngIf="successMsg">
      <i class="bi bi-check-circle me-2"></i>{{ successMsg }}
    </div>

    <div class="table-container" *ngIf="!loading">
      <div class="p-3 border-bottom d-flex gap-3 flex-wrap align-items-end">
        <div>
          <label class="form-label small mb-1">Factura</label>
          <input type="text" class="form-control" style="width: 180px;" [(ngModel)]="filterInvoice" placeholder="Buscar factura...">
        </div>
        <div>
          <label class="form-label small mb-1">Metodo de Pago</label>
          <select class="form-select" style="width: 160px;" [(ngModel)]="filterPayment">
            <option value="">Todos</option>
            <option value="cash">Efectivo</option>
            <option value="card">Tarjeta</option>
            <option value="transfer">Transferencia</option>
          </select>
        </div>
        <div>
          <label class="form-label small mb-1">Desde</label>
          <input type="date" class="form-control" [(ngModel)]="dateFrom" (change)="loadSales()">
        </div>
        <div>
          <label class="form-label small mb-1">Hasta</label>
          <input type="date" class="form-control" [(ngModel)]="dateTo" (change)="loadSales()">
        </div>
        <button class="btn btn-outline-secondary" (click)="clearFilters()" *ngIf="dateFrom || dateTo || filterInvoice || filterPayment">
          <i class="bi bi-x-circle me-1"></i>Limpiar
        </button>
      </div>
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Factura</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th class="text-end">Total</th>
              <th>Metodo Pago</th>
              <th class="text-center">Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let sale of filteredSales" [class.table-danger]="sale.status === 'cancelled'">
              <td><strong>{{ sale.invoice_number || '#' + sale.id }}</strong></td>
              <td>{{ sale.created_at | date:'dd/MM/yyyy HH:mm' }}</td>
              <td>{{ sale.customer_name || 'Consumidor Final' }}</td>
              <td class="text-end fw-semibold">\$ {{ sale.total | number:'1.2-2' }}</td>
              <td>
                <span class="badge bg-light text-dark">
                  <i class="bi" [class]="getPaymentIcon(sale.payment_method)"></i>
                  {{ getPaymentLabel(sale.payment_method) }}
                </span>
              </td>
              <td class="text-center">
                <span class="badge" [class]="sale.status === 'cancelled' ? 'bg-danger' : 'bg-success'">
                  {{ sale.status === 'cancelled' ? 'Anulada' : 'Completada' }}
                </span>
              </td>
              <td class="text-center">
                <button class="btn btn-sm btn-outline-primary me-1" (click)="viewDetails(sale)" title="Ver detalle">
                  <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-secondary me-1" (click)="viewReceipt(sale)" title="Ver tirilla">
                  <i class="bi bi-receipt"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" (click)="cancelSale(sale)"
                        *ngIf="sale.status !== 'cancelled'" title="Anular venta">
                  <i class="bi bi-x-circle"></i>
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredSales.length === 0">
              <td colspan="7" class="text-center text-muted py-4">No hay ventas registradas</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Detail Modal -->
    <div class="modal fade" [class.show]="showDetailModal" [style.display]="showDetailModal ? 'block' : 'none'" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Detalle Venta {{ selectedSale?.invoice_number || '#' + selectedSale?.id }}</h5>
            <button type="button" class="btn-close" (click)="showDetailModal = false"></button>
          </div>
          <div class="modal-body" *ngIf="selectedSale">
            <div class="row mb-3">
              <div class="col-md-3"><strong>Factura:</strong> {{ selectedSale.invoice_number }}</div>
              <div class="col-md-3"><strong>Cliente:</strong> {{ selectedSale.customer_name || 'Consumidor Final' }}</div>
              <div class="col-md-3"><strong>Metodo:</strong> {{ getPaymentLabel(selectedSale.payment_method) }}</div>
              <div class="col-md-3">
                <strong>Estado:</strong>
                <span class="badge ms-1" [class]="selectedSale.status === 'cancelled' ? 'bg-danger' : 'bg-success'">
                  {{ selectedSale.status === 'cancelled' ? 'Anulada' : 'Completada' }}
                </span>
              </div>
            </div>
            <div class="table-responsive">
              <table class="table table-sm">
                <thead>
                  <tr><th>Producto</th><th class="text-center">Cant.</th><th class="text-end">P.Unit.</th><th class="text-end">Subtotal</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of selectedSale.details || selectedSale.items">
                    <td>{{ item.product_name }}</td>
                    <td class="text-center">{{ item.quantity }}</td>
                    <td class="text-end">\$ {{ item.unit_price | number:'1.2-2' }}</td>
                    <td class="text-end">\$ {{ item.subtotal | number:'1.2-2' }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr *ngIf="selectedSale.tax > 0">
                    <td colspan="3" class="text-end">IVA:</td>
                    <td class="text-end">\$ {{ selectedSale.tax | number:'1.2-2' }}</td>
                  </tr>
                  <tr *ngIf="selectedSale.discount > 0">
                    <td colspan="3" class="text-end">Descuento:</td>
                    <td class="text-end text-danger">-\$ {{ selectedSale.discount | number:'1.2-2' }}</td>
                  </tr>
                  <tr>
                    <td colspan="3" class="text-end fw-bold">Total:</td>
                    <td class="text-end fw-bold">\$ {{ selectedSale.total | number:'1.2-2' }}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" *ngIf="showDetailModal"></div>

    <!-- Receipt Modal -->
    <div class="modal fade" [class.show]="showReceiptModal" [style.display]="showReceiptModal ? 'block' : 'none'" tabindex="-1">
      <div class="modal-dialog modal-sm modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header py-2">
            <h6 class="modal-title fw-bold">Tirilla de Venta</h6>
            <button type="button" class="btn-close" (click)="showReceiptModal = false"></button>
          </div>
          <div class="modal-body p-0" *ngIf="receiptSale">
            <div class="receipt" id="receiptPrint">
              <div class="receipt-header">
                <h5>MI NEGOCIO</h5>
                <p>NIT: 000.000.000-0</p>
                <p>Direccion del negocio</p>
                <p>Tel: (000) 000-0000</p>
              </div>
              <div class="receipt-divider">================================</div>
              <div class="receipt-info">
                <p><strong>Factura:</strong> {{ receiptSale.invoice_number }}</p>
                <p><strong>Fecha:</strong> {{ receiptSale.created_at | date:'dd/MM/yyyy HH:mm' }}</p>
                <p><strong>Cajero:</strong> {{ receiptSale.user_name }}</p>
                <p *ngIf="receiptSale.customer_name"><strong>Cliente:</strong> {{ receiptSale.customer_name }}</p>
              </div>
              <div class="receipt-divider">================================</div>
              <table class="receipt-items">
                <thead>
                  <tr><th>Cant</th><th>Descripcion</th><th class="text-end">Total</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of receiptSale.details || receiptSale.items">
                    <td>{{ item.quantity }}</td>
                    <td>{{ item.product_name }}<br><small>\${{ item.unit_price | number:'1.2-2' }} c/u</small></td>
                    <td class="text-end">\${{ item.subtotal | number:'1.2-2' }}</td>
                  </tr>
                </tbody>
              </table>
              <div class="receipt-divider">--------------------------------</div>
              <div class="receipt-totals">
                <div class="d-flex justify-content-between">
                  <span>Subtotal:</span><span>\${{ getSubtotal(receiptSale) | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between" *ngIf="receiptSale.tax > 0">
                  <span>IVA:</span><span>\${{ receiptSale.tax | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between" *ngIf="receiptSale.discount > 0">
                  <span>Descuento:</span><span>-\${{ receiptSale.discount | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between fw-bold receipt-total-line">
                  <span>TOTAL:</span><span>\${{ receiptSale.total | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between" *ngIf="receiptSale.payment_method === 'cash' && receiptSale.cash_received">
                  <span>Efectivo:</span><span>\${{ receiptSale.cash_received | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between fw-bold" *ngIf="receiptSale.payment_method === 'cash' && receiptSale.cash_received">
                  <span>Cambio:</span><span>\${{ (receiptSale.cash_received - receiptSale.total) | number:'1.2-2' }}</span>
                </div>
              </div>
              <div class="receipt-divider">================================</div>
              <div class="receipt-footer">
                <p>Metodo: {{ getPaymentLabel(receiptSale.payment_method) }}</p>
                <p>Gracias por su compra!</p>
              </div>
            </div>
          </div>
          <div class="modal-footer py-2">
            <button class="btn btn-outline-secondary btn-sm" (click)="showReceiptModal = false">Cerrar</button>
            <button class="btn btn-primary btn-sm" (click)="printReceipt()">
              <i class="bi bi-printer me-1"></i>Imprimir
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" *ngIf="showReceiptModal"></div>
  `,
  styles: [`
    .receipt {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      padding: 15px;
      background: #fff;
      color: #000;
    }
    .receipt-header { text-align: center; margin-bottom: 5px; }
    .receipt-header h5 { margin: 0; font-size: 16px; }
    .receipt-header p { margin: 0; font-size: 11px; }
    .receipt-divider { text-align: center; color: #333; font-size: 11px; }
    .receipt-info p { margin: 0; font-size: 11px; }
    .receipt-items { width: 100%; font-size: 11px; }
    .receipt-items th { font-size: 10px; border-bottom: 1px dashed #333; }
    .receipt-items td { vertical-align: top; padding: 2px 0; }
    .receipt-totals { font-size: 12px; }
    .receipt-total-line { font-size: 14px; border-top: 1px dashed #333; padding-top: 3px; margin-top: 3px; }
    .receipt-footer { text-align: center; margin-top: 5px; font-size: 11px; }
    .receipt-footer p { margin: 0; }
    @media print {
      body * { visibility: hidden !important; }
      .receipt, .receipt * { visibility: visible !important; }
      .receipt { position: absolute; left: 0; top: 0; width: 80mm; }
    }
  `]
})
export class SaleListComponent implements OnInit {
  sales: Sale[] = [];
  selectedSale: Sale | null = null;
  receiptSale: any = null;
  showDetailModal = false;
  showReceiptModal = false;
  dateFrom = '';
  dateTo = '';
  filterInvoice = '';
  filterPayment = '';
  loading = false;
  error = '';
  successMsg = '';

  constructor(private saleService: SaleService) {}

  ngOnInit() {
    this.loadSales();
  }

  loadSales() {
    this.loading = true;
    this.saleService.getAll(this.dateFrom || undefined, this.dateTo || undefined).subscribe({
      next: (d) => { this.sales = d; this.loading = false; },
      error: () => { this.error = 'Error al cargar ventas'; this.loading = false; }
    });
  }

  get filteredSales(): Sale[] {
    return this.sales.filter(s => {
      if (this.filterInvoice && !(s.invoice_number || '').toLowerCase().includes(this.filterInvoice.toLowerCase())) return false;
      if (this.filterPayment && s.payment_method !== this.filterPayment) return false;
      return true;
    });
  }

  clearFilters() {
    this.dateFrom = '';
    this.dateTo = '';
    this.filterInvoice = '';
    this.filterPayment = '';
    this.loadSales();
  }

  getPaymentIcon(method: string): string {
    const icons: any = { cash: 'bi-cash', card: 'bi-credit-card', transfer: 'bi-bank' };
    return icons[method] || 'bi-wallet2';
  }

  getPaymentLabel(method: string): string {
    const labels: any = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' };
    return labels[method] || method || 'Efectivo';
  }

  viewDetails(sale: Sale) {
    this.saleService.getById(sale.id).subscribe({
      next: (d) => { this.selectedSale = d; this.showDetailModal = true; },
      error: () => { this.selectedSale = sale; this.showDetailModal = true; }
    });
  }

  viewReceipt(sale: Sale) {
    this.saleService.getById(sale.id).subscribe({
      next: (d) => { this.receiptSale = d; this.showReceiptModal = true; },
      error: () => { this.receiptSale = sale; this.showReceiptModal = true; }
    });
  }

  getSubtotal(sale: any): number {
    const items = sale.details || sale.items || [];
    return items.reduce((sum: number, i: any) => sum + (i.subtotal || i.quantity * i.unit_price), 0);
  }

  printReceipt() {
    window.print();
  }

  cancelSale(sale: Sale) {
    if (!confirm(`Anular la venta ${sale.invoice_number || '#' + sale.id}? Se restaurara el stock de los productos.`)) return;

    this.saleService.cancel(sale.id).subscribe({
      next: () => {
        this.successMsg = `Venta ${sale.invoice_number || '#' + sale.id} anulada exitosamente`;
        this.loadSales();
        setTimeout(() => this.successMsg = '', 4000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al anular la venta';
        setTimeout(() => this.error = '', 4000);
      }
    });
  }
}
