# ContaDom — Software de Contabilidad ITBIS para RD

MVP de contabilidad para pequeños negocios en República Dominicana.
Sube Excel con ventas → calcula ITBIS 18% → exporta reportes.

---

## Requisitos

- Node.js 18+
- npm o pnpm
- PostgreSQL 14+ (o Docker)
- Git

---

## Inicio rápido

### 1. Base de datos con Docker (recomendado)

```bash
cd contadom
docker-compose up -d
```

Esto levanta PostgreSQL en el puerto 5432 con:
- Usuario: `postgres`
- Contraseña: `postgres123`
- Base de datos: `contadom`

### 2. Backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

El API queda en: http://localhost:3001/api

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

La app queda en: http://localhost:5173

---

## Endpoints API

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | /api/auth/register | Crear cuenta | No |
| POST | /api/auth/login | Iniciar sesión | No |
| GET | /api/dashboard | Resumen general | Sí |
| POST | /api/uploads | Subir Excel | Sí |
| GET | /api/uploads | Listar cargas | Sí |
| GET | /api/uploads/:id | Detalle + transacciones | Sí |
| DELETE | /api/uploads/:id | Eliminar carga | Sí |
| GET | /api/uploads/:id/export/excel | Exportar Excel | Sí |
| GET | /api/uploads/:id/export/pdf | Exportar PDF | Sí |
| GET | /api/template/excel | Descargar plantilla | Sí |

---

## Formato del Excel

El archivo debe tener exactamente estas 3 columnas:

| Fecha | Cliente | Monto |
|-------|---------|-------|
| 01/01/2025 | Colmado La Fe | 5000 |
| 02/01/2025 | Ferretería Quisqueya | 12500 |

- **Fecha**: formato DD/MM/YYYY o fecha Excel nativa
- **Cliente**: texto libre
- **Monto**: número sin símbolos (ej: 5000, no RD$5,000)

---

## Cálculo ITBIS

```
Subtotal = Monto
ITBIS    = Monto × 18%
Total    = Monto + ITBIS
```

---

## Estructura del proyecto

```
contadom/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Modelos BD
│   ├── src/
│   │   ├── auth/               # JWT, login, registro
│   │   ├── uploads/            # Excel, ITBIS, exportación
│   │   ├── dashboard/          # Resumen
│   │   ├── template/           # Plantilla descargable
│   │   └── prisma/             # Servicio Prisma
│   └── .env
├── frontend/
│   └── src/
│       ├── pages/              # Dashboard, Uploads, Detail, Auth
│       ├── components/         # Layout, Sidebar
│       ├── services/           # axios API
│       └── context/            # AuthContext JWT
├── docker-compose.yml
└── README.md
```
