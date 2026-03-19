import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CategoryService } from '../../services/category.service';
import { CustomerService } from '../../services/customer.service';
import { SaleService } from '../../services/sale.service';
import { Product, Category } from '../../models/product.model';
import { Customer } from '../../models/customer.model';

interface CartItem {
  product_id: number;
  product_name: string;
  unit_price: number;
  tax_rate: number;
  quantity: number;
  subtotal: number;
  tax_amount: number;
  stock: number;
}

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pos-container">
      <!-- LEFT SIDE: Product catalog -->
      <div class="pos-products">
        <!-- Search bar with barcode support -->
        <div>
          <div class="search-box">
            <i class="bi bi-upc-scan"></i>
            <input #barcodeInput type="text" class="form-control form-control-lg"
                   placeholder="Escanear codigo de barras o buscar producto..."
                   [(ngModel)]="searchTerm" (input)="onSearchInput()" (keydown.enter)="onBarcodeEnter()">
          </div>
        </div>

        <!-- Category filters -->
        <div class="category-filters mt-2">
          <button class="btn btn-sm" [class]="selectedCategory === null ? 'btn-primary' : 'btn-outline-secondary'"
                  (click)="selectedCategory = null; filterProducts()">
            Todos
          </button>
          <button *ngFor="let cat of categories" class="btn btn-sm"
                  [class]="selectedCategory === cat.id ? 'btn-primary' : 'btn-outline-secondary'"
                  (click)="selectedCategory = cat.id; filterProducts()">
            {{ cat.name }}
          </button>
        </div>

        <!-- Low stock alert -->
        <div class="alert alert-warning py-1 mb-1 d-flex align-items-center" *ngIf="lowStockCount > 0" style="font-size: 0.75rem;">
          <i class="bi bi-exclamation-triangle me-1"></i>
          <span><strong>{{ lowStockCount }}</strong> producto(s) con stock bajo</span>
        </div>

        <!-- Loading -->
        <div *ngIf="loading" class="text-center py-3">
          <div class="spinner-border text-primary"></div>
        </div>

        <!-- Product grid -->
        <div class="row g-2" *ngIf="!loading">
          <div class="col-6 col-md-4 col-lg-3" *ngFor="let product of filteredProducts">
            <div class="product-card" [class.border-warning]="product.stock <= (product.stock_min || 0) && product.stock > 0"
                 [class.border-danger]="product.stock <= 0" (click)="addToCart(product)">
              <div *ngIf="product.primary_image; else placeholder">
                <img [src]="product.primary_image" class="card-img-top" [alt]="product.name">
              </div>
              <ng-template #placeholder>
                <div class="product-placeholder">
                  <i class="bi bi-box-seam"></i>
                </div>
              </ng-template>
              <div class="card-body">
                <div class="product-name" [title]="product.name">{{ product.name }}</div>
                <div class="d-flex justify-content-between align-items-center">
                  <div class="product-price">\$ {{ product.sale_price | number:'1.2-2' }}</div>
                  <span class="product-stock">
                    <span class="badge" [class]="product.stock > (product.stock_min || 0) ? 'badge-stock-ok' : (product.stock > 0 ? 'bg-warning text-dark' : 'badge-stock-out')" style="font-size: 0.6rem;">
                      {{ product.stock }} uds
                    </span>
                  </span>
                </div>
                <div *ngIf="product.tax_rate > 0" style="font-size: 0.6rem; color: #6b7280;">
                  IVA: {{ product.tax_rate }}%
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 text-center text-muted py-3" *ngIf="filteredProducts.length === 0">
            <i class="bi bi-search" style="font-size: 2.5rem;"></i>
            <p class="mt-1">No se encontraron productos</p>
          </div>
        </div>
      </div>

      <!-- RIGHT SIDE: Cart -->
      <div class="pos-cart">
        <div class="pos-cart-header">
          <h5 class="fw-bold mb-0">
            <i class="bi bi-cart3 me-2"></i>Venta Actual
          </h5>
          <small class="text-muted">{{ cart.length }} producto(s)</small>
        </div>

        <!-- Cart items -->
        <div class="pos-cart-items">
          <div *ngIf="cart.length === 0" class="text-center text-muted py-4">
            <i class="bi bi-cart-x" style="font-size: 2.5rem; color: #cbd5e1;"></i>
            <p class="mt-2 mb-0" style="font-size: 0.9rem;">Agrega productos para comenzar</p>
          </div>

          <div class="pos-cart-item" *ngFor="let item of cart; let i = index">
            <div class="item-info">
              <div class="item-name">{{ item.product_name }}</div>
              <div class="item-price">
                \$ {{ item.unit_price | number:'1.2-2' }} c/u
                <span *ngIf="item.tax_rate > 0" class="text-muted" style="font-size: 0.7rem;">(+{{ item.tax_rate }}% IVA)</span>
              </div>
            </div>
            <div class="qty-controls">
              <button class="btn btn-outline-secondary" (click)="decreaseQty(i)">
                <i class="bi bi-dash"></i>
              </button>
              <span class="qty-value">{{ item.quantity }}</span>
              <button class="btn btn-outline-secondary" (click)="increaseQty(i)"
                      [disabled]="item.quantity >= item.stock">
                <i class="bi bi-plus"></i>
              </button>
            </div>
            <div class="item-subtotal">\$ {{ (item.subtotal + item.tax_amount) | number:'1.2-2' }}</div>
            <button class="btn btn-sm btn-link text-danger p-0 ms-2" (click)="removeFromCart(i)">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>

        <!-- Cart footer -->
        <div class="pos-cart-footer">
          <!-- Customer selector -->
          <div class="mb-3">
            <label class="form-label fw-semibold" style="font-size: 0.85rem;">Cliente</label>
            <select class="form-select form-select-sm" [(ngModel)]="selectedCustomerId">
              <option [ngValue]="null">Consumidor Final</option>
              <option *ngFor="let c of customers" [ngValue]="c.id">{{ c.name }}</option>
            </select>
          </div>

          <!-- Payment method -->
          <div class="mb-3">
            <label class="form-label fw-semibold" style="font-size: 0.85rem;">Metodo de Pago</label>
            <div class="d-flex gap-2">
              <button class="btn btn-sm flex-fill" (click)="paymentMethod = 'cash'"
                      [class]="paymentMethod === 'cash' ? 'btn-primary' : 'btn-outline-secondary'">
                <i class="bi bi-cash me-1"></i>Efectivo
              </button>
              <button class="btn btn-sm flex-fill" (click)="paymentMethod = 'card'"
                      [class]="paymentMethod === 'card' ? 'btn-primary' : 'btn-outline-secondary'">
                <i class="bi bi-credit-card me-1"></i>Tarjeta
              </button>
              <button class="btn btn-sm flex-fill" (click)="paymentMethod = 'transfer'"
                      [class]="paymentMethod === 'transfer' ? 'btn-primary' : 'btn-outline-secondary'">
                <i class="bi bi-bank me-1"></i>Transfer
              </button>
            </div>
          </div>

          <!-- Cash received (only for cash payments) -->
          <div class="mb-3" *ngIf="paymentMethod === 'cash' && cart.length > 0">
            <div class="d-flex justify-content-between align-items-center">
              <label class="form-label fw-semibold mb-0" style="font-size: 0.85rem;">Efectivo recibido</label>
              <div class="input-group input-group-sm" style="width: 140px;">
                <span class="input-group-text">$</span>
                <input type="number" class="form-control" [(ngModel)]="cashReceived" (ngModelChange)="onCashReceivedChange($event)" min="0" step="100">
              </div>
            </div>
            <div class="mt-1 text-end" *ngIf="cashReceived && cashReceived > 0">
              <span class="fw-bold" [class.text-success]="getChange() >= 0" [class.text-danger]="getChange() < 0"
                    style="font-size: 1.1rem;">
                Cambio: \$ {{ getChange() | number:'1.2-2' }}
              </span>
            </div>
          </div>

          <!-- Discount -->
          <div class="mb-3">
            <div class="d-flex justify-content-between align-items-center">
              <label class="form-label fw-semibold mb-0" style="font-size: 0.85rem;">Descuento</label>
              <div class="input-group input-group-sm" style="width: 120px;">
                <span class="input-group-text">$</span>
                <input type="number" class="form-control" [(ngModel)]="discount" min="0" step="0.01">
              </div>
            </div>
          </div>

          <hr class="my-2">

          <!-- Totals -->
          <div class="d-flex justify-content-between mb-1">
            <span class="text-muted">Subtotal:</span>
            <span>\$ {{ getSubtotal() | number:'1.2-2' }}</span>
          </div>
          <div class="d-flex justify-content-between mb-1" *ngIf="getTotalTax() > 0">
            <span class="text-muted">IVA:</span>
            <span>\$ {{ getTotalTax() | number:'1.2-2' }}</span>
          </div>
          <div class="d-flex justify-content-between mb-1" *ngIf="discount > 0">
            <span class="text-muted">Descuento:</span>
            <span class="text-danger">-\$ {{ discount | number:'1.2-2' }}</span>
          </div>
          <div class="d-flex justify-content-between mb-3">
            <span class="pos-cart-total">TOTAL:</span>
            <span class="pos-cart-total">\$ {{ getTotal() | number:'1.2-2' }}</span>
          </div>

          <!-- Alert -->
          <div class="alert alert-danger py-2 mb-2" *ngIf="saleError" style="font-size: 0.85rem;">
            {{ saleError }}
          </div>
          <div class="alert alert-success py-2 mb-2" *ngIf="saleSuccess" style="font-size: 0.85rem;">
            {{ saleSuccess }}
          </div>

          <!-- Complete sale button -->
          <button class="btn btn-success w-100 py-3 fw-bold" style="font-size: 1.1rem;"
                  (click)="completeSale()" [disabled]="cart.length === 0 || processing || (paymentMethod === 'cash' && cashReceived > 0 && cashReceived < getTotal())">
            <span *ngIf="processing" class="spinner-border spinner-border-sm me-2"></span>
            <i class="bi bi-check-circle me-2" *ngIf="!processing"></i>
            {{ processing ? 'Procesando...' : 'Completar Venta' }}
          </button>

          <!-- Clear cart -->
          <button class="btn btn-outline-danger w-100 mt-2 btn-sm" (click)="clearCart()" *ngIf="cart.length > 0">
            <i class="bi bi-trash me-1"></i> Vaciar Carrito
          </button>
        </div>
      </div>
    </div>

    <!-- Receipt Modal -->
    <div class="modal fade" [class.show]="showReceipt" [style.display]="showReceipt ? 'block' : 'none'"
         tabindex="-1" (click)="closeReceipt()">
      <div class="modal-dialog modal-sm" (click)="$event.stopPropagation()">
        <div class="modal-content">
          <div class="modal-header py-2">
            <h6 class="modal-title">Ticket de Venta</h6>
            <button type="button" class="btn-close" (click)="closeReceipt()"></button>
          </div>
          <div class="modal-body p-0">
            <div #receiptContent class="receipt" *ngIf="lastSale">
              <div class="receipt-header">
                <h5>MI NEGOCIO POS</h5>
                <p>NIT: 000.000.000-0</p>
                <p>Direccion del negocio</p>
                <p>Tel: (000) 000-0000</p>
              </div>
              <div class="receipt-divider">================================</div>
              <div class="receipt-info">
                <p><strong>Factura:</strong> {{ lastSale.invoice_number }}</p>
                <p><strong>Fecha:</strong> {{ lastSale.created_at | date:'dd/MM/yyyy HH:mm' }}</p>
                <p><strong>Cajero:</strong> {{ lastSale.user_name }}</p>
                <p *ngIf="lastSale.customer_name"><strong>Cliente:</strong> {{ lastSale.customer_name }}</p>
              </div>
              <div class="receipt-divider">================================</div>
              <table class="receipt-items">
                <thead>
                  <tr><th>Cant</th><th>Descripcion</th><th class="text-end">Total</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of lastSale.details">
                    <td>{{ item.quantity }}</td>
                    <td>{{ item.product_name }}<br><small>\${{ item.unit_price | number:'1.2-2' }} c/u</small></td>
                    <td class="text-end">\${{ item.subtotal | number:'1.2-2' }}</td>
                  </tr>
                </tbody>
              </table>
              <div class="receipt-divider">--------------------------------</div>
              <div class="receipt-totals">
                <div class="d-flex justify-content-between">
                  <span>Subtotal:</span><span>\${{ lastSale.subtotal_amount | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between" *ngIf="lastSale.tax > 0">
                  <span>IVA:</span><span>\${{ lastSale.tax | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between" *ngIf="lastSale.discount > 0">
                  <span>Descuento:</span><span>-\${{ lastSale.discount | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between fw-bold receipt-total-line">
                  <span>TOTAL:</span><span>\${{ lastSale.total | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between" *ngIf="lastSale.payment_method === 'cash' && lastSale.cash_received">
                  <span>Efectivo:</span><span>\${{ lastSale.cash_received | number:'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between fw-bold" *ngIf="lastSale.payment_method === 'cash' && lastSale.cash_received">
                  <span>Cambio:</span><span>\${{ lastSale.change | number:'1.2-2' }}</span>
                </div>
              </div>
              <div class="receipt-divider">================================</div>
              <div class="receipt-footer">
                <p>Metodo: {{ getPaymentLabel(lastSale.payment_method) }}</p>
                <p>Gracias por su compra!</p>
              </div>
            </div>
          </div>
          <div class="modal-footer py-2">
            <button class="btn btn-outline-secondary btn-sm" (click)="closeReceipt()">Cerrar</button>
            <button class="btn btn-primary btn-sm" (click)="printReceipt()">
              <i class="bi bi-printer me-1"></i>Imprimir
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" *ngIf="showReceipt"></div>
  `,
  styles: [`
    :host { display: block; }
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
export class PosComponent implements OnInit, AfterViewInit {
  @ViewChild('barcodeInput') barcodeInput!: ElementRef;
  @ViewChild('receiptContent') receiptContent!: ElementRef;

  products: Product[] = [];
  filteredProducts: Product[] = [];
  categories: Category[] = [];
  customers: Customer[] = [];
  cart: CartItem[] = [];

  searchTerm = '';
  selectedCategory: number | null = null;
  selectedCustomerId: number | null = null;
  paymentMethod = 'cash';
  discount = 0;
  cashReceived = 0;
  loading = false;
  processing = false;
  saleError = '';
  saleSuccess = '';
  lowStockCount = 0;

  showReceipt = false;
  lastSale: any = null;

  private barcodeBuffer = '';
  private barcodeTimeout: any = null;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private customerService: CustomerService,
    private saleService: SaleService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadData();
  }

  ngAfterViewInit() {
    setTimeout(() => this.barcodeInput?.nativeElement?.focus(), 100);
  }

  loadData() {
    this.loading = true;
    this.productService.getActive().subscribe({
      next: (d) => {
        this.products = d;
        this.lowStockCount = this.products.filter((p: any) => p.stock <= (p.stock_min || 0) && p.stock >= 0).length;
        this.filterProducts();
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
    this.categoryService.getAll().subscribe({ next: (d) => this.categories = d });
    this.customerService.getActive().subscribe({ next: (d) => this.customers = d });
  }

  onSearchInput() {
    if (this.barcodeTimeout) clearTimeout(this.barcodeTimeout);
    this.barcodeTimeout = setTimeout(() => {
      this.filterProducts();
    }, 300);
  }

  onBarcodeEnter() {
    const term = this.searchTerm.trim();
    if (!term) return;

    // Try exact barcode match first
    const product = this.products.find(p => p.barcode === term);
    if (product) {
      this.addToCart(product);
      this.searchTerm = '';
      this.filterProducts();
      setTimeout(() => this.barcodeInput?.nativeElement?.focus(), 50);
    } else {
      // If no barcode match, check if only one product in filtered results
      this.filterProducts();
      if (this.filteredProducts.length === 1) {
        this.addToCart(this.filteredProducts[0]);
        this.searchTerm = '';
        this.filterProducts();
      }
    }
  }

  filterProducts() {
    let result = [...this.products];
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.barcode?.toLowerCase().includes(term)
      );
    }
    if (this.selectedCategory !== null) {
      result = result.filter(p => p.category_id === this.selectedCategory);
    }
    this.filteredProducts = result;
  }

  addToCart(product: Product) {
    if (product.stock <= 0) {
      this.saleError = 'Producto sin stock disponible';
      setTimeout(() => this.saleError = '', 3000);
      return;
    }

    const taxRate = (product as any).tax_rate || 0;
    const existing = this.cart.find(i => i.product_id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        this.saleError = 'No hay mas stock disponible para este producto';
        setTimeout(() => this.saleError = '', 3000);
        return;
      }
      existing.quantity++;
      existing.subtotal = existing.quantity * existing.unit_price;
      existing.tax_amount = existing.subtotal * (existing.tax_rate / 100);
    } else {
      const subtotal = product.sale_price;
      const cartItem = {
        product_id: product.id,
        product_name: product.name,
        unit_price: product.sale_price,
        tax_rate: taxRate,
        quantity: 1,
        subtotal: subtotal,
        tax_amount: subtotal * (taxRate / 100),
        stock: product.stock
      };
      this.cart.push(cartItem);
    }
    this.cdr.detectChanges(); // Forzar detección de cambios
    this.saleError = '';
  }

  increaseQty(index: number) {
    const item = this.cart[index];
    if (item.quantity < item.stock) {
      item.quantity++;
      item.subtotal = item.quantity * item.unit_price;
      item.tax_amount = item.subtotal * (item.tax_rate / 100);
    }
  }

  decreaseQty(index: number) {
    const item = this.cart[index];
    if (item.quantity > 1) {
      item.quantity--;
      item.subtotal = item.quantity * item.unit_price;
      item.tax_amount = item.subtotal * (item.tax_rate / 100);
    } else {
      this.removeFromCart(index);
    }
  }

  removeFromCart(index: number) {
    this.cart.splice(index, 1);
  }

  clearCart() {
    if (confirm('Vaciar el carrito?')) {
      this.cart = [];
      this.discount = 0;
      this.cashReceived = 0;
      this.selectedCustomerId = null;
    }
  }

  getSubtotal(): number {
    return this.cart.reduce((sum, item) => sum + item.subtotal, 0);
  }

  getTotalTax(): number {
    return this.cart.reduce((sum, item) => sum + item.tax_amount, 0);
  }

  getTotal(): number {
    return Math.max(0, this.getSubtotal() + this.getTotalTax() - (Number(this.discount) || 0));
  }

  onCashReceivedChange(value: any) {
    this.cashReceived = Number(value) || 0;
    this.cdr.detectChanges();
  }

  getChange(): number {
    return (Number(this.cashReceived) || 0) - this.getTotal();
  }

  getPaymentLabel(method: string): string {
    const labels: any = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' };
    return labels[method] || method;
  }

  completeSale() {
    if (this.cart.length === 0) return;
    const cashReceivedNum = Number(this.cashReceived) || 0;
    const discountNum = Number(this.discount) || 0;

    if (this.paymentMethod === 'cash' && cashReceivedNum > 0 && cashReceivedNum < this.getTotal()) {
      this.saleError = 'El efectivo recibido es menor al total';
      return;
    }

    this.processing = true;
    this.saleError = '';
    this.saleSuccess = '';

    const tax = this.getTotalTax();

    this.saleService.create({
      customer_id: this.selectedCustomerId,
      payment_method: this.paymentMethod,
      discount: discountNum,
      tax: tax,
      cash_received: this.paymentMethod === 'cash' ? cashReceivedNum : undefined,
      items: this.cart.map(i => ({
        product_id: i.product_id,
        quantity: i.quantity,
        unit_price: i.unit_price
      }))
    }).subscribe({
      next: (sale: any) => {
        this.processing = false;

        // Prepare receipt data
        this.lastSale = {
          ...sale,
          subtotal_amount: this.getSubtotal(),
          cash_received: this.paymentMethod === 'cash' ? this.cashReceived : null,
          change: this.paymentMethod === 'cash' ? this.getChange() : null
        };
        this.showReceipt = true;

        this.saleSuccess = 'Venta ' + (sale.invoice_number || '#' + sale.id) + ' completada!';
        this.cart = [];
        this.discount = 0;
        this.cashReceived = 0;
        this.selectedCustomerId = null;

        // Reload products to update stock
        this.productService.getAll().subscribe({
          next: (d) => {
            this.products = d.filter((p: any) => p.status !== 0);
            this.lowStockCount = this.products.filter((p: any) => p.stock <= (p.stock_min || 0) && p.stock >= 0).length;
            this.filterProducts();
          }
        });

        setTimeout(() => this.saleSuccess = '', 5000);
      },
      error: (err) => {
        this.processing = false;
        this.saleError = err.error?.message || 'Error al procesar la venta';
      }
    });
  }

  closeReceipt() {
    this.showReceipt = false;
    setTimeout(() => this.barcodeInput?.nativeElement?.focus(), 100);
  }

  printReceipt() {
    const printContent = this.receiptContent?.nativeElement?.innerHTML;
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=300,height=600');
    if (printWindow) {
      printWindow.document.write(`
        <html><head><title>Ticket</title>
        <style>
          body { font-family: 'Courier New', monospace; font-size: 12px; margin: 0; padding: 10px; width: 80mm; color: #000; }
          h5 { margin: 0; font-size: 16px; text-align: center; }
          p { margin: 0; }
          table { width: 100%; border-collapse: collapse; }
          th { font-size: 10px; border-bottom: 1px dashed #333; text-align: left; }
          td { vertical-align: top; padding: 2px 0; }
          .text-end { text-align: right; }
          .fw-bold { font-weight: bold; }
          .d-flex { display: flex; }
          .justify-content-between { justify-content: space-between; }
          .receipt-header { text-align: center; }
          .receipt-divider { text-align: center; }
          .receipt-footer { text-align: center; margin-top: 5px; }
          .receipt-total-line { font-size: 14px; border-top: 1px dashed #333; padding-top: 3px; margin-top: 3px; }
        </style>
        </head><body>${printContent}</body></html>
      `);
      printWindow.document.close();
      printWindow.print();
      printWindow.close();
    }
  }
}
