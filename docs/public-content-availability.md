# Contenido público persistente: operación y validación

## Arquitectura
Supabase sigue siendo la fuente oficial. El cliente anónimo consulta exclusivamente columnas públicas con RLS y filtros existentes. Cada proceso Node restaura snapshots validados al arrancar; las visitas solo leen memoria, con clonación y filtros temporales. No hay HTTP remoto en los getters públicos. No se añade caché persistente de Next, Redis ni servicios externos.

Un único sincronizador por proceso, iniciado en instrumentation, trabaja incluso sin visitas. Dos operaciones simultáneas como máximo; una operación por recurso, sin compartir cancelaciones entre recursos. Presupuesto agregado de **12 segundos**, incluyendo paginación, cuerpo y un único reintento transitorio con espera cancelable de 150–300 ms. Respeta Retry-After hasta un segundo; esperas mayores no se reintentan. Tras fallos, backoff desde 15 s hasta cuatro intervalos, sin cambiar confirmedAt. Los 12 s corresponden a una operación HTTP completa, no al ciclo de 14 recursos. La persistencia (colas, fsync y rename) queda fuera de ese presupuesto: un disco lento puede retrasar sincronización, arranque y barreras administrativas; no se promete un límite total de disco. Las visitas con snapshots ya cargados no esperan ese trabajo. Los presupuestos de Auth/administración/escrituras permanecen intactos. Las escrituras no tienen reintentos.

El build fuerza PUBLIC_CONTENT_SYNC=disabled, incluso si el entorno pide enabled. Pruebas integradas usan exclusivamente un servidor HTTP loopback y credenciales ficticias. En desarrollo habilitar explícitamente PUBLIC_CONTENT_SYNC=enabled, PUBLIC_CONTENT_DIR y PUBLIC_CONTENT_ENV; cambiar de proyecto/clave exige reiniciar el proceso.

## Política centralizada
| Recursos | Sincronización | Máxima antigüedad desde éxito |
|---|---|---|
| Planes Internet, instalación/configuración pública, Play comercial, Mesh | 5 min | 30 días |
| FAQ general/Play, contacto, redes | 15 min | 90 días |
| Noticias comunes | 5 min | 7 días |
| Artículo comercial de Mesh (mismo catálogo e invalidación de noticias) | 5 min | 30 días |
| Eventos | 5 min | 24 h; próximos eventos se filtran al leer |
| Promociones y alertas | 1 min | 10 min y nunca después del vencimiento |

Después de 24 h los precios comerciales llevan “sujetos a confirmación comercial”. Superado el máximo se omiten precios y se muestra indisponibilidad/consulta segura. Nunca se fabrican precios ni contactos. Un conjunto vacío confirmado sustituye el anterior; un error técnico nunca se publica como conjunto vacío válido. Una sección voluntariamente vacía puede desaparecer, conservando el comportamiento administrativo.

El catálogo de noticias también transporta el artículo comercial identificado por content_module=mesh_pricing. Se conserva internamente hasta 30 días para que Mesh no pierda su página a los siete días; las noticias comunes se filtran a los siete días tanto en la caché como en sus loaders. El listado editorial señala indisponibilidad después de siete días, aunque el detalle comercial de Mesh siga disponible. No hay un segundo respaldo ni invalidación independiente que pueda restaurar una noticia retirada.

No se puede conocer una retirada hecha directamente en Supabase mientras está inaccesible: una copia puede seguir visible hasta su límite. Es una concesión explícita de continuidad aprobada para este cambio. Una retirada confirmada desde esta instancia del administrador sí invalida inmediatamente. Denegaciones de autorización/configuración invalidan el dominio y persisten su retirada, sin usar el respaldo para eludir permisos.

