# Checklist de Entrega Académica (E10-06)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #144 — E10-06: Prepare the Academic Submission and Perform Final Project Verification  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## 1. Verificación de Instalación Limpia

### 1.1 Entorno de Prueba
- [ ] Máquina virtual / contenedor limpio (sin Docker, Node, Python preinstalados)
- [ ] Sistema operativo: Windows 10/11, Ubuntu 22.04+, macOS 13+
- [ ] Acceso a internet para descargar dependencias
- [ ] Git instalado y configurado

### 1.2 Pasos de Instalación (seguir README.md exactamente)
- [ ] `git clone https://github.com/el-M0ya/Base_de_Batos`
- [ ] `cd Base_de_Batos`
- [ ] `cp .env.example .env` (verificar variables)
- [ ] `docker compose up -d --wait`
- [ ] Verificar PostgreSQL: `docker exec basedebatos-postgres pg_isready -U basedebatos -d basedebatos_test`
- [ ] Backend: `cd backend && python -m venv .venv && .venv/Scripts/Activate.ps1 && pip install -r requirements.txt`
- [ ] Backend: `$env:PYTHONPATH='backend;.' && python -m uvicorn app.main:app --reload`
- [ ] Frontend: `cd frontend && npm install && cp .env.example .env.local && npm run dev`
- [ ] Verificar frontend en `http://localhost:5173`
- [ ] Verificar backend en `http://localhost:8000/docs`

### 1.3 Verificación Funcional Básica
- [ ] Login con usuario admin: `admin@ejemplo.com` / `password123`
- [ ] Login con usuario trainer: `carlos.ruiz@ejemplo.com` / `password123`
- [ ] Login con usuario chief: `david.martin@ejemplo.com` / `password123`
- [ ] Login con usuario client: `cliente100@ejemplo.com` / `password123`
- [ ] Navegación por todos los perfiles sin errores de consola
- [ ] Crear ejercicio, programa, rutina, asignación, sesión, ajuste
- [ ] Generar reporte y exportar a PDF

---

## 2. Verificación de GitHub Pages (Demo Estática)

### 2.1 Build y Deploy
- [ ] `cd frontend && npm run build -- --mode mock`
- [ ] Verificar que `dist/` se genera correctamente
- [ ] GitHub Actions workflow `frontend.yml` ejecuta sin errores
- [ ] Deploy a `gh-pages` branch exitoso
- [ ] URL accesible: `https://el-M0ya.github.io/Base_de_Batos/`

### 2.2 Verificación Funcional en Pages
- [ ] Página de login carga correctamente
- [ ] Navegación entre pantallas funciona
- [ ] Datos simulados visibles (usuarios, ejercicios, rutinas, reportes)
- [ ] **Aviso visible**: "⚠️ Datos simulados — Demo estática sin backend"
- [ ] Responsive: desktop (>640px) y móvil (<640px)
- [ ] Sin errores de consola (salvo warnings de React dev)

### 2.3 Verificación de Datos Simulados
- [ ] Usuarios demo: admin, trainer, chief, client
- [ ] Ejercicios demo con tipos/intensidades variados
- [ ] Rutinas demo con estados variados
- [ ] Reportes demo con gráficos y tablas
- [ ] Exportación PDF funcional en demo

---

## 3. Compatibilidad y Accesibilidad

### 3.1 Navegadores
| Navegador | Versión | Estado |
|-----------|---------|--------|
| Chrome | 120+ | ☐ |
| Firefox | 115+ | ☐ |
| Safari | 17+ | ☐ |
| Edge | 120+ | ☐ |

### 3.2 Sistemas Operativos
| SO | Estado |
|----|--------|
| Windows 10/11 | ☐ |
| Ubuntu 22.04+ | ☐ |
| macOS 13+ | ☐ |

### 3.3 Responsive Design
- [ ] Breakpoint móvil: ≤ 640px (40rem)
- [ ] Breakpoint tablet: 640px - 1024px
- [ ] Breakpoint desktop: > 1024px
- [ ] Menú lateral → drawer en móvil
- [ ] Tabla → tarjetas en móvil
- [ ] Tab bar inferior en móvil

