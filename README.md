# SkyRoute v0.3

Abre index.html en un navegador moderno con conexión. Selecciona Itinerario en móvil y Nuevo para iniciar una ruta. Busca una ciudad, selecciona una sugerencia y elige las fechas inclusivas. Cambiar Hasta desplaza las siguientes paradas. Cambiar Desde en una parada intermedia ajusta la estancia anterior. Cada día pertenece a una sola ciudad, hasta 31 días. Se guarda una ruta por navegador y origen.

Pulsa un día para consultar sus horas locales. La previsión abarca hasta 16 días desde hoy en cada destino. La hora de actualización indica la consulta más antigua de las ciudades cargadas en hora del dispositivo. Actualizar fuerza una nueva consulta. Los guiones representan datos ausentes.

Las búsquedas envían texto y las consultas meteorológicas envían coordenadas a [Open-Meteo](https://open-meteo.com/). Datos bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), redondeados y representados con iconos. Imagen generada con IA.

Web estática sin compilación. Para pruebas instala Chrome y ejecuta npm install --no-save --package-lock=false playwright-core@1.51.1 y node check.cjs. El test usa datos simulados. Revisa las condiciones comerciales del alojamiento y la API antes de publicar.

El lápiz de portada cambia el nombre que aparece en el viaje y en el PNG. Déjalo vacío para restablecer el título automático. La portada ilustrada identifica rutas propias. El selector de tema recuerda la preferencia en este navegador. La imagen exportada conserva fondo claro para facilitar la lectura.