## Persistencia y límites
- Volumen nombrado **conectar-web-public-content** montado en /app/.public-content.
- Dockerfile fija explícitamente USER 1001:1001, usuario nextjs y grupo nodejs (adduser -G nodejs). Directorio inicial 1001:1001, modo 0700; JSON/temporales 0600. La coherencia del código está comprobada; la ejecución real en Docker está pendiente.
- Namespace SHA-256 de entorno + URL normalizada + clave pública; ningún secreto se guarda en los JSON.
- Un archivo por dominio (10) y health.json. Máximo 2 MiB por archivo, 16 recursos por dominio, 32 recursos registrados; catálogo remoto máximo 10.000 filas / 1,5 MiB por recurso. No se trunca silenciosamente.
- Escritura temporal exclusiva, fsync, rename atómico, fsync del directorio en Linux; checksum y esquema al recuperar. Archivo corrupto, sobredimensionado, de otro entorno o con datos inválidos nunca se sirve.
- Un namespace ocupa como máximo aproximadamente 22 MiB más temporales y memoria/clones. Rotaciones de claves generan namespaces nuevos: revisar y retirar manualmente namespaces obsoletos y temporales de procesos interrumpidos durante mantenimiento, con el servicio detenido. No borrar el namespace activo.
- Snapshot corrupto/ausente: sección segura y sincronización posterior. No existe segunda copia histórica: una corrupción durante una caída deja ese dominio sin respaldo. En una sincronización fallida de disco se conserva el último dato confirmado en memoria. Una invalidación administrativa, en cambio, lo retira inmediatamente; si falla su persistencia previa, no se envía SQL y no se restaura el dato en memoria. Si falla la barrera posterior, el resultado queda incierto y no se confirma éxito. Salud degradada visible.
- .gitignore y .dockerignore excluyen .public-content. Nunca copiar snapshots reales al repositorio ni a la imagen.

### Mutaciones y carreras
Antes de enviar una mutación pública se persiste un tombstone vacío con una revisión nueva. Si falla ese paso, no se envía la escritura. Al finalizar, confirmada, rechazada o incierta, se vuelve a invalidar y se programa la reconciliación anónima. Las mutaciones paralelas mantienen el dominio bloqueado hasta finalizar todas. Una respuesta de lectura anterior no puede publicarse ni persistirse después del cambio de revisión. Los tombstones se encolan sin predicado de descarte y se reconocen solo después de persistir; un retorno false se trata como error. Comparten la cola serial de cada dominio con el contenido: ninguna marca vieja puede adelantarse a contenido nuevo encolado después. Solo las copias de contenido obsoleto pueden descartarse por revisión. El tombstone sobrevive a reinicios; la garantía presupone fsync/rename correctos del almacenamiento y un solo escritor.

Los lotes Configuración/Mesh preservan además su invalidación individual. Un error incierto nunca se convierte en éxito, no se reintenta y no dispara eliminación compensatoria de imágenes. Si falla la invalidación final, el administrador recibe un resultado incierto. No cambia autenticación, roles, cookies o RLS.

**Límite de despliegue:** se admite una sola instancia escritora de Node sobre este volumen. El formato no es un protocolo distribuido. No ejecutar réplicas, PM2 cluster ni warmup simultáneo con el servidor activo compartiendo volumen. Requeriría coordinación adicional. Cambios externos al panel se detectan en el siguiente ciclo. La memoria de un proceso no recibe invalidaciones de otro proceso.

## Salud privada y observabilidad
Eventos JSON: public_content_synced/recovered/sync_failed/invalidated, public_snapshot_restore/persistence_error/health_write_failed, errores de configuración/arranque. No se registran cuerpos, URLs, credenciales ni tokens. Incluyen recurso, dominio, duración, confirmedAt, cantidad y fallos consecutivos.

Contrato único en src/lib/supabase/public-content-contract.mjs: 14 identidades, dominios, columnas públicas, validadores y políticas. No se selecciona ni persiste author_id; las copias antiguas se proyectan a campos públicos y se reescriben sin cambiar confirmedAt. El DTO de UI conserva author_id:null solo por compatibilidad de tipos, sin transportar el identificador interno.

