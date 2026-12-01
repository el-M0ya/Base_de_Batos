<!-- converted from CP4_IS_Patrones de diseño-Orientation.docx -->

Clase práctica
Tema: Patrones de diseño orientado a objetos
Dados los problemas descritos a continuación:
1. Sistema de Creación de Personajes de Videojuegos
Problema: Una aplicación de videojuegos necesita crear personajes y equipamiento que sean visualmente consistentes con diferentes eras históricas (Edad Media, Era Futurista). Cada era tiene sus propias variantes de armas y armaduras que deben coordinarse. No se pueden mezclar elementos de diferentes eras en un mismo personaje.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Factory Method simple o Builder?
Implementa con al menos 3 eras (Medieval, Futurista, Antigua) y 4 familias de productos (Arma, Armadura, Montura, Habilidad especial).
Integra con Prototype para clonar personajes predefinidos y con Singleton para el catálogo de fábricas.
Calcula el número de clases si se usara herencia directa vs. Abstract Factory. ¿Cómo escala con N eras y M productos?
Restricción: El sistema debe cargar las fábricas dinámicamente desde un archivo de configuración (XML/JSON) sin recompilar.
### 2. Sistema de Personalización de Bebidas
Problema: Una cafetería quiere un sistema flexible donde los clientes puedan personalizar sus bebidas base (Café, Té, Chocolate) añadiendo múltiples complementos (Leche, Azúcar, Crema, Canela, Sirope). El costo debe calcularse dinámicamente según los complementos elegidos, y se debe poder añadir cualquier combinación de complementos.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar herencia múltiple o Strategy?
Implementa con al menos 3 bebidas base y 6 complementos. Debe soportar doble porción de un complemento (ej. doble azúcar).
Analiza: ¿Qué problema tiene el Decorator si se quieren aplicar descuentos por combinaciones (ej. Leche + Canela = 10% off)? ¿Cómo lo resolverías?
Mide el número de objetos creados para una bebida con 5 complementos. ¿Es aceptable en un sistema de alta concurrencia? Propón una alternativa con Flyweight si es necesario.
Restricción: El sistema debe persistir el pedido en base de datos y reconstruir la bebida desde el registro (¿cómo se serializa un Decorator?).
### 3. Sistema de Análisis de Documentos
Problema: Un software de procesamiento de documentos necesita realizar diferentes operaciones sobre elementos del documento (Párrafos, Tablas, Imágenes). Se requieren operaciones como: exportar a HTML, contar palabras, validar accesibilidad. El sistema debe ser extensible para añadir nuevas operaciones sin modificar las clases de los elementos.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Strategy o polimorfismo simple?
Implementa con 4 tipos de elementos (Párrafo, Tabla, Imagen, Lista) y 3 operaciones (ExportarHTML, ContarPalabras, ValidarAccesibilidad).
Integra con Composite para manejar documentos jerárquicos (secciones con subsecciones) y con Iterator para recorrer elementos.
Compara: Visitor vs. añadir métodos a cada elemento. ¿Cuándo conviene cada uno? Usa la métrica de "número de cambios por nueva operación".
Restricción: Las operaciones deben poder ejecutarse en paralelo sobre diferentes secciones del documento (considera concurrencia y estado mutable del Visitor).
### 4. Sistema de Navegación GPS
Problema: Una aplicación de navegación necesita ofrecer diferentes métodos para calcular rutas: más rápida, más corta, evitar autopistas, ruta panorámica. Los usuarios deben poder cambiar entre estos métodos dinámicamente, y el sistema debe ser fácil de extender con nuevos algoritmos de ruteo.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Template Method o State?
Implementa con 5 estrategias: Rápida, Corta, EvitarAutopistas, EvitarPeajes, Ecológica. Cada una con algoritmos simulados.
Analiza: ¿Qué diferencia hay entre Strategy y State? ¿Podría el contexto cambiar de estrategia dinámicamente según tráfico en tiempo real?
Integra con Observer para notificar cambios de ruta al usuario y con Decorator para añadir funcionalidades como "evitar zonas peligrosas" sobre cualquier estrategia.
Restricción: Las estrategias deben poder cargarse como plugins en tiempo de ejecución (reflexión).
### 5. Sistema de Gestión de Archivos Pesados
Problema: Una aplicación de gestión de documentos maneja archivos muy grandes (videos HD, datasets científicos) que consumen mucha memoria. Estos archivos solo deben cargarse completamente cuando sea estrictamente necesario para su visualización o procesamiento.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Lazy Initialization simple o Virtual Proxy vs. Protection Proxy?
Implementa con 3 tipos de archivos (VideoHD, DatasetCientífico, ImagenSatelital) y un Proxy que cargue bajo demanda.
Analiza: ¿Qué pasa con la concurrencia si dos hilos acceden al mismo Proxy? ¿Cómo evitar cargas duplicadas? (Double-checked locking, synchronized).
Mide el ahorro de memoria con y sin Proxy para 100 archivos de 1GB. ¿Cuál es el trade-off entre latencia y memoria?
Restricción: El Proxy debe registrar métricas de uso (tiempos de carga, accesos) sin afectar la interfaz.
### 6. Sistema de Control de Tráfico Aéreo
Problema: En un aeropuerto, múltiples aviones necesitan comunicarse para coordinar aterrizajes, despegues y cambios de altitud. La comunicación directa entre aviones crearía un caos de dependencias. Se necesita un punto central de coordinación.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Observer o Pub/Sub directo?
Implementa con 10 aviones, 3 torres de control y mensajes de aterrizaje, despegue y cambio de altitud.
Analiza: ¿Qué pasa si la torre de control falla? ¿Cómo añadir redundancia sin romper el patrón? ¿Es un punto único de fallo?
Integra con Command para encapsular solicitudes y con State para modelar estados del avión (en vuelo, aterrizando, en tierra).
Restricción: El sistema debe manejar mensajes concurrentes y garantizar orden FIFO por avión.
### 7. Sistema de Home Theater
Problema: Un sistema de home theater tiene múltiples componentes complejos (Amplificador, ReproductorDVD, Proyector, Pantalla, Luces). Los usuarios encuentran difícil operar todos estos componentes por separado para actividades comunes como "ver una película".
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Mediator o un simple método estático?
Implementa con 6 componentes y 3 actividades: VerPelícula, EscucharMúsica, JugarVideojuego.
Analiza: ¿Qué pasa si se quiere añadir una nueva actividad sin modificar el Facade? ¿Cómo lo resuelves con Command o Strategy?
Integra con Singleton para el Facade y con Observer para notificar cuando un componente cambia de estado.
Restricción: El Facade debe poder configurarse desde un archivo YAML para definir secuencias de actividades.
### 8. Sistema de Integración de Pagos
Problema: Una empresa necesita migrar de un sistema legacy de procesamiento de pagos a un nuevo servicio moderno. El código existente tiene múltiples llamadas al sistema legacy y no se puede reescribir todo inmediatamente. El nuevo servicio tiene una interfaz diferente.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Bridge o Facade?
Implementa con 2 sistemas legacy (PayPalOld, BankTransferOld) y 1 nuevo (StripeModern). Adapta ambos a una interfaz común.
Analiza: ¿Qué diferencia hay entre Adapter y Bridge? ¿Cuándo usarías cada uno? ¿Qué pasa si el nuevo servicio cambia su API?
Integra con Factory Method para crear adaptadores según configuración y con Proxy para cachear respuestas de pago.
Restricción: El sistema debe registrar auditoría de todas las transacciones sin modificar los adaptadores (usa Decorator).

