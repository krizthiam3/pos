# Manual de Despliegue en Azure App Service

Guia paso a paso para desplegar el sistema POS (Backend Node.js + Frontend Angular) en Azure.

## Prerequisitos

- Azure CLI instalado (`az --version`)
- Node.js 22+ instalado
- Angular CLI instalado (`npm install -g @angular/cli`)
- Cuenta de Azure activa

---

## PASO 1: Login en Azure

```powershell
az login
```

---

## PASO 2: Crear grupo de recursos

```powershell
az group create --name rg-app-pos --location eastus
```

---

## PASO 3: Crear la base de datos Azure SQL

### 3.1 Crear el servidor SQL

```powershell
az sql server create --name app-pos --resource-group rg-app-pos --location eastus --admin-user user_admin --admin-password "TuPasswordSeguro123*"
```

### 3.2 Crear la base de datos

```powershell
az sql db create --resource-group rg-app-pos --server app-pos --name app-pos --service-objective Basic
```

### 3.3 Permitir acceso desde servicios de Azure

```powershell
az sql server firewall-rule create --resource-group rg-app-pos --server app-pos --name AllowAzureServices --start-ip-address '0.0.0.0' --end-ip-address '0.0.0.0'
```

### 3.4 Ejecutar el schema

1. Ir a Azure Portal > tu SQL Database > **Query editor**
2. Iniciar sesion con las credenciales del servidor
3. Copiar y ejecutar el contenido de `database/schema_mssql.sql`

---

## PASO 4: Desplegar el Backend

### 4.1 Instalar dependencias localmente

```powershell
cd backend
npm install
```

### 4.2 Desplegar a Azure

```powershell
az webapp up --name api-pos-webapp --resource-group rg-app-pos --runtime "NODE|22-lts"
```

> Nota: Ejecutar desde la carpeta `backend/`. Este comando crea automaticamente el App Service Plan y la Web App si no existen.

### 4.3 Configurar el comando de inicio

Azure necesita instalar las dependencias antes de iniciar la app:

```powershell
az webapp config set --name api-pos-webapp --resource-group rg-app-pos --startup-file "npm install && node server.js"
```

### 4.4 Configurar variables de entorno

```powershell
az webapp config appsettings set --name api-pos-webapp --resource-group rg-app-pos --settings DB_HOST="app-pos.database.windows.net" DB_USER="user_admin" DB_PASSWORD="TuPasswordSeguro123*" DB_NAME="app-pos" DB_PORT="1433" JWT_SECRET="una-clave-secreta-larga-y-segura" PORT="8080"
```

> Importante: Ejecutar en UNA SOLA LINEA, sin saltos de linea.

### 4.5 Reiniciar la app

```powershell
az webapp restart --name api-pos-webapp --resource-group rg-app-pos
```

### 4.6 Verificar

Abrir en el navegador: `https://api-pos-webapp.azurewebsites.net`

Si responde (aunque sea un error de ruta), el backend esta corriendo.

---

## PASO 5: Desplegar el Frontend

### 5.1 Actualizar las URLs de la API

En cada archivo dentro de `frontend/src/app/services/`, cambiar:

```
http://localhost:3000/api/...
```

Por:

```
https://api-pos-webapp.azurewebsites.net/api/...
```

Archivos a modificar:
- `auth.service.ts`
- `product.service.ts`
- `category.service.ts`
- `customer.service.ts`
- `supplier.service.ts`
- `purchase.service.ts`
- `sale.service.ts`
- `inventory.service.ts`
- `cash-register.service.ts`
- `report.service.ts`
- `product-image.service.ts`

### 5.2 Build de produccion

```powershell
cd frontend
ng build --configuration production
```

Esto genera la carpeta `dist/pos-frontend/`.

### 5.3 Crear el servidor estatico

Crear el archivo `frontend/dist/pos-frontend/server.js`:

```javascript
const express = require('express');
const path = require('path');
const app = express();

const distPath = path.join(__dirname, 'browser');

app.use(express.static(distPath));

app.get('/*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Frontend running on port ${PORT}`);
});
```

Crear el archivo `frontend/dist/pos-frontend/package.json`:

```json
{
  "name": "pos-frontend",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2"
  }
}
```

### 5.4 Instalar dependencias del servidor

```powershell
cd frontend/dist/pos-frontend
npm install
```

### 5.5 Desplegar a Azure

```powershell
az webapp up --name pos-frontend-webapp --resource-group rg-app-pos --runtime "NODE|22-lts"
```

> Ejecutar desde la carpeta `frontend/dist/pos-frontend/`.

### 5.6 Verificar

Abrir en el navegador: `https://pos-frontend-webapp.azurewebsites.net`

---

## PASO 6: Configurar CORS

Permitir que el frontend se comunique con el backend:

```powershell
az webapp cors add --name api-pos-webapp --resource-group rg-app-pos --allowed-origins "https://pos-frontend-webapp.azurewebsites.net"
```

---

## Resumen de recursos creados

| Recurso | Tipo | URL |
|---|---|---|
| rg-app-pos | Resource Group | - |
| app-pos | SQL Server | app-pos.database.windows.net |
| app-pos | SQL Database | - |
| api-pos-webapp | Web App (Backend) | https://api-pos-webapp.azurewebsites.net |
| pos-frontend-webapp | Web App (Frontend) | https://pos-frontend-webapp.azurewebsites.net |

---

## Comandos utiles

### Ver logs del backend en tiempo real
```powershell
az webapp log tail --name api-pos-webapp --resource-group rg-app-pos
```

### Reiniciar backend
```powershell
az webapp restart --name api-pos-webapp --resource-group rg-app-pos
```

### Reiniciar frontend
```powershell
az webapp restart --name pos-frontend-webapp --resource-group rg-app-pos
```

### Redesplegar backend (despues de cambios)
```powershell
cd backend
npm install
az webapp up --name api-pos-webapp --resource-group rg-app-pos --runtime "NODE|22-lts"
```

### Redesplegar frontend (despues de cambios)
```powershell
cd frontend
ng build --configuration production
cd dist/pos-frontend
npm install
az webapp up --name pos-frontend-webapp --resource-group rg-app-pos --runtime "NODE|22-lts"
```

### Ver configuracion de variables de entorno
```powershell
az webapp config appsettings list --name api-pos-webapp --resource-group rg-app-pos
```

### Eliminar todos los recursos
```powershell
az group delete --name rg-app-pos --yes --no-wait
```

---

## Notas importantes

1. **Plan Free (F1)**: Los comandos anteriores crean un plan gratuito. Para produccion, se recomienda minimo B1.
2. **CORS**: Siempre configurar CORS en el backend para permitir el dominio del frontend.
3. **Firewall SQL**: Debe estar habilitado "Allow Azure services" para que el backend se conecte.
4. **Startup file**: El comando `npm install && node server.js` es necesario porque Azure no siempre instala las dependencias automaticamente.
5. **Una sola linea**: Los comandos de Azure CLI deben ejecutarse en una sola linea en PowerShell, sin saltos de linea.
6. **Comillas simples**: Si un valor con caracteres especiales falla, usar comillas simples en PowerShell (ej: `'0.0.0.0'`).