health.json usa esquema 2, contrato 1 e identidad instanceId/proceso/startedAt; se actualiza cada 30 s: origen y disponibilidad por recurso, edad derivable de confirmedAt, errores, revisiones y persistencia. No existe endpoint público de diagnóstico.
- node scripts/content-health.mjs: comprueba snapshots críticos (incluido el artículo comercial de Mesh y el precio de instalación, no solo la existencia de sus catálogos) y heartbeat menor de 90 s, checksum, revisión, edad y contenido no vacío. Rechaza contenidos comerciales críticos de más de 24 h para habilitar un nuevo despliegue, aunque el sitio ya operativo los pueda mostrar marcados.
- node scripts/content-health.mjs --all: exige exactamente las 14 identidades, sin duplicados/desconocidos, ready=true, versiones compatibles y metadatos coincidentes con el contrato. Revalida DTO, columnas permitidas, checksum, revisión, antigüedad y visibilidad. Los opcionales pueden estar legítimamente vacíos, pero deben tener una copia confirmada. Un conjunto incompleto nunca aprueba el gate.
- HTTP 200 por sí solo no implica salud comercial.
- Un catálogo crítico voluntariamente vacío bloquea el gate conservador de publicación: revisar la decisión comercial; no inventar datos para pasarlo.

## Procedimiento de candidato y publicación (NO ejecutado)

Este procedimiento requiere primero aprobación y ensayo real en Docker/Ubuntu. No autoriza producción. Se ejecuta desde un checkout exclusivo de disponibilidad, revisado y limpio: **no construir desde este árbol local que también contiene Corporativo**. `.dockerignore` no separa cambios funcionales ni rediseños. La imagen debe contener únicamente el inventario de disponibilidad de este documento y las etapas previamente aprobadas.

### 1. Preflight y escritor único

- Coordinar una ventana sin cambios administrativos ni cambios directos en Supabase, desde el precalentamiento hasta validar el nuevo contenedor. Las visitas normales continúan.
- Confirmar Nginx apuntando a `127.0.0.1:3001`, servicio Compose `conectar-web` y contenedor actual `conectar-web`.
- Conservar el contenedor actual, su imagen exacta, su proyecto Compose y su configuración. No ejecutar `down`, `rm`, `prune`, `volume rm` ni `down -v`.
- Verificar `.env` y argumentos de build contra el entorno efectivo actual **sin imprimir valores**. No asumir que el archivo contiene todas las variables de un contenedor creado manualmente. Una diferencia requiere resolver la configuración antes de continuar.
- No usar réplicas, cluster ni otro proceso Node sobre el mismo volumen. Un lock de PID no garantiza exclusión entre contenedores ni recuperación después de un crash; no se añadió esa falsa garantía. La exclusión es una condición operativa obligatoria, no una protección automática.

Variables de la sesión Bash, sin secretos:

```bash
set -euo pipefail
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OLD=conectar-web
STAGE_PROJECT="conectar-stage-$STAMP"
RELEASE_PROJECT="conectar-release-$STAMP"
RELEASE_IMAGE="conectar-web:availability-$STAMP"
WARM="conectar-warmup-$STAMP"
CANDIDATE="conectar-candidate-$STAMP"
PROBE="conectar-permissions-$STAMP"
ROLLBACK="conectar-web-rollback-$STAMP"
CACHE_VOLUME=conectar-web-public-content
OLD_IMAGE="$(docker inspect --format '{{.Image}}' "$OLD")"
docker inspect --format '{{.State.Status}} {{.HostConfig.RestartPolicy.Name}}' "$OLD"
docker inspect --format '{{json .Mounts}}' "$OLD"
```

Si el volumen objetivo ya está montado por algún contenedor en ejecución, **no compartirlo**: usar un volumen nuevo por release, conservando intacto el anterior. Esto permite probar el candidato sin interrumpir una versión que ya sincroniza snapshots.

```bash
if [ -n "$(docker ps -q --filter "volume=$CACHE_VOLUME")" ]; then
  CACHE_VOLUME="conectar-web-public-content-$STAMP"
fi
# Crear solo si no existe. Si existe, inspeccionar su procedencia y aprobar su reutilización.
if ! docker volume inspect "$CACHE_VOLUME" >/dev/null 2>&1; then
  docker volume create "$CACHE_VOLUME"
fi
test -z "$(docker ps -q --filter "volume=$CACHE_VOLUME")"
```