### 9. Sistema de Notificaciones de Bolsa
Problema: Una plataforma de trading necesita notificar automáticamente a miles de clientes cuando ciertas acciones alcanzan precios específicos. Los clientes quieren suscribirse a diferentes acciones y umbrales, y recibir notificaciones inmediatas.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Mediator o polling?
Implementa con 5 acciones, 1000 clientes y umbrales personalizados. Notificaciones por email, SMS y push.
Analiza: ¿Qué pasa si un cliente no puede ser notificado? ¿Cómo evitar bloquear el hilo principal? ¿Observer es síncrono o asíncrono?
Evalúa el rendimiento con 1M de clientes. ¿Cómo cambia el orden de complejidad? Propón Observer con Thread Pool o Reactive Streams.
Restricción: El sistema debe garantizar entrega "at-least-once" y persistir notificaciones fallidas.
### 10. Editor de Texto de Alto Rendimiento
Problema: Un editor de texto necesita mostrar documentos con decenas de miles de caracteres. Cada carácter tiene propiedades de formato (fuente, tamaño, color), pero crear un objeto completo por cada carácter consumiría demasiada memoria, especialmente cuando muchos caracteres comparten el mismo formato.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Singleton por formato o caché simple?
Implementa con 10,000 caracteres y 5 formatos distintos. Usa Flyweight para propiedades intrínsecas y extrínsecas.
Analiza: ¿Qué pasa si se edita un formato? ¿Cómo afecta a todos los caracteres que lo comparten? ¿Inmutabilidad es obligatoria?
Mide el ahorro de memoria real. ¿Cuántos objetos se crean con y sin Flyweight? ¿Qué pasa si cada carácter tiene formato único?
Restricción: El editor debe soportar undo/redo de 1000 pasos sin consumir memoria excesiva (considera Command + Memento + Flyweight).
### 11. Sistema de Gestión de una Cadena de Suministro Global
Problema: Una empresa multinacional maneja una cadena de suministro con múltiples proveedores, centros de distribución y métodos de transporte (marítimo, aéreo, terrestre). Cada tipo de transporte tiene sus propias reglas de empaque, documentación y costos. La empresa necesita que los objetos de una misma familia logística (ej. "Envío Marítimo" con su "Documentación Marítima" y su "Seguro Marítimo") sean consistentes entre sí, y que no se mezclen elementos de diferentes modalidades en un mismo envío. Además, en el futuro se planea añadir nuevas modalidades como "transporte ferroviario" o "drones de entrega".
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Factory Method simple o Builder?
Implementa con al menos 3 modalidades (Marítimo, Aéreo, Terrestre) y 4 familias de productos (Empaque, Documentación, Seguro, Rastreo). Cada producto debe tener al menos 2 variantes por modalidad.
Integra con Prototype para clonar envíos predefinidos (ej. "Envío estándar marítimo") y con Singleton para el catálogo de fábricas logísticas. ¿Cómo afecta el clonado a la consistencia de las familias?
Calcula el número de clases si se usara herencia directa vs. Abstract Factory. ¿Cómo escala con N modalidades y M productos? ¿Qué pasa si N=10 y M=8? ¿Es viable la herencia directa?
Restricción: El sistema debe cargar las fábricas dinámicamente desde un archivo de configuración (XML/JSON) sin recompilar. Además, cada fábrica debe validar que los productos que crea sean compatibles entre sí (ej. un envío marítimo no puede usar seguro aéreo).
## 12. Sistema de Procesamiento de Transacciones Bancarias
Problema: Un banco necesita procesar diferentes tipos de transacciones (depósito, retiro, transferencia, pago de servicios) sobre distintas cuentas (ahorro, corriente, inversión). Cada transacción debe poder ejecutarse, revertirse (rollback) y auditarse. El sistema debe permitir añadir nuevas operaciones (ej. "congelar cuenta", "calcular intereses") sin modificar las clases de las cuentas ni de las transacciones existentes. Además, algunas operaciones deben poder ejecutarse en paralelo sobre diferentes cuentas, pero manteniendo consistencia cuando afectan a la misma cuenta.
Identifica el patrón de diseño más adecuado, justifica tu selección basándote en las características del problema y explica la propuesta de solución considerando las clases que intervienen y las relaciones entre ellas. ¿Por qué no usar Strategy o polimorfismo simple?
Implementa con 4 tipos de elementos (CuentaAhorro, CuentaCorriente, CuentaInversión, CuentaEmpresarial) y 3 operaciones (EjecutarTransacción, RevertirTransacción, AuditarTransacción). Cada operación debe comportarse de manera diferente según el tipo de cuenta.
Integra con Composite para manejar grupos de cuentas (ej. "Cuentas de una sucursal") y con Iterator para recorrer las transacciones de una cuenta. ¿Cómo afecta el Composite a la ejecución de operaciones sobre grupos?
Compara: Visitor vs. añadir métodos a cada elemento. ¿Cuándo conviene cada uno? Usa la métrica de "número de cambios por nueva operación" y "número de cambios por nuevo tipo de elemento". ¿Qué pasa si el número de operaciones crece mucho más rápido que el número de tipos de cuenta?
Restricción: Las operaciones deben poder ejecutarse en paralelo sobre diferentes cuentas (considera concurrencia y estado mutable del Visitor). Además, el sistema debe garantizar que las transacciones sobre una misma cuenta sean atómicas y consistentes (¿cómo lo resuelves con el patrón elegido?).