### 3.4 Accesibilidad (WCAG 2.1 AA)
- [ ] Contraste de colores ≥ 4.5:1 (texto normal), ≥ 3:1 (texto grande)
- [ ] Navegación por teclado completa (Tab, Enter, Escape, Flechas)
- [ ] Etiquetas ARIA en formularios y botones
- [ ] Textos alternativos en imágenes/iconos
- [ ] Focus visible en elementos interactivos
- [ ] Títulos jerárquicos (h1 → h2 → h3)
- [ ] Landmarks ARIA (main, nav, aside, header, footer)

### 3.5 Usabilidad
- [ ] Tiempos de carga < 3s en 3G
- [ ] Feedback visual en acciones (loading, toast, skeleton)
- [ ] Mensajes de error claros y accionables
- [ ] Confirmaciones antes de acciones destructivas
- [ ] Ayuda contextual (tooltips, placeholders)

---

## 4. Documentos PDF Académicos

### 4.1 Informe Bases de Datos II
- [ ] Portada: título, equipo, fecha, asignatura
- [ ] Resumen ejecutivo (máx. 1 página)
- [ ] Análisis de requisitos (funcionales, no funcionales, información)
- [ ] Modelo Entidad-Relación Extendido (MERX)
- [ ] Modelo Relacional normalizado (3FN)
- [ ] Restricciones de integridad (U-1 a U-12, R1-R13)
- [ ] Triggers y constraints de integridad
- [ ] Diccionario de datos completo
- [ ] Consultas informacionales (6 reportes) con SQL y capturas
- [ ] Dataset de prueba (E10-01) y script de carga (E10-02)
- [ ] Conclusiones y trabajo futuro
- [ ] Bibliografía

### 4.2 Informe Ingeniería de Software
- [ ] Portada: título, equipo, fecha, asignatura
- [ ] Resumen ejecutivo
- [ ] Planificación con GitHub Projects (Capturas Kanban, issues, PRs)
- [ ] Arquitectura: Clean Architecture, ADR-001, ADR-002, ADR-003, ADR-004
- [ ] Patrones de diseño: Repository, Strategy, State, Custom Hooks, Container/Presentational
- [ ] Diagrama de casos de uso, secuencia, estados, clases
- [ ] Pruebas: unitarias (backend/frontend), integración, aceptación (64 tests)
- [ ] CI/CD: GitHub Actions (frontend + backend), quality gates
- [ ] Métricas de calidad: cobertura, lint, tipos, performance
- [ ] Gestión de configuración: Git, ramas, commits atómicos, PRs
- [ ] Conclusiones y lecciones aprendidas
- [ ] Bibliografía

### 4.3 Formato y Entrega
- [ ] Formato PDF (LaTeX / Word → PDF)
- [ ] Numeración de páginas, índice, lista de figuras/tablas
- [ ] Ortografía y gramática revisadas (español)
- [ ] Entrega en grupo de la asignatura (martes 10:00 AM)
- [ ] Versión de control: v1.0-final

---

## 5. Demostración del Sistema (Guion)

### 5.1 Secuencia de Demo (15-20 min)
| Paso | Acción | Tiempo | Responsable |
|------|--------|--------|-------------|
| 1 | Arquitectura general (diagrama capas) | 2 min | Equipo |
| 2 | Separación de capas (Clean Architecture) | 2 min | Backend |
| 3 | PostgreSQL + JSONB (routine_structure) | 2 min | Backend |
| 4 | Patrones: Repository, Strategy, State | 2 min | Backend |
| 5 | Generación automática de rutinas (live) | 3 min | Trainer |
| 5 | Validación y ciclo de vida (live) | 2 min | Chief |
| 6 | Restricciones: U-12, R1-R13, triggers | 2 min | Backend |
| 7 | Reglas de negocio: R1-R13 (demo) | 2 min | Equipo |
| 8 | Consultas informativas (6 reportes) | 3 min | Equipo |
| 9 | Pruebas y resultados (cobertura, CI) | 2 min | QA |
| 10 | Decisiones técnicas (ADR-001/002/003/004) | 2 min | Arquitecto |
| 11 | Limitaciones conocidas | 1 min | Equipo |
| 12 | Aportes por integrante (commits) | 2 min | Cada uno |