Helper Compose: conserva `compose.yml`, su `.env` y Nginx; solo sustituye imagen, política de reinicio y volumen externo. La separación de proyectos evita que Compose recree o elimine el contenedor de rollback por sus etiquetas anteriores. Las ejecuciones one-off no publican los puertos del servicio salvo cuando se solicita explícitamente.

```bash
RESTART_POLICY=no
dc() {
  local project="$1"; shift
  printf 'services:\n  conectar-web:\n    image: "%s"\n    restart: "%s"\nvolumes:\n  public-content:\n    external: true\n    name: "%s"\n' \
    "$RELEASE_IMAGE" "$RESTART_POLICY" "$CACHE_VOLUME" |
    docker compose --project-name "$project" --file compose.yml --file - "$@"
}
dc "$STAGE_PROJECT" build conectar-web
docker image inspect --format '{{.Config.User}}' "$RELEASE_IMAGE"
# Debe indicar 1001:1001. No usar chmod 777.
```

### 2. Permisos y precalentamiento sin detener el servicio actual

Docker inicializa un volumen nuevo desde el directorio de la imagen, propietario 1001:1001, modo 0700. Comprobarlo ejecutando como el usuario real, sin privilegios. La prueba crea y elimina exclusivamente su propio archivo temporal; no borra snapshots.

```bash
dc "$STAGE_PROJECT" run --name "$PROBE" --no-deps \
  -e PUBLIC_CONTENT_SYNC=disabled conectar-web node --input-type=module -e '
import {open,rename,readFile,unlink,stat} from "node:fs/promises";
import {randomUUID} from "node:crypto";
const root=process.env.PUBLIC_CONTENT_DIR, s=await stat(root);
if(process.getuid()!==1001||process.getgid()!==1001||s.uid!==1001||s.gid!==1001||(s.mode&0o077))throw Error("OWNER_OR_MODE");
const first=root+"/.probe-"+randomUUID(),second=first+".renamed";
try {
 const file=await open(first,"wx",0o600);try{await file.writeFile("probe");await file.sync();}finally{await file.close();}
 await rename(first,second);
 const dir=await open(root,"r");try{await dir.sync();}finally{await dir.close();}
 if(await readFile(second,"utf8")!=="probe")throw Error("READBACK");
 console.log("permissions-and-atomic-io-ok");
}finally{await unlink(first).catch(()=>{});await unlink(second).catch(()=>{});}
'
test -z "$(docker ps -q --filter "volume=$CACHE_VOLUME")"
dc "$STAGE_PROJECT" run --name "$WARM" --no-deps conectar-web node scripts/content-warmup.mjs
test "$(docker inspect --format '{{.State.ExitCode}}' "$WARM")" = 0
test -z "$(docker ps -q --filter "volume=$CACHE_VOLUME")"
```

Si falla el propietario o el modo, detener el procedimiento. Corregir únicamente el directorio nuevo autorizado, con el servicio detenido; no aplicar chown recursivo sobre un volumen existente desconocido. Un precalentamiento fallido no habilita el candidato, aunque exista un health.json antiguo. Presupuesto de sondeo de 180 s (configurable 1–600 s), más el cierre del hijo; una operación de disco bloqueada puede excederlo porque no es HTTP cancelable. Exige los 14 recursos y la identidad del hijo actual, y entrega el volumen solo tras observar su salida. Un cierre forzado o sin confirmación falla.

### 3. Candidato privado y validación comercial

```bash
test -z "$(docker ps -q --filter "volume=$CACHE_VOLUME")"
dc "$STAGE_PROJECT" run -d --name "$CANDIDATE" --no-deps \
  --publish 127.0.0.1:3002:3000 conectar-web
```

Esperar salud del proceso **actual**, no el heartbeat del precalentamiento. Repetir hasta 90 s; una respuesta no saludable detiene la publicación. Este helper también se usa después del reemplazo:

