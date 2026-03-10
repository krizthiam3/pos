
# Arquitectura del Sistema

Arquitectura de 3 capas:

Frontend (Angular)
↓
Backend API REST (Node.js + Express)
↓
Base de datos (MySQL)

## Estructura Backend

backend/

controllers/
services/
routes/
middlewares/
models/
config/
utils/

app.js
server.js

## Estructura Frontend

frontend/src/app/

components/
pages/
services/
models/
guards/

modules:

dashboard
products
sales-pos
customers
suppliers
purchases
inventory
reports
auth
