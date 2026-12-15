# Plan de Pruebas de Compatibilidad y Accesibilidad (E10-06)

> **Épica:** E10 — Test Data, System Verification, and Project Closeout  
> **Issue:** #144 — E10-06: Prepare the Academic Submission and Perform Final Project Verification  
> **Fecha:** 2026-12-14  
> **Versión:** 1.0

---

## 1. Objetivo

Verificar que el sistema funciona correctamente en diferentes navegadores, sistemas operativos, tamaños de pantalla y cumple con criterios de accesibilidad WCAG 2.1 AA.

---

## 2. Matriz de Compatibilidad

### 2.1 Navegadores (Escritorio)

| Navegador | Versión Mínima | Estado | Responsable |
|-----------|----------------|--------|-------------|
| Google Chrome | 120+ | ☐ Pendiente | - |
| Mozilla Firefox | 115+ | ☐ Pendiente | - |
| Microsoft Edge | 120+ | ☐ Pendiente | - |
| Safari | 17+ (macOS) | ☐ Pendiente | - |

### 2.2 Navegadores (Móvil)

| Navegador | Plataforma | Versión | Estado |
|-----------|------------|---------|--------|
| Chrome | Android 13+ | 120+ | ☐ |
| Safari | iOS 17+ | 17+ | ☐ |
| Firefox | Android 13+ | 115+ | ☐ |

### 2.3 Sistemas Operativos

| SO | Versión | Estado |
|----|---------|--------|
| Windows 10 | 21H2+ | ☐ |
| Windows 11 | 22H2+ | ☐ |
| Ubuntu | 22.04 LTS | ☐ |
| Ubuntu | 24.04 LTS | ☐ |
| macOS | 13 (Ventura) | ☐ |
| macOS | 14 (Sonoma) | ☐ |

### 2.4 Resoluciones y Breakpoints

| Dispositivo | Ancho | Breakpoint | Estado |
|-------------|-------|------------|--------|
| Móvil (retrato) | 375px | ≤ 640px (40rem) | ☐ |
| Móvil (paisaje) | 667px | ≤ 640px | ☐ |
| Tablet (retrato) | 768px | 640px - 1024px | ☐ |
| Tablet (paisaje) | 1024px | 640px - 1024px | ☐ |
| Desktop (pequeño) | 1280px | > 1024px | ☐ |
| Desktop (grande) | 1920px | > 1024px | ☐ |

---

## 3. Casos de Prueba por Navegador

### 3.1 Casos Críticos (Deben pasar en TODOS los navegadores)

| ID | Caso de Prueba | Descripción | Prioridad |
|----|----------------|-------------|-----------|
| TC-COMP-001 | Login exitoso | Login con credenciales válidas redirige a dashboard | Crítico |
| TC-COMP-002 | Login fallido | Credenciales inválidas muestra error | Crítico |
| TC-COMP-003 | Navegación menú | Sidebar/drawer abre/cierra correctamente | Crítico |
| TC-COMP-003 | Navegación breadcrumb | Breadcrumbs funcionan en todas las rutas | Crítico |
| TC-COMP-004 | Generar rutina | Formulario genera rutina, muestra resultado | Crítico |
| TC-COMP-005 | Validar rutina | Chief aprueba/rechaza con observaciones | Crítico |
| TC-COMP-006 | Asignar rutina | Admin asigna rutina a cliente | Crítico |
| TC-COMP-007 | Registrar sesión | Cliente registra sesión completada | Crítico |
| TC-COMP-008 | Solicitar ajuste | Cliente solicita ajuste con entrenador | Crítico |
| TC-COMP-009 | Ver reportes | 6 reportes cargan con datos | Crítico |
| TC-COMP-010 | Exportar PDF | Botón PDF genera archivo válido | Crítico |
| TC-COMP-011 | Ordenar tablas | Click en cabecera ordena columna | Crítico |
| TC-COMP-012 | Responsive móvil | Menú → drawer, tabla → cards | Crítico |