```bash
health_current() {
  local container="$1" started
  started="$(docker inspect --format '{{.State.StartedAt}}' "$container")"
  docker exec "$container" node --input-type=module -e '
import {contentHealth} from "./scripts/content-health.mjs";
const result=await contentHealth(process.env,true,{processId:1,notBefore:Date.parse(process.argv[1])});
console.log(JSON.stringify(result));
process.exitCode=result.ready?0:1;
' "$started"
}
health_current "$CANDIDATE"
curl --fail --silent --show-error http://127.0.0.1:3002/ >/dev/null
curl --fail --silent --show-error http://127.0.0.1:3002/conectar-play >/dev/null
curl --fail --silent --show-error http://127.0.0.1:3002/noticias/wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar >/dev/null
```

Comparar configuración efectiva sin exponer valores (solo nombres de diferencias); detenerse ante diferencias ajenas a las variables internas enumeradas:

```bash
python3 - "$OLD" "$CANDIDATE" <<'PY'
import json, subprocess, sys
def env(name):
    data=json.loads(subprocess.check_output(["docker","inspect",name]))[0]
    return dict(row.split("=",1) for row in data["Config"]["Env"])
before,after=map(env,sys.argv[1:])
allowed={"NODE_VERSION","YARN_VERSION","HOSTNAME","PORT","PUBLIC_CONTENT_SYNC","PUBLIC_CONTENT_DIR","PUBLIC_CONTENT_ENV"}
different=sorted(key for key in before.keys()|after.keys() if key not in allowed and before.get(key)!=after.get(key))
print("configuration-differences:",different)
sys.exit(bool(different))
PY
```

Inspeccionar visualmente mediante túnel local autorizado a 3002: precios de Internet e instalación, planes Play, alquiler/compra de Stick, artículo y precios Mesh, FAQ, promociones vigentes, contacto, imágenes y rutas administrativas protegidas. No basta HTTP 200; cotejar valores contra la fuente autorizada sin escrituras de prueba. La salud `--all` debe mostrar exactamente 14 recursos, sin incertidumbre comercial crítica. Las pruebas de caída, corrupción y guardado se realizan con fixtures en preproducción, no destruyendo datos ni bloqueando red de producción.

### 4. Reemplazo breve y rollback inmediato

Solo tras aprobar el candidato y confirmar que no hubo cambios comerciales durante la ventana:

```bash
docker stop "$CANDIDATE"
test -z "$(docker ps -q --filter "volume=$CACHE_VOLUME")"
# Hasta aquí, el contenedor anterior siguió atendiendo en 3001.
docker stop "$OLD"
docker rename "$OLD" "$ROLLBACK"
RESTART_POLICY=unless-stopped
dc "$RELEASE_PROJECT" up -d --no-deps --no-build conectar-web
health_current conectar-web
curl --fail --silent --show-error http://127.0.0.1:3001/ >/dev/null
```

Repetir las verificaciones comerciales y registrar imagen, proyecto, volumen y nombres de rollback sin secretos. No modificar Nginx: conserva 3001. Liberar la ventana administrativa solo después de la aceptación. Hay una interrupción breve entre stop/start; no se promete disponibilidad sin interrupción.

Si falla la nueva instancia, detenerla antes de recuperar la anterior; conservar ambas y todos los volúmenes:

```bash
docker stop conectar-web
docker rename conectar-web "conectar-web-failed-$STAMP"
docker rename "$ROLLBACK" conectar-web
docker start conectar-web
test "$(docker inspect --format '{{.Image}}' conectar-web)" = "$OLD_IMAGE"
curl --fail --silent --show-error http://127.0.0.1:3001/ >/dev/null
```

Si el arranque falló antes de crear el nuevo contenedor, omitir únicamente stop/rename de ese contenedor inexistente. No reutilizar automáticamente el Compose del release para administrar el contenedor restaurado: sus etiquetas siguen perteneciendo al proyecto anterior. La imagen previa puede ignorar snapshots y volver a depender de Supabase; rollback no garantiza por sí solo disponibilidad comercial durante una caída. No borrar candidatos, imágenes o volúmenes hasta una autorización posterior.

Antes de producción ensayar este procedimiento completo, reinicio/recreación, fsync/permisos y rollback en Docker/Ubuntu real.

