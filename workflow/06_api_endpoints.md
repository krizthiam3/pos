
# API REST Endpoints

## Auth

POST /api/auth/login

## Productos

GET /api/products
POST /api/products
PUT /api/products/:id
DELETE /api/products/:id

## Imágenes de productos

POST /api/products/:id/images
GET /api/products/:id/images
DELETE /api/products/images/:id

## Clientes

GET /api/customers
POST /api/customers

## Proveedores

GET /api/suppliers
POST /api/suppliers

## Compras

POST /api/purchases
GET /api/purchases

## Ventas

POST /api/sales
GET /api/sales

## Inventario

GET /api/inventory

## Reportes

GET /api/reports/sales
GET /api/reports/products