### 5.2 Preparación
- [ ] Datos demo cargados (script E10-02)
- [ ] Backup de BD antes de demo
- [ ] Scripts de rollback preparados
- [ ] Pantallas grabadas como backup (OBS)
- [ ] Proyector / pantalla compartida probada
- [ ] Cronómetro visible

---

## 6. Verificación Final por Integrante

| Integrante | GitHub | Área Principal | Commits Principales | Estado |
|------------|--------|----------------|---------------------|--------|
| Bryan Ernesto Moya Aquino | el-M0ya | Lider / Backend / Docs | Arquitectura, CI, Docs | ☐ |
| Héctor Duarte Vázquez | HectorDuarte911 | Backend | Auth, Authz, Routines | ☐ |
| Fabio Hernández Piloto | Fabio-Pilot | Frontend | UI, Reports, Shell | ☐ |
| Gabriel Pérez Suárez | GaboPS1016 | Backend / DB | Dataset, Loaders, Tests | ☐ |
| Alex Leonardo Cuervo Grillo | AlexCuervo | Backend / Frontend | Programs, Reports API | ☐ |
| Alejandro Lopez Castro | Kaik0405 | Frontend | Routines, Sessions, Client | ☐ |

### Verificación Individual
- [ ] Cada integrante puede explicar su código (commits representativos)
- [ ] Cada integrante conoce la arquitectura general
- [ ] Cada integrante puede ejecutar el proyecto localmente
- [ ] Cada integrante ha revisado PRs de otros

---

## 7. Estado Final de Entregables

| Entregable | Estado | Ubicación | Verificado |
|------------|--------|-----------|------------|
| Código fuente (backend/frontend) | ✅ | GitHub `main` | ☐ |
| Scripts SQL (001-014) | ✅ | `backend/database/scripts/` | ☐ |
| Dataset oficial (E10-01) | ✅ | `backend/tests/testdata/` | ☐ |
| Script carga reproducible (E10-02) | ✅ | `backend/scripts/load_test_data.py` | ☐ |
| CI Backend (E10-03) | ✅ | `.github/workflows/backend.yml` | ☐ |
| CI Frontend (E3-10) | ✅ | `.github/workflows/frontend.yml` | ☐ |
| Tests aceptación (E10-04) | ✅ | `backend/tests/acceptance/` | ☐ |
| Docs técnicas (E10-05) | ✅ | `docs/` | ☐ |
| Informe BD II (PDF) | ⏳ | `docs/academic/` | ☐ |
| Informe IS (PDF) | ⏳ | `docs/academic/` | ☐ |
| Demo estática (GitHub Pages) | ✅ | `gh-pages` branch | ☐ |
| Guion de demo | ✅ | `docs/academic/demo-script.md` | ☐ |
| Checklist final | ✅ | Este documento | ☐ |

---

## 8. Firma de Conformidad

> Al firmar, cada integrante confirma que:
> 1. Ha revisado y probado el sistema completo
> 2. La documentación refleja el estado real del proyecto
> 3. Los tests de aceptación pasan (64/64)
> 4. La instalación limpia funciona siguiendo el README
> 5. La demo estática funciona en GitHub Pages
> 6. Los documentos PDF están listos para entrega

| Integrante | Firma | Fecha |
|------------|-------|-------|
| Bryan Ernesto Moya Aquino | _______________ | ________ |
| Héctor Duarte Vázquez | _______________ | ________ |
| Fabio Hernández Piloto | _______________ | ________ |
| Gabriel Pérez Suárez | _______________ | ________ |
| Alex Leonardo Cuervo Grillo | _______________ | ________ |
| Alejandro Lopez Castro | _______________ | ________ |

---

**Fecha de entrega:** _______________  
**Versión:** v1.0-final  
**Repositorio:** https://github.com/el-M0ya/Base_de_Batos  
**Demo:** https://el-M0ya.github.io/Base_de_Batos/