## Imágenes y otras dependencias
Los JSON contienen rutas, no los binarios de Supabase Storage. Noticias, eventos y promociones pueden perder imágenes durante una caída si Next/Image o el navegador no las tenían cacheadas; las URLs externas de eventos/promociones tienen su propia disponibilidad. La imagen Docker incluye imágenes estáticas del sitio y siguen disponibles. Este cambio no copia Storage ni añade una arquitectura de assets; para garantizar imágenes dinámicas durante una caída hace falta una copia/hosting de assets independiente, pendiente de decisión.

Autogestión, WhatsApp, Speedtest y Play Web siguen siendo servicios externos. Formularios administrativos, cobertura/API y autenticación continúan necesitando sus proveedores y mantienen los límites anteriores.

## Verificación
Las suites cubren timeout/cancelación real, protección administrativa, cookies, respuestas perdidas y Storage; snapshots, reinicio Node separado, corrupciones, aislamiento, vencimiento, respuestas vacías, cambios parciales, carreras, pool y backoff; aplicación Next compilada con HTML comercial, caída, recuperación y reinicio sin backend. Las comprobaciones Docker reales requieren daemon local disponible: no confundir prueba de reinicio Node con recreación real del contenedor ni afirmar una prueba Ubuntu no realizada.

## Inventario exclusivo de disponibilidad (61 archivos)

Se preservaron por SHA-256 los siete archivos preexistentes de Corporativo/Hero/selector/institucional. El inventario siguiente compara contra el estado local anterior a la implementación de disponibilidad, no contra HEAD; incluye esta corrección y excluye esos cambios anteriores. Son 45 archivos existentes y 16 nuevos. Las Etapas 1–3 ya integradas no deben recrearse ni descartarse.

### Archivos existentes modificados (45)

- .dockerignore
- .env.example
- .gitignore
- Dockerfile
- compose.yml
- package.json
- src/app/(public)/conectar-play/page.tsx
- src/app/(public)/page.tsx
- src/app/admin/conectar-play/actions.ts
- src/app/admin/contact/actions.ts
- src/app/admin/events/actions.ts
- src/app/admin/faqs/actions.ts
- src/app/admin/news/actions.ts
- src/app/admin/plans/actions.ts
- src/app/admin/promotions/actions.ts
- src/app/admin/social/actions.ts
- src/components/public/conectar-play-home-section.tsx
- src/components/public/conectar-play-plans.tsx
- src/components/public/mesh-pricing-section.tsx
- src/components/public/plan-card.tsx
- src/components/public/plans-section.tsx
- src/components/public/public-footer.tsx
- src/lib/supabase/conectar-play.ts
- src/lib/supabase/contact-information.ts
- src/lib/supabase/events.ts
- src/lib/supabase/faqs.ts
- src/lib/supabase/mesh-pricing.ts
- src/lib/supabase/news.ts
- src/lib/supabase/promotions.ts
- src/lib/supabase/public-cache-validation.ts
- src/lib/supabase/public-cache.ts
- src/lib/supabase/public-read.ts
- src/lib/supabase/public-result.ts
- src/lib/supabase/public.ts
- src/lib/supabase/server-transport.ts
- src/lib/supabase/server.ts
- src/lib/supabase/site-settings.ts
- src/lib/supabase/sitemap.ts
- src/types/conectar-play.ts
- src/types/mesh-pricing.ts
- src/types/plans.ts
- tests/admin-resilience.test.ts
- tests/public-availability.e2e.mjs
- tests/public-cache.test.ts
- tests/public-resilience.test.ts

### Archivos nuevos (16)

- docs/public-content-availability.md
- scripts/build.mjs
- scripts/content-health.mjs
- scripts/content-warmup.mjs
- src/instrumentation.ts
- src/lib/supabase/plans.ts
- src/lib/supabase/public-content-definitions.ts
- src/lib/supabase/public-content-policy.ts
- src/lib/supabase/public-content-runtime.ts
- src/lib/supabase/public-snapshot-store.ts
- src/lib/supabase/public-sync-fetch.ts
- tests/helpers/public-fixtures.mjs
- src/lib/supabase/public-content-contract.mjs
- tests/public-approval-regression.test.mjs
- tests/helpers/public-approval-fixture.mjs
- tests/helpers/public-snapshot-crash-worker.mjs

