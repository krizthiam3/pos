
# Modelo de Base de Datos

Tablas principales:

users
roles

categories
products
product_images

customers
suppliers

purchases
purchase_details

sales
sale_details

inventory_movements

cash_registers
cash_movements

## Tabla products

id
name
description
category_id
purchase_price
sale_price
stock
stock_min
barcode
supplier_id
status
created_at
updated_at

## Tabla product_images

Esta tabla permite manejar múltiples imágenes por producto.

Campos:

id
product_id
image_url
is_primary
created_at

Relación:

product_images.product_id → products.id

Un producto puede tener múltiples imágenes.