### 3.2 Casos Específicos por Navegador

#### Chrome / Edge (Chromium)
- [ ] Service Worker registration (si aplica)
- [ ] IndexedDB / localStorage functioning
- [ ] Web Workers (si aplica)

#### Firefox
- [ ] CSS Grid / Flexbox rendering
- [ ] CSS Custom Properties (variables)
- [ ] Fetch API / Promise support

#### Safari (WebKit)
- [ ] CSS backdrop-filter (si se usa)
- [ ] Input type="date" / "time" native pickers
- [ ] Touch events en iOS
- [ ] Safe area insets (notch/Dynamic Island)

#### Firefox Mobile / Chrome Mobile
- [ ] Viewport meta tag correcto
- [ ] Touch targets ≥ 44x44px
- [ ] No horizontal scroll inesperado
- [ ] Keyboard no oculta inputs críticos

---

## 4. Casos de Prueba de Accesibilidad (WCAG 2.1 AA)

### 4.1 Perceptible

| Criterio WCAG | Caso de Prueba | Verificación |
|---------------|----------------|--------------|
| 1.1.1 Contenido no textual | Iconos tienen aria-label o texto alternativo | Inspeccionar iconos SVG |
| 1.3.1 Información y relaciones | Tablas tienen headers (th) y scope | Verificar `<th scope="col">` |
| 1.3.2 Secuencia significativa | Orden DOM = orden visual | Tab navigation orden lógico |
| 1.4.3 Contraste (mínimo) | Texto ≥ 4.5:1, grande ≥ 3:1 | axe-core / DevTools |
| 1.4.4 Cambio de tamaño | Zoom 200% sin pérdida funcionalidad | Zoom navegador 200% |
| 1.4.11 Contraste no textual | Bordes, iconos ≥ 3:1 | Verificar bordes inputs, botones |

### 4.2 Operable

| Criterio WCAG | Caso de Prueba | Verificación |
|---------------|----------------|--------------|
| 2.1.1 Teclado | Toda funcionalidad accesible por teclado | Tab/Shift+Tab, Enter, Escape, Flechas |
| 2.1.2 Sin trampas de teclado | No hay foco atrapado | Modal: Escape cierra, focus trap |
| 2.4.3 Orden de foco | Orden de tab lógico | Tab sequence visual |
| 2.4.7 Foco visible | Focus outline visible | :focus-visible styles |
| 2.5.3 Etiqueta en nombre | Labels coinciden con nombre accesible | `<label for="">` + `aria-label` |

### 4.3 Comprensible

| Criterio WCAG | Caso de Prueba | Verificación |
|---------------|----------------|--------------|
| 3.1.1 Idioma | `lang="es"` en html | `<html lang="es">` |
| 3.2.1 En foco | No cambios inesperados al focar | No auto-submit en focus |
| 3.2.2 En entrada | No cambios inesperados en input | No navegación automática |
| 3.3.1 Identificación de errores | Errores descritos en texto | Mensajes de error claros |
| 3.3.2 Etiquetas/instrucciones | Inputs tienen labels | `<label for="id">` |

### 4.4 Robusto

| Criterio WCAG | Caso de Prueba | Verificación |
|---------------|----------------|--------------|
| 4.1.1 Sintaxis | HTML válido | Validador W3C / DevTools |
| 4.1.2 Nombre/rol/valor | Componentes ARIA correctos | `role`, `aria-*` attributes |

---

## 5. Herramientas de Prueba Automatizada

### 5.1 Accesibilidad
```bash
# axe-core en tests frontend
npm install --save-dev @axe-core/playwright
# En tests:
import { injectAxe, checkA11y } from '@axe-core/playwright'
await checkA11y(page)
```