## Archivos de esta corrección (18)

- Dockerfile
- docs/public-content-availability.md
- package.json
- scripts/content-health.mjs
- scripts/content-warmup.mjs
- src/lib/supabase/news.ts
- src/lib/supabase/public-cache-validation.ts
- src/lib/supabase/public-cache.ts
- src/lib/supabase/public-content-contract.mjs
- src/lib/supabase/public-content-definitions.ts
- src/lib/supabase/public-content-policy.ts
- src/lib/supabase/public-snapshot-store.ts
- tests/helpers/public-approval-fixture.mjs
- tests/helpers/public-snapshot-crash-worker.mjs
- tests/public-approval-regression.test.mjs
- tests/public-availability.e2e.mjs
- tests/public-cache.test.ts
- tests/public-resilience.test.ts

No incluir en el commit exclusivo de disponibilidad los cambios anteriores de Corporativo: src/app/(public)/corporativo/page.tsx, src/app/(public)/corporativo/corporate-identity.module.css, src/components/public/hero-benefits.tsx, src/components/public/hero-section.tsx, src/components/public/home-corporativo-content.tsx y src/components/public/segment-selector.tsx. institutional-section.tsx permanece idéntico a su estado previo.

## Resultado de la corrección — 2 de diciembre de 2026

| Comprobación | Resultado |
|---|---|
| Regresiones sobre implementación anterior | C1/A1/A2 fallaron como se esperaba; también falló la reproducción C1 con proceso real y precio 300 confirmado |
| Regresiones corregidas | 20 pruebas aprobadas; escenarios negativos de contrato se verifican en subcasos |
| Seis suites unitarias, transporte, administración, caché y resiliencia | 156 aprobadas, 0 fallidas, 0 omitidas |
| Aplicación Next de producción y disponibilidad | 16 aprobadas, 0 fallidas, 0 omitidas |
| Suite histórica, ejecutada contra el mismo servidor aislado | 30 aprobadas, 0 fallidas, 0 omitidas |
| Build de producción dentro de la suite integrada | Aprobado; 0 consultas remotas durante el build |
| Precalentamiento real del servidor Next compilado | 14 recursos, identidad del hijo verificada y salida observada; volumen temporal aislado |
| TypeScript / ESLint / diff-check | Aprobados; ESLint completo y verificación final de los 15 archivos de código de esta corrección sin errores ni advertencias |
| Docker / Ubuntu reales | Pendiente: daemon local no accesible; no se validaron imagen, GID runtime, montaje ni fsync Linux en Docker |
| Archivos protegidos | Siete SHA-256 idénticos al inicio, incluidos los seis de Corporativo e institutional-section.tsx |

La primera ejecución de integración se detuvo correctamente por un error de tipos en el fixture de prueba (NODE_ENV demasiado amplio). Se corrigió la anotación del parámetro del verificador y se repitió completa con éxito; no se alteró la aplicación para eludir esa comprobación. Node mantiene su advertencia de detección de módulos TypeScript y los errores Auth simulados esperados; no se cambió el tipo de paquete ni se añadieron dependencias.

C1, A1 y A2 quedaron corregidos según las regresiones locales. Esto no autoriza producción. Falta ejecutar en Docker/Ubuntu el ensayo documentado de permisos 1001:1001, volumen, corte del proceso, recreación y rollback. No se realizaron accesos ni escrituras de prueba sobre Supabase real o producción.

## Revisión local con el backend configurado por el desarrollador
La sincronización en desarrollo es explícita para que ni compilaciones ni pruebas la activen por accidente. No se modificó .env.local. Desde una terminal PowerShell en el proyecto:

    $env:PUBLIC_CONTENT_SYNC = "enabled"
    $env:PUBLIC_CONTENT_DIR = ".public-content"
    $env:PUBLIC_CONTENT_ENV = "development"
    npm run dev -- --port 3100

Esto habilita lecturas del backend que ya tenga configurado el desarrollador; no es un simulador de fallos. Las suites E2E crean su propio backend loopback y directorios temporales. Docker ya define las variables de ejecución y el montaje persistente en compose.yml.
