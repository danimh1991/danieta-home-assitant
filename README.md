# Danieta · INF-04

**Recuperación parcial verificada.** La primera copia contiene 111 archivos de configuración y recursos, el Compose de producción y un inventario con versiones y hashes. Se recuperaron los 113 archivos byte a byte. Se comprobó la sintaxis de YAML, Python, JSON y JavaScript propio y se rechazó una copia truncada. Queda pendiente arrancar Home Assistant con una copia completa en un entorno aislado.

## Recuperar una versión

Selecciona el commit deseado en un clon de confianza. Necesitas Python 3.12 y el archivo binario de clave de 32 bytes guardado fuera de Git. Conserva otra copia de la clave en un gestor seguro independiente del NAS y del PC. Sin ella no se puede descifrar el archivo.

~~~powershell
python -m pip install cryptography
python proteger.py recuperar ../INF-04-Danieta.key ../restauracion
~~~

El destino debe ser nuevo. El programa autentica la copia con AES-256-GCM antes de extraerla y comprueba los SHA-256 de config. Si falla, descarta el destino parcial. Para comparar versiones, extrae cada una en otra carpeta y usa git diff --no-index entre ambas. Git solo muestra cambios en el binario cifrado.

## Qué falta para recuperar la instalación

- La selección incluye los YAML principales, dashboards, paquetes, plantillas, blueprints, seis componentes propios, tarjetas propias, los JS externos referenciados directamente, planos y la versión de HA.
- Recupera de una copia privada coherente la carpeta completa de configuración, incluidos .storage, secrets.yaml, SERVICE_ACCOUNT.json, autenticación, certificados, recursos adicionales y registros de entidades. Comprueba los datos del Programador, widgets, mandos, modos y plano.
- Restaura también las integraciones externas y los recursos completos de community. Contrasta sus versiones con inventario.json. La copia de Git solo contiene parte de las dependencias.
- Recupera el histórico desde una copia consistente de la base de datos. Confirma la cobertura y fecha del backup y la disponibilidad de su clave de emergencia.
- Revisa por separado servicios auxiliares, acceso remoto, Google Home, Worker, aplicación Android, notificaciones y emparejamientos físicos.

## Ensayo pendiente

1. Anota fecha del backup externo, versión, commit, hora inicial y último dato esperado. Usa una VM desechable con la imagen precargada, sin salida a Internet o a la LAN doméstica, sin radios ni acceso a producción. Accede desde su consola local.
2. Restaura allí una copia completa compatible con el contenedor detenido. Conserva intacto el original. Compara los archivos con la versión descifrada y aplica únicamente los cambios deseados. El Compose recuperado usa la red del anfitrión. No lo arranques en el NAS para el ensayo.
3. En la VM, comprueba el montaje de la copia en /config. Valida la configuración y arranca con la versión indicada en el Compose. Revisa errores, acceso local, usuarios, entidades, paneles, escenas, scripts, programación, gráficas e históricos. Anota las integraciones sin conexión.
4. Apaga la réplica antes de retirar el aislamiento. Valida por separado las conexiones externas y los dispositivos en una ventana controlada sin dos instancias operativas. Registra tiempo de recuperación, pérdida de datos, incidencias y resultado por función antes de cerrar INF-04.

## Actualizar manualmente

Ejecuta desde el repositorio. La carpeta de origen debe tener compose.yaml junto a config. Revisa la selección de exportar.py si incorporas componentes o recursos. Comprueba el contenido local antes de cifrar.

~~~powershell
python exportar.py RUTA_CONFIG ../revision-nueva
python proteger.py cifrar ../INF-04-Danieta.key ../revision-nueva
python proteger.py recuperar ../INF-04-Danieta.key ../comprobacion-nueva
git diff --no-index ../revision-nueva ../comprobacion-nueva
git add copia/danieta.bin
git diff --cached --stat
~~~

Haz commit solo tras comprobar que las carpetas coinciden. El cifrado usa un nonce nuevo en cada ejecución. Compara los datos antes de cifrar para evitar commits sin cambios. Mantén fuera de Git la clave y todas las carpetas descifradas.