### 5.2 Cross-browser (Playwright)
```bash
# playwright.config.ts
projects: [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  { name: 'Mobile Safari', use: { ...devices['iPhone 13'] } },
]
```

### 5.3 Responsive (Chrome DevTools)
- Device Toolbar (Ctrl+Shift+M)
- Presets: iPhone SE, iPhone 13 Pro, iPad, Galaxy S20
- Network throttling: Fast 3G / Slow 3G / Offline

---

## 6. Matriz de Ejecución

| Prueba | Chrome | Firefox | Safari | Edge | Chrome Mobile | Safari iOS |
|--------|--------|---------|--------|------|---------------|------------|
| TC-COMP-001 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-002 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-003 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-004 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-005 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-006 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-007 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-008 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-009 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-010 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-011 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| TC-COMP-012 | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

### Accesibilidad (axe-core)
| Criterio | Chrome | Firefox | Safari |
|----------|--------|---------|--------|
| 1.1.1 | ☐ | ☐ | ☐ |
| 1.3.1 | ☐ | ☐ | ☐ |
| 1.4.3 | ☐ | ☐ | ☐ |
| 2.1.1 | ☐ | ☐ | ☐ |
| 2.4.7 | ☐ | ☐ | ☐ |
| 4.1.2 | ☐ | ☐ | ☐ |

---

## 7. Criterios de Aceptación

### 7.1 Compatibilidad
- [ ] 100% casos críticos pasan en Chrome, Firefox, Edge (Desktop)
- [ ] 100% casos críticos pasan en Safari (macOS)
- [ ] 100% casos críticos pasan en Chrome/Safari móvil
- [ ] 0 errores de consola JavaScript en carga inicial
- [ ] 0 errores de red (4xx, 5xx) en flujos principales

### 7.2 Accesibilidad
- [ ] 0 violaciones WCAG 2.1 AA (axe-core score 100%)
- [ ] Navegación 100% por teclado
- [ ] Contraste ≥ 4.5:1 en todos los textos
- [ ] Focus visible en todos los elementos interactivos
- [ ] Screen reader (NVDA/VoiceOver) navega correctamente

### 7.3 Responsive
- [ ] 0 overflow horizontal en móviles
- [ ] Touch targets ≥ 44x44px
- [ ] No solapamiento de elementos en breakpoints
- [ ] Imágenes/responsive no rompen layout

---

## 8. Herramientas y Entorno de Prueba

### 8.1 Entorno Recomendado
```bash
# Node.js para frontend tests
node >= 22.0.0
npm >= 10.0.0

# Python para backend tests
python >= 3.11
pytest >= 8.0.0

# Playwright para cross-browser
npx playwright install chromium firefox webkit
npx playwright install-deps
```

### 8.2 Ejecución Automatizada (CI)
```yaml
# .github/workflows/compatibility.yml
jobs:
  compatibility:
    strategy:
      matrix:
        browser: [chromium, firefox, webkit]
        os: [ubuntu-latest, macos-latest, windows-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: cd frontend && npm ci
      - run: npx playwright install ${{ matrix.browser }}
      - run: npx playwright test --project=${{ matrix.browser }}
```

---

## 9. Registro de Resultados

| Fecha | Navegador | SO | Probador | Estado | Observaciones |
|-------|-----------|----|----------|--------|---------------|
| | Chrome 120 | Windows 11 | | | |
| | Firefox 115 | Ubuntu 22.04 | | | |
| | Safari 17 | macOS 14 | | | |
| | Chrome Mobile | Android 14 | | | |
| | Safari Mobile | iOS 17 | | | |

---

## 10. Firmas

| Rol | Nombre | Firma | Fecha |
|-----|--------|-------|-------|
| QA Lead | | | |
| Frontend Lead | | | |
| Backend Lead | | | |
| Profesor BD II | | | |
| Profesor IS | | | |

---

*Documento generado como parte de E10-06. Ejecutar antes de la defensa académica final.*