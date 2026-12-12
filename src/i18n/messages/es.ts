import type { Messages } from "./en";

export const es: Messages = {
  seo: {
    project: {
      title: "{name} de {author} · Pixel Kit",
      titleNoAuthor: "{name} · Pixel Kit",
      description:
        "Explora {name}, un diseño de {author} hecho con Pixel Kit. Ábrelo para recorrer cada página del lienzo, directo en tu navegador.",
      descriptionNoAuthor:
        "Explora {name}, un diseño hecho con Pixel Kit. Ábrelo para recorrer cada página del lienzo, directo en tu navegador.",
      imageAlt: "Vista previa de {name}",
      untitled: "Diseño sin título",
    },
    gallery: {
      title: "{name} · Diseños públicos · Pixel Kit",
      description:
        "{count, plural, =0 {Diseños públicos de {name}, hechos con Pixel Kit.} one {Explora # diseño público de {name}, hecho con Pixel Kit. Ábrelo para recorrer cada página desde tu navegador.} other {Explora # diseños públicos de {name}, hechos con Pixel Kit. Abre cualquiera para recorrer cada página desde tu navegador.}}",
      imageAlt: "Diseños públicos de {name}",
    },
    galleryMissing: {
      title: "Galería pública · Pixel Kit",
      description:
        "Esta galería es privada o ya no existe. Pixel Kit es un editor de diseño gratis que funciona en tu navegador.",
    },
    projectMissing: {
      title: "Diseño compartido · Pixel Kit",
      description:
        "Este diseño es privado o ya no existe. Pixel Kit es un editor de diseño gratis que corre en tu navegador.",
    },
    login: {
      title: "Inicia sesión · Pixel Kit",
      description:
        "Inicia sesión en Pixel Kit y sigue diseñando en tu navegador, a mano o con IA por MCP.",
    },
    privacy: {
      title: "Política de privacidad · Pixel Kit",
      description:
        "Qué datos guarda Pixel Kit, para qué, con quién se comparten y cómo borrar tu cuenta.",
    },
    security: {
      title: "Seguridad y privacidad · Pixel Kit",
      description:
        "Qué puede ver y hacer el conector de Pixel Kit, cómo inicia sesión, cómo revocarlo y los límites de los asistentes de IA.",
    },
    securityContact: {
      title: "Contacto de seguridad · Pixel Kit",
      description:
        "Cómo reportar un problema de seguridad en Pixel Kit y qué esperar.",
    },
    connect: {
      title: "Conecta Pixel Kit con Claude y ChatGPT · Pixel Kit",
      description:
        "Paso a paso: añade el conector de Pixel Kit a Claude o ChatGPT para que tu asistente de IA diseñe en tu lienzo.",
    },
    terms: {
      title: "Términos de uso · Pixel Kit",
      description:
        "Los términos simples para usar Pixel Kit, el editor de diseño que funciona en tu navegador.",
    },
    app: {
      title: "Pixel Kit",
      description: "Tus proyectos, assets y equipos de Pixel Kit.",
    },
    editor: {
      title: "{name} · Pixel Kit",
      fallbackTitle: "Editor · Pixel Kit",
    },
  },
  common: {
    navigating: "Cargando la página",
    homeLink: "Inicio de Pixel kit",
    login: "Iniciar sesión",
    signup: "Registrarse",
    tryWithoutAccount: "Pruébalo sin cuenta",
    language: "Idioma",
    dates: {
      recently: "recientemente",
      justNow: "hace un momento",
      edited: "Editado {when}",
    },
  },
  legal: {
    updated: "Última actualización: 3 de diciembre de 2026",
    pending: "[pendiente: lo completa el operador]",
    draftNotice:
      "Borrador: este texto describe lo que Pixel Kit hace hoy y está pendiente de revisión final. Lo marcado como pendiente no es definitivo.",
    privacy: {
      title: "Política de privacidad",
      intro:
        "Pixel Kit es un editor de diseño que funciona en tu navegador y que asistentes de IA pueden usar mediante un conector. Esta política explica qué datos guardamos, para qué, quién los ve y cómo puedes borrarlos. Solo recogemos lo que la app necesita para funcionar.",
      operator: {
        title: "Quién es responsable",
        body: "Pixel Kit lo opera {operator}. Para cualquier tema sobre tus datos, escribe a <mail>{email}</mail>.",
      },
      data: {
        title: "Qué guardamos",
        intro: "Cuando usas Pixel Kit guardamos:",
        items: {
          account:
            "Tu cuenta: email, nombre y foto de perfil. Si entras con Google o GitHub, los recibimos de ese proveedor; nunca vemos tu contraseña allí.",
          projects:
            "Tu trabajo: proyectos, páginas, capas, variables y las organizaciones que creas o a las que te unes.",
          images:
            "Las imágenes que subes y las miniaturas de los proyectos, guardadas en Cloudinary.",
          session:
            "Una cookie de sesión que mantiene tu acceso, y los tokens de acceso que creas para conectar herramientas de IA (de cada token guardamos solo un hash, nunca el token).",
          analytics:
            "Analítica de uso con PostHog o Google Analytics, según cómo esté configurado el servicio: páginas que visitas y acciones en la app (por ejemplo, crear un proyecto), más datos técnicos como el navegador y la ubicación aproximada. Las grabaciones de sesión de PostHog ocultan lo que escribes.",
          connector:
            "La actividad del conector de IA: qué herramienta llamó un asistente en tu cuenta y cuándo. El contenido de tus conversaciones con el asistente nunca nos llega.",
        },
      },
      use: {
        title: "Para qué lo usamos",
        body: "Solo para que Pixel Kit funcione: iniciar tu sesión, guardar y mostrar tus diseños, compartirlos con quien elijas, proteger el servicio contra abusos y saber qué funciones se usan para mejorarlas. No vendemos tus datos, no los usamos para publicidad y no usamos tus diseños para entrenar modelos de IA.",
      },
      sharing: {
        title: "Con quién lo compartimos",
        intro:
          "Solo con los servicios sobre los que funciona Pixel Kit, cada uno para su propio fin. Los diseños que haces públicos los puede ver cualquiera con el enlace.",
        items: {
          hosting:
            "Nuestros proveedores de hosting y base de datos, para ejecutar la app y guardar tus datos.",
          images: "Cloudinary, para guardar y servir imágenes.",
          analytics:
            "PostHog o Google Analytics, para medir cómo se usa la app.",
          signin: "Google o GitHub, cuando eliges entrar con ellos.",
        },
      },
      ai: {
        title: "Asistentes de IA y el conector",
        body: "Cuando conectas un asistente de IA como Claude o ChatGPT, lo autorizas a actuar en tu cuenta. Lo que lee de Pixel Kit (nombres de proyectos, capas, textos, imágenes) se envía al proveedor de ese asistente bajo sus propios términos y política de privacidad, que no controlamos. Puedes desconectarlo cuando quieras desde Ajustes. Pixel Kit no envía tus diseños a ningún proveedor de IA por su cuenta.",
      },
      retention: {
        title: "Cuánto tiempo lo guardamos",
        body: "Mientras tu cuenta esté abierta. Cuando la borras, eliminamos tu cuenta, proyectos e imágenes. Las copias que tengan proveedores como el de analítica siguen su propia retención.",
      },
      rights: {
        title: "Tus opciones",
        body: "Puedes pedirnos una copia de tus datos, que los corrijamos o que los borremos. También puedes revocar el acceso del conector, hacer privados tus diseños y cerrar sesión cuando quieras. Según dónde vivas, la ley puede darte derechos adicionales; escríbenos y te respondemos.",
      },
      children: {
        title: "Menores",
        body: "Pixel Kit no está dirigido a menores y no recogemos sus datos a sabiendas. Si crees que un menor tiene una cuenta, escríbenos y la borraremos.",
      },
      transfers: {
        title: "Transferencias internacionales",
        body: "Nuestros proveedores pueden tratar datos en países distintos al tuyo. Elegimos proveedores que los protegen con garantías estándar.",
      },
      deletion: {
        title: "Borrar tu cuenta",
        body: "Puedes pedirnos que borremos tu cuenta y todos sus datos cuando quieras: escribe a <mail>{email}</mail> desde el email de tu cuenta. Borramos tu cuenta, proyectos e imágenes en un plazo de 30 días.",
      },
      contact: {
        title: "Contacto",
        body: "Dudas sobre esta política: <mail>{email}</mail>. Si la cambiamos, actualizaremos la fecha al inicio de esta página.",
      },
    },
    terms: {
      title: "Términos de uso",
      intro:
        "Al usar Pixel Kit aceptas estos términos. Son cortos y simples a propósito.",
      operator: {
        title: "Quién presta el servicio",
        body: "Pixel Kit lo presta {operator}.",
      },
      use: {
        title: "Usar Pixel Kit",
        body: "Necesitas una cuenta para diseñar. Cuida tu acceso y no uses Pixel Kit para infringir la ley, dañar a otros, subir malware ni sobrecargar o atacar el servicio.",
      },
      content: {
        title: "Tu contenido",
        body: "Lo que creas es tuyo. Solo nos das el permiso necesario para guardarlo, mostrarlo y procesarlo para que la app funcione, incluido mostrar los diseños que haces públicos. Sube solo lo que tengas derecho a usar.",
      },
      connector: {
        title: "Asistentes de IA y tokens de acceso",
        body: "Puedes dejar que un asistente o herramienta de IA actúe en tu cuenta mediante el conector. Todo lo que haga con tu acceso cuenta como hecho por ti: revisa lo que pide hacer, mantén privados los tokens de acceso y revoca los que ya no uses. No uses el conector para extraer datos en masa, sobrecargar o atacar el servicio; las llamadas tienen límite de frecuencia.",
      },
      service: {
        title: "El servicio",
        body: "Pixel Kit se ofrece tal cual, sin garantías. Las funciones pueden cambiar y el servicio puede caerse o perder datos, así que guarda copias de tu trabajo importante. En la medida que lo permita la ley, no respondemos por daños derivados de su uso.",
      },
      thirdParties: {
        title: "Servicios de terceros",
        body: "Pixel Kit funciona con servicios que no controlamos, como Google, GitHub y el asistente de IA que elijas. Su uso se rige por sus propios términos.",
      },
      termination: {
        title: "Cerrar tu cuenta",
        body: "Puedes dejar de usar Pixel Kit y pedirnos que borremos tu cuenta cuando quieras. Podemos suspender las cuentas que incumplan estos términos.",
      },
      changes: {
        title: "Cambios",
        body: "Podemos actualizar estos términos; la fecha del inicio indica la versión vigente. Si sigues usando Pixel Kit después de un cambio, aceptas los nuevos términos.",
      },
      contact: {
        title: "Contacto",
        body: "Dudas sobre estos términos: <mail>{email}</mail>.",
      },
    },
  },
  trust: {
    nav: {
      security: "Seguridad y privacidad",
      contact: "Contacto de seguridad",
      connect: "Conectar con Claude y ChatGPT",
      privacy: "Política de privacidad",
      terms: "Términos de uso",
      related: "Más sobre confianza",
    },
    security: {
      title: "Seguridad y privacidad",
      intro:
        "Pixel Kit deja que un asistente de IA como Claude o ChatGPT lea y edite tus diseños. Esta página explica, sin lenguaje de marketing, qué puede ver, qué puede hacer, cómo mantienes el control y dónde están los límites.",
      sees: {
        title: "Qué puede ver el conector",
        body: "Cuando conectas un asistente, puede usar las herramientas que expone Pixel Kit, sobre la cuenta que lo autorizó y nada más.",
        items: {
          designs:
            "Tus proyectos, páginas, capas, textos y variables, en las organizaciones a las que perteneces.",
          organizations:
            "Los nombres de tus organizaciones y proyectos, para saber dónde trabajar.",
          assets:
            "Las imágenes subidas a tus organizaciones (nombres y enlaces) y las capturas de tus páginas que pida.",
        },
        not: "No ve tu contraseña, los datos de tu proveedor de acceso, los proyectos privados de otras personas ni tu conversación con el asistente. Solo recibimos las llamadas a herramientas que hace el asistente.",
      },
      uses: {
        title: "Qué hacemos con eso",
        body: "Respondemos la llamada a la herramienta y nada más: el asistente recibe los datos que pidió y, si pediste una edición, se guarda en tu proyecto. Registramos qué herramienta se llamó, cuándo y con qué resultado, para que puedas revisarlo. No vendemos estos datos, no los usamos para publicidad y no los usamos para entrenar modelos de IA. Lo que el asistente haga después con los datos lo rigen los términos de su proveedor.",
      },
      auth: {
        title: "Cómo inicia sesión",
        body: "Tú autorizas cada conexión desde tu cuenta de Pixel Kit. El asistente nunca ve tu contraseña ni tus credenciales de Google o GitHub. Claude y ChatGPT se conectan con OAuth: apruebas en una pantalla de Pixel Kit y el asistente recibe un token de acceso limitado. Las herramientas de código pueden usar un token de acceso personal que creas en Ajustes; guardamos solo su hash y se muestra una vez. Una conexión puede hacer lo que tú puedes hacer en Pixel Kit, no más.",
      },
      revoke: {
        title: "Cómo revocar el acceso",
        body: "Abre Ajustes, luego Integraciones, y revoca la conexión o el token. Deja de funcionar al instante. También puedes quitar el conector desde Claude o ChatGPT. Si sospechas que un token se filtró, revócalo primero y crea otro.",
      },
      destructive: {
        title: "Acciones que borran cosas",
        body: "Algunas herramientas pueden borrar datos. Están marcadas como destructivas, así que los asistentes te preguntan antes de ejecutarlas, y Pixel Kit no borra en la primera llamada: primero le dice al asistente qué se borraría y solo borra cuando la misma llamada se repite con una confirmación explícita que nombra el objetivo.",
        items: {
          project: "Borrar un proyecto.",
          page: "Borrar una página.",
          variable: "Borrar una variable.",
          layers: "Quitar capas al editar una página.",
        },
      },
      limits: {
        title: "Límites, con honestidad",
        body: "Ninguna plataforma puede garantizar protección total contra la inyección de prompts: un texto dentro de un diseño, como el nombre de una capa o un párrafo copiado, podría intentar dirigir a un asistente. Devolvemos ese contenido como dato, separado con claridad de nuestros propios mensajes, pero es el asistente quien decide qué hacer con él.",
        tips: {
          title: "Qué puedes hacer",
          review:
            "Lee lo que el asistente pide hacer antes de aprobarlo, sobre todo los borrados.",
          scope:
            "Usa una organización aparte para el trabajo que dejas editar a un asistente.",
          copies:
            "Guarda una copia de los proyectos importantes: puedes duplicarlos en el editor.",
          revoke:
            "Revoca las conexiones y tokens que no uses y revisa la actividad en Ajustes.",
        },
      },
      report: {
        title: "¿Encontraste un problema?",
        body: "Cuéntanoslo en la página de contacto de seguridad. Leemos cada reporte.",
        link: "Contacto de seguridad",
      },
    },
    contact: {
      title: "Contacto de seguridad",
      intro:
        "Si encontraste una vulnerabilidad o algo que pone en riesgo los datos de los usuarios, cuéntanoslo. Esta página explica cómo.",
      how: {
        title: "Cómo reportar",
        body: "Escribe a <mail>{email}</mail>. Usa un asunto claro y cuéntanos qué encontraste, cómo reproducirlo y qué impacto crees que tiene. No incluyas datos personales de otras personas. Si prefieres enviarlo en privado, dilo y te respondemos con una forma de hacerlo.",
      },
      scope: {
        title: "Qué reportar",
        body: "Cualquier cosa que permita leer, cambiar o borrar datos ajenos, saltarse el inicio de sesión, un token del conector o una confirmación de borrado, hacer que el conector llegue a redes internas, o inyectar instrucciones a un asistente mediante contenido de Pixel Kit.",
      },
      rules: {
        title: "Reglas básicas",
        body: "Prueba solo con tus propias cuentas y datos. No accedas a datos ajenos, no degrades el servicio ni publiques los detalles antes de que podamos arreglarlo. Si sigues estas reglas y actúas de buena fe, no tomaremos acciones contra ti.",
      },
      response: {
        title: "Qué esperar",
        body: "Confirmamos que recibimos tu reporte y te mantenemos al tanto mientras trabajamos en él.",
      },
      file: {
        title: "security.txt",
        body: "La misma información, en el formato estándar para herramientas, está en <link>{path}</link>.",
      },
    },
    connect: {
      title: "Conecta Pixel Kit con Claude y ChatGPT",
      intro:
        "Deja que tu asistente de IA lea y diseñe en tus proyectos de Pixel Kit. Toma un minuto y puedes desconectarlo cuando quieras.",
      before: {
        title: "Antes de empezar",
        body: "Necesitas una cuenta de Pixel Kit. Inicia sesión primero para poder aprobar la conexión.",
      },
      url: {
        title: "La dirección del conector",
        body: "Los dos asistentes piden esta dirección (usa Streamable HTTP):",
      },
      approve:
        "Inicia sesión en Pixel Kit cuando te lo pida y aprueba la conexión.",
      claude: {
        title: "Claude",
        steps: {
          open: "Abre Ajustes y ve a Conectores.",
          add: "Elige Añadir conector personalizado, ponle el nombre Pixel Kit y pega la dirección de arriba.",
          use: "En un chat nuevo, activa el conector de Pixel Kit y pide algo para diseñar.",
        },
      },
      chatgpt: {
        title: "ChatGPT",
        steps: {
          open: "Abre Ajustes y ve a Apps y conectores; activa el modo desarrollador en Ajustes avanzados.",
          add: "Crea un conector nuevo, ponle el nombre Pixel Kit y pega la dirección de arriba.",
          use: "En un chat nuevo, añade el conector de Pixel Kit y pide algo para diseñar.",
        },
      },
      coding: {
        title: "Herramientas de código",
        body: "Claude Code, Codex, Cursor y otras se conectan con un token de acceso personal. La guía de configuración tiene los comandos listos para copiar.",
        link: "Abrir la guía de configuración",
      },
      examples: {
        title: "Cosas para probar",
        items: {
          landing:
            "Diseña una landing para una cafetería en una página nueva y muéstrame una captura.",
          review:
            "Mira mi página Dashboard y dime qué textos son demasiado pequeños para leerse.",
        },
      },
      disconnect: {
        title: "Desconectar",
        body: "Revócalo en Pixel Kit, en Ajustes, Integraciones, o quita el conector desde Claude o ChatGPT. Lee qué puede y qué no puede hacer el conector en la página de seguridad.",
        link: "Seguridad y privacidad",
      },
    },
  },
  landing: {
    seo: {
      title: "Pixel Kit · Un editor de diseño que tu IA puede usar",
      keywords:
        "Pixel Kit, editor de diseño, diseño UI, canvas, servidor MCP, diseño con IA, Claude Code, Cursor, auto layout, exportar PNG, equipos",
      description:
        "Pixel Kit es un editor de diseño gratuito que corre en tu navegador sobre su propio canvas rápido. Diseña a mano, o conecta Claude Code, Codex o Cursor por MCP y deja que la IA diseñe en el canvas.",
    },
    header: {
      skip: "Saltar al contenido",
      mainNav: "Principal",
      showcase: "Galería",
      features: "Funciones",
      mcp: "MCP",
      docs: "Tutoriales",
      teams: "Equipos",
      tryEditor: "Pruébalo sin cuenta",
    },
    hero: {
      pill: "Nuevo: deja que la IA diseñe en tu canvas con MCP",
      titleStart: "El editor de diseño",
      titleEnd: "que tu IA usa.",
      description:
        "Diseña pantallas en tu navegador, o conecta Claude Code, Cursor o Codex y deja que la IA las construya en el mismo canvas.",
      primaryCta: "Pruébalo sin cuenta",
      secondaryCta: "Mira lo que hizo la IA",
      note: "Sin cuenta. Ábrelo y empieza a diseñar.",
    },
    mock: {
      projectCoffee: "Cafetería",
      projectMobile: "App móvil",
      projectBrand: "Kit de marca",
      designs: {
        coffee: {
          brand: "Aurora",
          pages: { one: "Inicio", two: "Menú", three: "Pago" },
          headline: "Mañanas lentas, buen café.",
          intro: "Tostados en pequeños lotes, a tu puerta cada semana.",
          button: "Pide ahora",
          layers: {
            root: "Inicio",
            nav: "Navegación",
            headline: "Titular",
            intro: "Intro",
            button: "Botón",
            cover: "Portada",
          },
          details: {
            navOne: "Menú",
            navTwo: "Tostados",
            navThree: "Historia",
            cart: "Carrito · 2",
            badge: "Tostado esta semana",
            price: "Desde $14",
            priceNote: "bolsa de 250 g",
            rating: "4,9",
            reviews: "2,1 mil reseñas",
            seal: "Origen único",
          },
        },
        mobile: {
          brand: "Pulse",
          pages: { one: "Hoy", two: "Planes", three: "Perfil" },
          headline: "Muévete un poco cada día.",
          intro: "Planes cortos que caben en tu semana.",
          button: "Empieza hoy",
          layers: {
            root: "Hoy",
            nav: "Barra de pestañas",
            headline: "Título",
            intro: "Subtítulo",
            button: "Botón de inicio",
            cover: "Anillo de progreso",
          },
          details: {
            greeting: "Buenos días, Sam",
            goal: "Meta diaria",
            steps: "8.420 pasos",
            trend: "+12% esta semana",
            days: "L M X J V S D",
          },
        },
        brand: {
          brand: "Lumen",
          pages: { one: "Resumen", two: "Colores", three: "Logo" },
          headline: "Hazlo tuyo.",
          intro: "Colores, fuentes y logo en un solo kit.",
          button: "Exportar kit",
          layers: {
            root: "Hoja de marca",
            nav: "Encabezado",
            headline: "Lema",
            intro: "Eslogan",
            button: "Descarga",
            cover: "Paleta",
          },
          details: {
            version: "Guía v2.0",
            primary: "Principal",
            typeface: "Tipografía",
            light: "Claro",
            dark: "Oscuro",
          },
        },
      },
    },

    showcase: {
      eyebrow: "Galería",
      title: "Diseñado por IA, directo en el canvas.",
      description:
        "Cada pantalla de abajo la construyó un agente de IA a través del servidor MCP de Pixel Kit: frames, textos, íconos y capas reales y editables. Abre cualquiera para explorarla, o duplícala y sigue editando.",
      badge: "Hecho con MCP",
      showAll: "Ver todos los diseños",
      showLess: "Ver menos diseños",
      imageAlt: "{title}: diseño de {kind} hecho por IA en Pixel Kit",
      kinds: {
        mobileApp: "App móvil",
        website: "Sitio web",
        store: "Tienda en línea",
        dashboard: "Dashboard",
        guide: "Guía de producto",
      },
    },
    mcp: {
      eyebrow: "Servidor MCP",
      title: "Conecta tu IA en un minuto.",
      description:
        "Pixel Kit trae un servidor MCP. Crea un token de acceso, conéctalo al agente de código que ya usas y pídele que diseñe: lee tus páginas, construye capas en el canvas y revisa su propio trabajo.",
      cta: "Conecta tu IA",
      guide: "Ver la guía en 3 pasos",
      panelTitle: "Conecta un cliente de IA",
      panelSubtitle: "Ajustes · Integraciones · Tokens de acceso",
      oneClick: "Instalar en 1 clic",
      copyConfig: "Copiar config",
      abilitiesTitle: "Lo que puede hacer el agente",
      tokenNote:
        "Los tokens son de tu cuenta y los puedes revocar cuando quieras.",
      steps: {
        settings: {
          title: "Abre Ajustes",
          description: "Ve a Integraciones → Tokens de acceso.",
        },
        token: {
          title: "Crea un token",
          description:
            "Ponle el nombre de la herramienta que lo va a usar, como “Cursor”.",
        },
        install: {
          title: "Instala en un clic",
          description:
            "Agrégalo a Cursor o VS Code con un clic, o copia la config lista para cualquier otro cliente.",
        },
      },
      abilities: {
        read: "Leer páginas y capas",
        build: "Construir en el canvas",
        pick: "Elegir fuentes e íconos",
        check: "Revisar su propio trabajo",
      },
    },
    features: {
      eyebrow: "Funciones",
      title: "Un editor de diseño de verdad, hecho para la web.",
      fontsTitle: "{fonts} fuentes, listas para usar",
      fontsDescription:
        "Fuentes sans, serif, display, redondeadas, mono, manuscritas y pixel, cada una mostrada en su propia tipografía y cargada solo cuando la usas.",
      iconsTitle: "{sets} sets de íconos y logos",
      iconsDescription:
        "{icons} sets de íconos y {logos} sets de logos, de Lucide a Simple Icons. Búscalos y suelta cualquier ícono en el canvas.",
      variablesTitle: "Variables y modos",
      variablesDescription:
        "Guarda colores, números y estilos de texto como variables, y cambia cada capa entre modos como claro y oscuro.",
      autoLayoutTitle: "Auto layout",
      autoLayoutDescription:
        "Apila, espacia y alinea con dirección, espaciado, margen interno y alineación que se adaptan cuando cambia el contenido.",
      layersTitle: "Páginas y capas",
      layersDescription:
        "Divide un proyecto en páginas y organiza frames, textos, imágenes, íconos y dibujos en capas anidadas.",
      exportTitle: "Autoguardado y exportación",
      exportDescription:
        "Cada cambio se guarda sobre la marcha. Exporta cualquier frame o capa a PNG en tres tamaños.",
    },

    share: {
      eyebrow: "Compartir",
      title: "Comparte un link, no un archivo.",
      description:
        "Envía a cualquiera un link público a tu proyecto. Se abre directo en el navegador, dibujado por el mismo renderer que el editor.",
      readOnly: "Solo lectura",
      fit: "Ajustar",
      pointNoAccount: "No hace falta cuenta para verlo.",
      pointZoom: "Ajusta a la pantalla, haz zoom y muévete.",
      pointViewOnly: "Solo lectura: nadie puede cambiar tu diseño.",
    },
    workflow: {
      eyebrow: "Recursos",
      title: "Trae tus propios recursos.",
      description:
        "Suelta imágenes en el canvas, guárdalas en la biblioteca de tu organización y colócalas en cualquier frame.",
      pointUpload: "Sube imágenes y reúsalas entre proyectos.",
      pointTheme: "Cambia entre claro y oscuro mientras diseñas.",
      pointExport: "Exporta cualquier frame o capa a PNG.",
      assets: "Recursos",
      upload: "Subir",
      hero: "Hero",
    },
    teams: {
      eyebrow: "Organizaciones",
      title: "Un solo lugar para tu equipo.",
      description:
        "Crea una organización, invita miembros con roles y mantén juntos todos los proyectos y recursos.",
      organization: "Estudio",
      organizationStats: "4 miembros · 3 proyectos",
      owner: "Dueño",
      editor: "Editor",
      joined: "Se unió",
      invitationSent: "Invitación enviada",
      accept: "Aceptar",
      decline: "Rechazar",
      sharedProjects: "Proyectos compartidos",
      projectMarketing: "Sitio de marketing",
      projectMobile: "App móvil",
      projectBrand: "Kit de marca",
    },
    learn: {
      eyebrow: "Aprende",
      title: "Aprende Pixel Kit en pocos minutos.",
      description:
        "Mira clips cortos de cada acción del editor y luego lee las guías de cuentas, organizaciones, MCP y self-hosting. No necesitas cuenta para empezar.",
      primaryCta: "Abrir el editor",
      allTutorials: "Ver todas las guías",
      allClips: "Ver todos los clips",
    },
    cta: {
      title: "Empieza a diseñar, o deja que tu IA empiece por ti.",
      description:
        "Abre un canvas ya, sin cuenta. Entra con Google o GitHub cuando quieras tus proyectos en la nube y tu IA conectada.",
      primaryCta: "Prueba el editor gratis",
    },
    footer: {
      nav: "Pie de página",
      tagline: "Un editor de diseño para la web, y para tu IA.",
      copyright: "© Pixel Kit",
      privacy: "Privacidad",
      terms: "Términos",
      security: "Seguridad",
      connect: "Conectar IA",
      product: "Producto",
      resources: "Recursos",
      legal: "Legal",
    },
  },
  mcpLanding: {
    seo: {
      title: "Diseña con tu agente de IA por MCP · Pixel Kit",
      description:
        "Conecta Claude Code, Cursor, Claude Desktop o Windsurf a Pixel Kit en 3 pasos y deja que tu agente de IA diseñe pantallas reales en el lienzo. Gratis, con prompts listos para copiar.",
      keywords:
        "Pixel Kit MCP, agente de IA para diseño, diseñar con Claude Code, diseñar con Cursor, Claude Desktop MCP, Windsurf MCP, diseñar con IA, servidor MCP, prototipos con IA",
    },
    hero: {
      eyebrow: "Servidor MCP",
      title: "El canvas donde tu agente de IA diseña de verdad.",
      description:
        "Conecta Claude Code, Cursor o cualquier agente MCP a Pixel Kit. Lee tus páginas, construye capas en un lienzo real y revisa su trabajo con capturas. Gratis.",
      cta: "Conectar mi agente",
      how: "Ver los 3 pasos",
      guide: "¿Prefieres la guía técnica completa?",
    },
    steps: {
      title: "Conéctalo en 3 pasos",
      description:
        "Elige tu agente y sigue los pasos. Toma cerca de un minuto.",
      tabs: "Agente",
      token: {
        title: "Crea tu cuenta y un token",
        description:
          "Regístrate gratis y crea un token de acceso. Permite que tu agente actúe como tú y puedes revocarlo cuando quieras.",
        cta: "Obtener mi token",
      },
      config: {
        title: "Agrega Pixel Kit a {agent}",
        otherLabel: "Otro agente",
        otherHint:
          "Agrega este servidor HTTP remoto a la configuración MCP de tu agente. Si tu cliente usa otra clave para la URL, como serverUrl, renómbrala:",
        tokenHint: "Reemplaza {placeholder} con el token del paso 1.",
      },
      ask: {
        title: "Pídele a tu agente que diseñe",
        description:
          "Reinicia {agent}, comprueba que pixel-kit aparece conectado y pide un diseño. Copia un prompt listo más abajo.",
      },
    },
    prompts: {
      title: "Prompts para empezar",
      description:
        "Copia uno, pégalo en tu agente y míralo construir en el lienzo.",
      copy: "Copiar prompt",
      copied: "Copiado",
      items: {
        landing: {
          title: "Landing de SaaS",
          text: "Usando pixel-kit, crea un proyecto con una landing page para un SaaS que ayuda a equipos a planear su semana: hero, tres funciones, prueba social y una llamada a la acción. Toma una captura al terminar.",
        },
        dashboard: {
          title: "Dashboard de analítica",
          text: "Usando pixel-kit, diseña un dashboard de analítica con barra lateral, cuatro tarjetas de métricas, un área con gráfico de líneas y una tabla de actividad reciente. Usa variables de diseño para los colores.",
        },
        mobile: {
          title: "App móvil",
          text: "Usando pixel-kit, diseña tres pantallas móviles para una app de hábitos: bienvenida, hábitos de hoy y vista de progreso. Usa auto layout y revisa cada pantalla con una captura.",
        },
        onboarding: {
          title: "Flujo de onboarding",
          text: "Usando pixel-kit, crea un flujo de onboarding de cuatro pasos para una app web, un frame por paso, con indicador de progreso y botones principales claros.",
        },
        portfolio: {
          title: "Sitio de portafolio",
          text: "Usando pixel-kit, diseña una página de portafolio para un diseñador de producto: presentación, una cuadrícula de seis proyectos y una sección de contacto. Elige un par de fuentes que combinen.",
        },
        designSystem: {
          title: "Sistema de diseño",
          text: "Usando pixel-kit, crea una página con un sistema de diseño pequeño: variables de color y espaciado, un botón con tres variantes y un componente de tarjeta, y reutilízalos en una pantalla de ejemplo.",
        },
      },
    },
    final: {
      title: "Tu agente está a un token de diseñar.",
      description:
        "Cuenta gratis y una sola configuración. Conéctalo y pide tu primer diseño.",
      cta: "Conectar mi agente",
    },
  },
  mcpWidget: {
    pages: "Página",
    openFailed:
      "No se pudo mostrar el diseño. Pide a tu IA que lo muestre otra vez.",
  },
  docs: {
    hub: {
      tutorialsTitle: "Guías",
      helpTitle: "¿Sigues con dudas?",
      helpDescription:
        "Abre un issue en GitHub y cuéntanos qué intentabas hacer.",
      helpCta: "Preguntar en GitHub",
    },
    clips: {
      seo: {
        title: "Tutoriales de Pixel Kit: clips cortos y guías · Pixel Kit",
        description:
          "Clips de segundos para cada acción en Pixel Kit: frames, texto, imágenes, atajos, variables, exportar, compartir y conectar tu IA por MCP.",
        keywords:
          "atajos Pixel Kit, clips Pixel Kit, atajos editor de diseño, variables de diseño, MCP Claude Code, MCP Codex, MCP Cursor",
      },
      eyebrow: "Tutoriales",
      title: "Aprende Pixel Kit en clips cortos",
      intro:
        "Una acción por clip, unos segundos cada uno, con las teclas a pulsar. Las guías de abajo cubren lo que un clip no muestra.",
      tryCta: "Abrir el editor",
      loginCta: "Iniciar sesión",
      or: "o",
      animationLabel: "Animación: {title}",
      stage: {
        sampleText: "Hola",
        project: "Landing",
        layers: "Capas",
        variables: "Variables",
        layerNames: {
          frame: "Frame",
          text: "Texto",
          image: "Imagen",
          icon: "Ícono",
          path: "Dibujo",
        },
        autoLayout: "Auto layout",
        fill: "Relleno",
        radius: "Radio de esquina",
        export: "Exportar",
        share: "Compartir",
        public: "Público",
        publicHint: "Cualquiera con el enlace puede verlo",
        copyLink: "Copiar enlace",
        copied: "Copiado",
        light: "Claro",
        dark: "Oscuro",
        searchIcons: "Buscar íconos",
        downloaded: "{file} descargado",
        remix: "Usar este diseño",
        remixed: "Copiado a tus proyectos",
        pageName: "Página 1",
        publicDesign: "Diseño público",
      },
      platforms: { mac: "Mac", windows: "Windows" },
      inputs: {
        click: "Clic",
        drag: "Arrastrar",
        scroll: "Rueda",
        middleDrag: "Arrastrar con la rueda",
        dropFile: "Soltar un archivo",
      },
      gestures: {
        createFrame: "Dibújalo",
        placeText: "Coloca el texto",
        pasteImage: "Pegar una imagen",
        dropImage: "Soltar una imagen",
        drawPath: "Dibujar",
        select: "Seleccionar",
        addToSelection: "Sumar a la selección",
        boxSelect: "Seleccionar con un recuadro",
        move: "Mover",
        keepRatio: "Redimensionar con proporción",
        fromCenter: "Redimensionar desde el centro",
        snapRotation: "Rotar por pasos",
        duplicateDrag: "Duplicar al arrastrar",
        copy: "Copiar",
        paste: "Pegar",
        zoom: "Zoom",
        pan: "Desplazar",
        panMiddle: "Desplazar con el botón central",
      },
      groups: {
        create: "Crear",
        edit: "Editar",
        view: "Herramientas y vista",
        variables: "Variables",
        share: "Exportar y compartir",
        mcp: "Conecta tu IA por MCP",
      },
      items: {
        frame: {
          title: "Dibuja un frame",
          body: "Pulsa W y arrastra en el lienzo.",
        },
        text: { title: "Agrega texto", body: "Pulsa R, haz clic y escribe." },
        image: {
          title: "Agrega una imagen",
          body: "Pulsa E, pega una o suelta un archivo en el lienzo.",
        },
        icon: {
          title: "Agrega un ícono",
          body: "Pulsa A, busca y haz clic en un ícono.",
        },
        draw: { title: "Dibuja a mano alzada", body: "Pulsa S y arrastra." },
        select: {
          title: "Selecciona capas",
          body: "Haz clic en una capa, suma más con Shift o arrastra un recuadro.",
        },
        transform: {
          title: "Mueve, redimensiona y rota",
          body: "Arrastra la capa, sus tiradores o el tirador de arriba para rotar.",
        },
        group: {
          title: "Agrupa con auto layout",
          body: "Selecciona capas y pulsa Shift+A.",
        },
        duplicate: {
          title: "Duplica y borra",
          body: "Mantén Alt al arrastrar para dejar una copia.",
        },
        undo: {
          title: "Deshacer y rehacer",
          body: "Ve atrás y adelante por cada cambio.",
        },
        tools: {
          title: "Cambia de herramienta",
          body: "Una tecla por herramienta, sin ir a la barra.",
        },
        "zoom-pan": {
          title: "Zoom y desplazamiento",
          body: "Haz zoom hacia el cursor y encaja todo con Shift+1.",
        },
        "variables-create": {
          title: "Crea variables",
          body: "Panel Variables → Nueva: un color, un número o un estilo de texto.",
        },
        "variables-use": {
          title: "Aplica una variable",
          body: "Haz clic en el botón de variable junto a un relleno, radio, gap o fuente.",
        },
        "variables-combine": {
          title: "Combina variables y modos",
          body: "Mezcla colores, radio y estilos de texto en una capa y previsualiza Claro y Oscuro.",
        },
        export: {
          title: "Exporta a PNG",
          body: "Selecciona un frame, elige un tamaño en Exportar y descarga.",
        },
        share: {
          title: "Comparte un diseño",
          body: "Haz público el proyecto y copia su enlace.",
        },
        remix: {
          title: "Remixa un diseño",
          body: "Abre un diseño público y haz clic en Usar este diseño.",
        },
        "mcp-token": {
          title: "Crea tu token",
          body: "Ajustes → Tokens de acceso → Crear token, y cópialo.",
        },
      },
      mcp: {
        intro:
          "Dos tomas: crea el token en Pixel Kit y pégalo en tu herramienta de IA.",
        takeOne: "1 · En Pixel Kit",
        takeTwo: "2 · En tu herramienta de IA",
        fullGuide: "Guía completa de MCP",
      },
      scene: {
        label: "Animación: conectar {client} a Pixel Kit",
        connected: "✓ pixel-kit conectado",
        prompt: "Crea un proyecto con un botón de login",
        reply: "Listo: proyecto “Login” con un botón. Captura revisada.",
      },
    },
    tutorial: {
      seoTitle: "{title} · Tutoriales de Pixel Kit",
      backToTutorials: "Todos los tutoriales",
      position: "Guía {index} de {total}",
      stepsTitle: "Pasos",
      tryTitle: "Pruébalo ahora",
      tryDescription:
        "Abre el editor en otra pestaña y sigue los pasos. No necesitas cuenta para empezar.",
      tryCta: "Abrir el editor",
      next: "Siguiente: {title}",
      allTutorials: "Volver a todas las guías",
      navigation: "Navegación de guías",
      newTab: "(se abre en una pestaña nueva)",
      selfHostingGuide: "Leer la guía completa de self-hosting",
    },
    tutorials: {
      "getting-started": {
        title: "Primeros pasos",
        summary:
          "Diseña al momento como invitado y luego inicia sesión con Google o GitHub para guardar tu trabajo.",
        steps: {
          one: {
            title: "Abre el editor",
            body: "Haz clic en Empieza a diseñar en la página de inicio. El editor se abre con un proyecto de ejemplo, sin cuenta.",
          },
          two: {
            title: "Diseña como invitado",
            body: "Los proyectos de invitado se guardan en este navegador. Puedes crear varios y cambiar entre ellos con las pestañas de arriba.",
          },
          three: {
            title: "Qué necesita cuenta",
            body: "Exportar imágenes, compartir un enlace y subir imágenes te piden registrarte. Todo lo demás funciona como invitado.",
          },
          four: {
            title: "Inicia sesión con Google o GitHub",
            body: "Haz clic en Iniciar sesión y elige un proveedor. Si eres nuevo, creamos tu cuenta y tu primera organización.",
          },
          five: {
            title: "Conserva lo que hiciste",
            body: "Al iniciar sesión, elige qué proyectos de este navegador pasar a tu cuenta. Se abren desde tu lista de proyectos.",
          },
        },
      },
      organizations: {
        title: "Crea una organización",
        summary:
          "Agrupa proyectos y personas, invita a tu equipo con roles y mantén los recursos juntos.",
        steps: {
          one: {
            title: "Qué es una organización",
            body: "Cada proyecto vive en una organización. Recibes una al registrarte y puedes crear más para equipos o clientes.",
          },
          two: {
            title: "Crea una",
            body: "En tu lista de proyectos, abre el menú de organizaciones y elige Crear organización. Ponle un nombre y listo.",
          },
          three: {
            title: "Invita miembros",
            body: "Desde el mismo menú, abre Miembros y haz clic en Invitar miembros. Escribe su correo y elige un rol: Admin, Editor o Lector.",
          },
          four: {
            title: "Cambia de organización",
            body: "El menú de organizaciones muestra todas a las que perteneces. Al elegir una ves solo sus proyectos.",
          },
          five: {
            title: "Comparte recursos",
            body: "Las imágenes que subes quedan en los Recursos de ese proyecto. La página de Recursos de la organización (menú de organizaciones → Recursos) lista todas las imágenes de sus proyectos.",
          },
        },
      },
      projects: {
        title: "Crea proyectos y páginas",
        summary:
          "Empieza un proyecto, divídelo en páginas y deja que el autoguardado conserve cada cambio.",
        steps: {
          one: {
            title: "Crea un proyecto",
            body: "En tu lista de proyectos, haz clic en Nuevo proyecto o pulsa N. Ponle nombre, elige la organización y se abre en el editor.",
          },
          two: {
            title: "Agrega páginas",
            body: "El panel izquierdo lista las páginas del proyecto. Haz clic en Nueva página para agregar una, como Inicio, Pago o Móvil.",
          },
          three: {
            title: "Organiza las páginas",
            body: "Renombra o borra páginas desde la misma lista. Cada página tiene su propio lienzo y sus capas.",
          },
          four: {
            title: "Deja que se guarde",
            body: "Cada cambio se guarda solo unos segundos después de que paras. El punto en la barra superior indica cambios sin guardar.",
          },
          five: {
            title: "Administra tus proyectos",
            body: "De vuelta en la lista de proyectos, el menú de cada proyecto te deja renombrarlo, duplicarlo, copiar su enlace o borrarlo.",
          },
        },
      },
      sharing: {
        title: "Galería pública",
        summary:
          "Publica los diseños públicos de tu organización en una sola dirección y sabe qué queda privado.",
        steps: {
          one: {
            title: "Publica la galería",
            body: "En los Ajustes de la organización, activa Organización pública y elige una dirección pública. Sus proyectos públicos aparecen en /o/tu-direccion.",
          },
          two: {
            title: "Elige qué se muestra",
            body: "Solo aparecen los proyectos que hiciste públicos. Vuelve un proyecto a privado y sale de la galería.",
          },
          three: {
            title: "Mantén el control",
            body: "Los miembros, los correos y los proyectos privados nunca aparecen en la galería, y nadie puede cambiar tu diseño original.",
          },
        },
      },
      mcp: {
        title: "Conecta tu IA con MCP",
        summary:
          "Conecta Claude Code, Codex, Cursor o VS Code a Pixel Kit y deja que diseñe en el lienzo.",
      },
      "self-hosting": {
        title: "Autoaloja Pixel Kit",
        summary:
          "Corre Pixel Kit en tu propio servidor: qué necesitas, las variables y los comandos.",
        steps: {
          one: {
            title: "Consigue lo necesario",
            body: "Node.js 24, pnpm 11, un replica set de MongoDB (sirve el plan gratis de Atlas) y una cuenta de Cloudinary para subir imágenes.",
          },
          two: {
            title: "Define las variables",
            body: "Pon MONGO_URI, JWT_SECRET, tus claves de Cloudinary y NEXT_PUBLIC_SITE_URL en .env.local o en el entorno de tu hosting.",
          },
          three: {
            title: "Activa el inicio de sesión",
            body: "Crea una app OAuth de Google o GitHub con el callback /api/auth/google/callback o /api/auth/github/callback y define su client id y secret.",
          },
          four: {
            title: "Compila y corre",
            body: "Corre pnpm install, pnpm build y pnpm start, y luego scripts/create-indexes.ts una vez contra la base de datos. La app, la API y el servidor MCP corren en el mismo proceso en el puerto 3000.",
          },
          five: {
            title: "Lee la guía completa",
            body: "SELF_HOSTING.md tiene todas las variables, la configuración de la base de datos y los despliegues en Vercel, un VPS o Docker.",
          },
        },
      },
    },
    mcp: {
      seo: {
        title: "Conecta tu IA a Pixel Kit con MCP · Pixel Kit",
        description:
          "Guía paso a paso para conectar Claude Code, Codex, Cursor, VS Code, Windsurf, Claude Desktop o Gemini CLI a Pixel Kit por MCP: URL del servidor, token de acceso, configuración por cliente y problemas comunes.",
        keywords:
          "Pixel Kit MCP, servidor MCP, Claude Code MCP, Cursor MCP, VS Code MCP, Codex MCP, Windsurf MCP, Gemini CLI MCP, diseño con IA",
      },
      eyebrow: "Guía",
      title: "Conecta tu IA a Pixel Kit",
      intro:
        "Pixel Kit tiene un servidor MCP. Apunta tu cliente de IA a él con un token de acceso personal y el agente puede leer tus proyectos, diseñar en el canvas y revisar su propio trabajo.",
      contents: "En esta página",
      url: {
        title: "URL del servidor",
        description:
          "Aquí se conecta tu cliente. Es un servidor MCP remoto por HTTP: cada petición lleva tu token en el encabezado Authorization.",
        label: "URL del servidor MCP",
        copy: "Copiar URL",
        copied: "URL copiada",
        headerLabel: "Encabezado Authorization",
      },
      token: {
        title: "Crea un token de acceso",
        steps: {
          account: "Regístrate o inicia sesión en Pixel Kit.",
          settings:
            "Abre el menú de perfil arriba a la derecha y elige Ajustes.",
          tokens:
            "Ve a Tokens de acceso, escribe un nombre como “Cursor” y pulsa Crear token.",
          copy: "Copia el token en ese momento (empieza con pk_). Solo se muestra una vez.",
        },
        note: "El token actúa como tú: el agente ve las mismas organizaciones y proyectos que tú, con tu rol. Puedes revocarlo cuando quieras desde la misma pantalla.",
        login: "Iniciar sesión",
      },
      clients: {
        title: "Agrégalo a tu cliente",
        description:
          "Elige tu herramienta y cambia {placeholder} por tu token. Dentro de Pixel Kit, justo después de crear un token, esta misma configuración aparece ya completa, con instalación en 1 clic para Cursor y VS Code.",
      },
      check: {
        title: "Comprueba que funciona",
        description:
          "Reinicia o recarga tu cliente y abre su lista de MCP (en Claude Code, ejecuta /mcp): pixel-kit debe aparecer conectado. Después pídele algo como:",
        prompts: {
          list: "Lista mis proyectos de Pixel Kit.",
          build:
            "Crea un proyecto en Pixel Kit con el hero de una landing y muéstrame una captura.",
        },
      },
      tools: {
        title: "Lo que puede hacer el agente",
        groups: {
          read: "Leer organizaciones, proyectos, páginas y capas",
          build: "Crear proyectos y páginas y construir capas en el canvas",
          assets: "Buscar fuentes, íconos e imágenes subidas",
          variables: "Usar y gestionar variables de diseño",
          check:
            "Sacar una captura de una página o una capa para revisar su trabajo",
        },
      },
      troubleshooting: {
        title: "Problemas comunes",
        items: {
          unauthorized: {
            problem: "401 o “unauthorized”",
            fix: "El token está mal, fue revocado o le falta “Bearer ”. Crea uno nuevo y vuelve a pegar el encabezado completo.",
          },
          notListed: {
            problem: "pixel-kit no aparece en el cliente",
            fix: "Revisa la ruta del archivo y la sintaxis del JSON o TOML y reinicia el cliente. En Windsurf hay que refrescar el panel de MCP.",
          },
          node: {
            problem: "Claude Desktop no arranca el servidor",
            fix: "Claude Desktop se conecta con mcp-remote, que necesita Node.js. Instala Node.js y reinicia Claude.",
          },
          forbidden: {
            problem: "forbidden o not_found",
            fix: "Un lector puede leer pero no editar, y los proyectos de organizaciones donde no estás no existen para el token. Pide acceso a un propietario.",
          },
          rateLimited: {
            problem: "429 Too many requests",
            fix: "El límite es de 120 llamadas por minuto por token (una captura cuenta como 5). Espera el tiempo de Retry-After y sigue.",
          },
        },
      },
    },
  },
  editorMock: {
    pages: "Páginas",
    layers: "Capas",
    tabs: {
      layers: "Capas",
      assets: "Recursos",
      variables: "Variables",
    },
    modes: {
      light: "Claro",
      dark: "Oscuro",
    },
    mode: "Modo",
    position: "Posición",
    dimensions: "Dimensiones",
    typography: "Tipografía",
    weightRegular: "Regular",
    weightMedium: "Medio",
    weightBold: "Negrita",
    fill: "Relleno",
    layout: "Layout",
    gap: "Espaciado",
    padding: "Margen interno",
    export: "Exportar",
    exportQuality: "Alta · 2x",
    saved: "Guardado",
    fonts: "Fuentes",
    searchFonts: "Buscar fuentes…",
    allCategories: "Todas",
    iconsAndLogos: "Íconos y logos",
    searchIcons: "Buscar íconos y logos…",
    icons: "Íconos",
    logos: "Logos",
    weights: "{count, plural, one {# grosor} other {# grosores}}",
    fontCount: "{count} fuentes",
    colors: "Colores",
    numbers: "Números",
    textStyles: "Estilos de texto",
    layerNames: {
      home: "Inicio",
      header: "Encabezado",
      logo: "Logo",
      title: "Título",
      cover: "Portada",
      sketch: "Boceto",
      nav: "Navegación",
      headline: "Titular",
      intro: "Intro",
      button: "Botón",
    },
    pageNames: {
      desktop: "Escritorio",
      mobile: "Móvil",
    },
  },
  auth: {
    login: {
      title: "Entra o crea tu cuenta",
      description:
        "Usa tu cuenta de Google o GitHub. ¿Eres nuevo? Creamos tu cuenta al entrar.",
      footer:
        "Al continuar aceptas los <terms>Términos</terms> y la <privacy>Política de privacidad</privacy>.",
    },
    hero: {
      badge: "Dentro del editor",
      login: {
        title: "Sigue donde lo dejaste.",
        body: "Tus páginas, capas, fuentes y variables están justo donde las dejaste.",
      },
    },
    oauth: {
      google: "Continuar con Google",
      github: "Continuar con GitHub",
      unavailable: "El acceso no está disponible ahora. Inténtalo más tarde.",
      errors: {
        state:
          "El inicio de sesión tardó demasiado o se abrió en otra pestaña. Inténtalo de nuevo.",
        denied: "Cancelaste el inicio de sesión.",
        email:
          "Tu cuenta de Google o GitHub necesita un correo verificado. Verifícalo allí y vuelve a intentarlo.",
        "provider-linked":
          "Este correo ya está vinculado a otra cuenta de ese proveedor. Entra con esa cuenta o usa el otro proveedor.",
        failed:
          "No pudimos iniciar tu sesión. Inténtalo de nuevo en un momento.",
      },
    },
  },
  oauth: {
    consent: {
      seoTitle: "Autorizar acceso · Pixel Kit",
      title: "{client} quiere acceder a Pixel Kit",
      description: "Con tu sesión. Al permitirlo, {client} volverá a {host}.",
      organizationLegend: "Elige la organización que podrá usar",
      organizationHint: "Solo verá y cambiará proyectos de esta organización.",
      scopesLegend: "Lo que podrá hacer",
      scopes: {
        read: {
          label: "Ver",
          description:
            "Ver tus organizaciones, proyectos, páginas, capas, imágenes y variables.",
        },
        edit: {
          label: "Editar",
          description:
            "Crear proyectos y páginas, cambiar capas, subir imágenes y gestionar variables.",
        },
        delete: {
          label: "Borrar",
          description:
            "Borrar proyectos, páginas, capas y variables. No se puede deshacer.",
        },
      },
      alwaysOn: "Siempre incluido",
      revokeHint:
        "Puedes revocar este acceso cuando quieras en Ajustes → Tokens de acceso.",
      allow: "Permitir acceso",
      allowing: "Permitiendo…",
      deny: "Cancelar",
      error: "No pudimos completarlo. Inténtalo de nuevo.",
      noOrganizations:
        "Todavía no eres miembro de ninguna organización. Crea o únete a una en Pixel Kit y vuelve a conectar.",
      openApp: "Abrir Pixel Kit",
      invalid: {
        title: "Este enlace no se puede usar",
        description:
          "La app que te trajo aquí no envió una solicitud válida. Vuelve a ella e inicia la conexión de nuevo.",
      },
    },
  },
  toasts: {
    tokenRevoked: "Token revocado",
    connectionRevoked: "App desconectada",
    uploadTimedOut: "La subida tardó demasiado, inténtalo de nuevo",
    uploadFailed: "No pudimos subir la foto",
    sessionExpired: "Tu sesión expiró",
    removePhotoFailed: "No pudimos quitar la foto",
    joinedOrganization: "Te uniste a {name}",
    open: "Abrir",
    invitationDeclined: "Invitación rechazada",
    invitationSent: "Invitación enviada a {email}",
    roleUpdated: "Rol actualizado",
    roleUpdateFailed: "No pudimos cambiar el rol. Inténtalo de nuevo.",
    memberRemoved: "{name} fue eliminado",
    invitationCancelled: "Invitación cancelada",
    invitationCancelFailed:
      "No pudimos cancelar la invitación. Inténtalo de nuevo.",
    organizationCreated: "Organización creada",
    organizationPublished: "Tu organización es pública",
    organizationNameFailed: "No pudimos guardar el nombre de la organización",
    organizationGalleryFailed:
      "No pudimos guardar los ajustes de la galería pública",
    organizationSettingsSaved: "Ajustes guardados",
    projectCreated: "Proyecto creado",
    projectDuplicated: "Proyecto duplicado",
    duplicateFailed: "No se pudo duplicar el proyecto",
    projectDeleted: "Proyecto eliminado",
    prefsSaveFailed: "No se pudieron guardar tus preferencias de vista",
    linkCopied: "URL copiada al portapapeles",
    copyFailed: "No se pudo copiar. Selecciona el texto y cópialo a mano.",
  },
  settings: {
    title: "Ajustes",
    description: "Administra tu cuenta y tus preferencias.",
    sectionsNav: "Secciones de ajustes",
    close: "Cerrar ajustes",
    groups: {
      account: "Cuenta",
      preferences: "Preferencias",
      integrations: "Integraciones",
    },
    sections: {
      profile: "Perfil",
      connections: "Cuentas conectadas",
      appearance: "Apariencia",
      shortcuts: "Atajos",
      tokens: "Tokens de acceso",
      activity: "Actividad del agente",
    },
    leave: {
      profile: {
        title: "¿Descartar cambios?",
        description: "Tienes cambios sin guardar en tu perfil.",
        cancel: "Seguir editando",
        confirm: "Descartar",
      },
      token: {
        title: "¿Cerrar sin copiar?",
        description: "No podrás volver a ver este token.",
        cancel: "Cancelar",
        confirm: "Cerrar",
      },
    },
    appearance: {
      title: "Apariencia",
      description: "Elige cómo se ve Pixel Kit en este dispositivo.",
      theme: "Tema",
      themes: {
        system: "Sistema",
        light: "Claro",
        dark: "Oscuro",
      },
      language: "Idioma",
      languageDescription: "Elige el idioma de Pixel Kit.",
    },
    profile: {
      loading: "Cargando tu cuenta",
      title: "Perfil",
      description: "Tu foto y tu nombre en Pixel Kit.",
      loadError: "No pudimos cargar tu cuenta.",
      tryAgain: "Reintentar",
      fullName: "Nombre completo",
      email: "Correo",
      emailLocked:
        "Tu correo viene de Google o GitHub y no se puede cambiar aquí.",
      manageAccounts: "Gestionar cuentas de acceso",
      fullNameError: "Escribe un nombre de entre 1 y {max} caracteres",
      saveError: "No pudimos guardar tu perfil. Inténtalo de nuevo.",
      discard: "Descartar",
      saving: "Guardando…",
      save: "Guardar cambios",
      updated: "Perfil actualizado",
      avatarFileError: "Usa una imagen PNG, JPEG, WebP o GIF de hasta 5 MB.",
      changePhoto: "Cambiar foto",
      uploadPhoto: "Subir foto",
      removePhoto: "Quitar foto",
      photoHint: "PNG, JPEG, WebP o GIF. Hasta 5 MB.",
      photoPending: "Aún sin guardar. Guarda los cambios para usar esta foto.",
    },
    connections: {
      title: "Cuentas conectadas",
      description: "Las cuentas con las que entras a Pixel kit.",
      connectedAs: "Conectada como {email}",
      connected: "Conectada",
      notConnected: "No conectada",
      connect: "Conectar",
      connecting: "Conectando…",
      connectLabel: "Conectar {provider}",
      disconnect: "Desconectar",
      disconnecting: "Desconectando…",
      disconnectLabel: "Desconectar {provider}",
      lastMethod: "Es tu única forma de entrar. Conecta otra cuenta primero.",
      footnote:
        "Entras a Pixel kit con estas cuentas. Mantén al menos una conectada.",
      loading: "Cargando cuentas conectadas",
      loadError: "No pudimos cargar tus cuentas conectadas.",
      tryAgain: "Reintentar",
      empty: "No hay proveedores de acceso disponibles ahora.",
      dialog: {
        title: "¿Desconectar {provider}?",
        description:
          "Ya no podrás entrar con esta cuenta de {provider}. Puedes volver a conectarla después.",
        cancel: "Cancelar",
        confirm: "Desconectar",
      },
      toast: {
        connected: "{provider} conectada.",
        disconnected: "{provider} desconectada.",
        connectStartFailed:
          "No pudimos iniciar la conexión. Inténtalo de nuevo.",
        disconnectFailed:
          "No pudimos desconectar la cuenta. Inténtalo de nuevo.",
      },
      errors: {
        state: "La conexión tardó demasiado. Vuelve a intentarlo.",
        denied: "Se canceló la conexión.",
        email: "Esa cuenta de {provider} no tiene un correo verificado.",
        "identity-taken":
          "Esa cuenta de {provider} ya está conectada a otro usuario de Pixel kit.",
        "provider-connected":
          "Ya tienes una cuenta de {provider} conectada. Desconéctala primero.",
        "session-mismatch":
          "Tu sesión cambió mientras conectabas. Vuelve a intentarlo.",
        failed: "No pudimos conectar {provider}. Inténtalo en un momento.",
      },
    },
    activity: {
      title: "Actividad del agente",
      description:
        "Cada llamada que una herramienta de IA hizo en tu cuenta con un token de acceso: qué herramienta, dónde y cuándo. Aquí nunca se guarda el contenido de tus proyectos.",
      recent: "Llamadas recientes",
      loading: "Cargando actividad",
      loadError: "No pudimos cargar la actividad.",
      tryAgain: "Reintentar",
      empty:
        "Todavía no hay actividad. Las llamadas de tus herramientas de IA aparecerán aquí.",
      loadMore: "Ver más",
      loadingMore: "Cargando…",
      retention: "El historial se conserva {days} días.",
      outcome: { ok: "Listo", error: "Falló" },
      failedWith: "Falló: {code}",
      access: {
        read: "Lectura",
        write: "Edición",
        destructive: "Edición o borrado",
      },
    },
    tokens: {
      loading: "Cargando tokens",
      title: "Tokens de acceso",
      description:
        "Los tokens personales permiten que herramientas de IA como Claude Code, Codex, Cursor o VS Code lean y editen tus proyectos. Trátalos como una contraseña.",
      create: "Crear token",
      creating: "Creando…",
      yourTokens: "Tus tokens",
      loadError: "No pudimos cargar tus tokens.",
      tryAgain: "Reintentar",
      empty:
        "Aún no tienes tokens. Crea uno para conectar Claude Code, Codex, Cursor o VS Code.",
      howToConnect: "Cómo conectar",
      guide: "Guía completa",
      created: "Creado {when}",
      lastUsed: "Último uso {when}",
      neverUsed: "Sin usar",
      revoke: "Revocar",
      nameLabel: "Nombre del token",
      namePlaceholder: "p. ej. Claude Code en mi portátil",
      nameRequired: "Escribe un nombre para el token",
      nameTooLong: "Usa {max} caracteres o menos",
      limitReached:
        "Llegaste al límite de {limit} tokens. Revoca uno para crear otro.",
      createError: "No pudimos crear el token. Inténtalo de nuevo.",
      copyNow: "Copia este token ahora. No podrás volver a verlo.",
      tokenLabel: "Token de acceso {name}",
      copy: "Copiar token",
      copied: "Token copiado",
      done: "Listo",
      revokeDialog: {
        title: '¿Revocar "{name}"?',
        description:
          "Cualquier herramienta que use este token perderá el acceso a tus proyectos al instante. No se puede deshacer.",
        error: "No pudimos revocar este token. Inténtalo de nuevo.",
        cancel: "Cancelar",
        revoking: "Revocando…",
        confirm: "Revocar",
      },
    },
    mcpConnections: {
      title: "Apps conectadas",
      description:
        "Apps a las que permitiste usar Pixel Kit con tu sesión, como Claude o ChatGPT. Cada una se limita a una organización.",
      loading: "Cargando apps conectadas",
      loadError: "No pudimos cargar tus apps conectadas.",
      tryAgain: "Reintentar",
      empty: "Todavía no hay apps conectadas.",
      connectedTo: "Organización: {organization}",
      unknownOrganization: "una organización que dejaste",
      scopesLabel: "Puede: {scopes}",
      scopeRead: "ver",
      scopeEdit: "editar",
      scopeDelete: "borrar",
      created: "Conectada {when}",
      lastUsed: "Último uso {when}",
      neverUsed: "Nunca usada",
      revoke: "Revocar",
      revokeDialog: {
        title: '¿Revocar "{name}"?',
        description:
          "Esta app perderá el acceso a tus proyectos de inmediato. Necesitará tu aprobación otra vez para reconectar.",
        error: "No pudimos revocar esta app. Inténtalo de nuevo.",
        cancel: "Cancelar",
        revoking: "Revocando…",
        confirm: "Revocar",
      },
    },
    connect: {
      needToken:
        "Crea un token para obtener una configuración lista para pegar e instalación en un clic para Cursor y VS Code.",
      tool: "Herramienta de IA",
      addTo: "Añadir a {client}",
      setup: "Configuración de {client}",
      instructions: {
        terminal:
          "{alternative, select, yes {O ejecuta esto} other {Ejecuta esto}} en tu terminal:",
        file: "{alternative, select, yes {O añade esto} other {Añade esto}} a {path}:",
        fileRefresh: "Añade esto a {path} y luego actualiza el panel de MCP:",
        claudeDesktop:
          "Necesita Node.js. Abre Settings → Developer → Edit Config, añade esto a {path} y reinicia Claude:",
      },
      copy: {
        command: "Copiar comando",
        config: "Copiar configuración",
      },
      copied: {
        command: "Comando copiado",
        config: "Configuración copiada",
      },
      nextStep:
        "Siguiente: pégalo, reinicia tu herramienta de IA y pídele que diseñe algo.",
      nextStepLink: "Leer la guía de MCP",
    },
    shortcuts: {
      title: "Atajos",
      description: "Atajos de teclado disponibles en el editor.",
      search: "Buscar atajos",
      noMatch: 'Ningún atajo coincide con "{query}".',
      or: "o",
      groups: {
        Tools: "Herramientas",
        Edit: "Edición",
        View: "Vista",
      },
      actions: {
        "tool-MOVE": "Mover",
        "tool-FRAME": "Marco",
        "tool-IMAGE": "Imagen",
        "tool-TEXT": "Texto",
        "tool-ICON": "Icono",
        "tool-DRAW": "Dibujar",
        delete: "Eliminar selección",
        group: "Agrupar selección",
        escape: "Quitar selección",
        undo: "Deshacer",
        redo: "Rehacer",
        fit: "Ajustar el lienzo a la pantalla",
        toggleLeftSidebar: "Minimizar o expandir la barra izquierda",
        toggleRightSidebar: "Minimizar o expandir la barra derecha",
        toggleSidebars: "Minimizar o expandir ambas barras",
        createComponent: "Crear componente",
        detachInstance: "Desvincular instancia",
      },
    },
  },
  dashboard: {
    projects: "Proyectos",
    loadError: "No pudimos cargar tus proyectos.",
    tryAgain: "Reintentar",
    loading: "Cargando proyectos",
    projectName: "Nombre del proyecto",
    newProjectShortcut: "Nuevo proyecto (N)",
    columns: {
      name: "Nombre",
      organization: "Organización",
      edited: "Editado",
    },
    createOrganization: {
      title: "Nueva organización",
      description:
        "Las organizaciones agrupan tus proyectos y a las personas con las que trabajas.",
      name: "Nombre",
      namePlaceholder: "Acme Inc.",
      nameError: "Escribe un nombre de entre 1 y {max} caracteres.",
      error: "No pudimos crear la organización. Inténtalo de nuevo.",
      cancel: "Cancelar",
      creating: "Creando...",
      submit: "Crear organización",
    },
    createProject: {
      defaultName: "Sin título",
      title: "Nuevo proyecto",
      description: "Ponle nombre a tu proyecto. Puedes cambiarlo después.",
      loadingOrganizations: "Cargando organizaciones",
      organizationsError: "No pudimos cargar tus organizaciones.",
      tryAgain: "Reintentar",
      noPermission: "No tienes permiso para crear proyectos.",
      name: "Nombre",
      organization: "Organización",
      error: "No pudimos crear el proyecto. Inténtalo de nuevo.",
      cancel: "Cancelar",
      creating: "Creando...",
      submit: "Crear proyecto",
    },
    deleteProject: {
      title: "¿Eliminar {name}?",
      description:
        "Esto elimina para siempre el proyecto, sus páginas y sus archivos. No se puede deshacer.",
      error: "No pudimos eliminar el proyecto. Inténtalo de nuevo.",
      cancel: "Cancelar",
      deleting: "Eliminando...",
      submit: "Eliminar proyecto",
    },
    invitationsInbox: {
      label: "Bandeja de invitaciones, {count} pendientes",
    },
    invitationsBanner: {
      pending:
        "{count, plural, one {Tienes 1 invitación pendiente} other {Tienes # invitaciones pendientes}}",
      review: "Revisar",
    },
    noOrganization: {
      title: "No estás en ninguna organización",
      description: "Crea una para empezar a agregar proyectos.",
      create: "Crear organización",
    },
    organizationNotFound: {
      title: "No encontramos la organización",
      description: "Puede que la hayan eliminado o que ya no tengas acceso.",
      goHome: "Ir a mis proyectos",
    },
    organizationSwitcher: {
      organizations: "Organizaciones",
      loading: "Cargando organizaciones",
      switch: "Cambiar de organización, actual: {name}",
      createOrganization: "Crear organización",
    },
    actions: {
      menu: "Acciones del proyecto",
      linkCopied: "Enlace copiado",
      open: "Abrir",
      "open-new-tab": "Abrir en otra pestaña",
      rename: "Renombrar",
      duplicate: "Duplicar",
      "copy-link": "Copiar enlace",
      delete: "Eliminar",
      makePrivate: "Hacer privado",
      makePublic: "Hacer público",
    },
    empty: {
      title: "Aún no hay proyectos",
      titleIn: "Aún no hay proyectos en <organization>{name}</organization>",
      createFirst: "Crea tu primer proyecto para empezar a diseñar.",
      willShowUp: "Los proyectos de esta organización aparecerán aquí.",
      newProject: "Nuevo proyecto",
      noMatch: 'Ningún proyecto coincide con "{query}".',
      clearSearch: "Borrar búsqueda",
    },
    toolbar: {
      sort: "Ordenar:",
      sorts: {
        edited: "Última edición",
        "name-asc": "Nombre de la A a la Z",
        "name-desc": "Nombre de la Z a la A",
        created: "Creación",
      },
      search: "Buscar proyectos",
      clearSearch: "Borrar búsqueda",
      gridView: "Vista de cuadrícula",
      listView: "Vista de lista",
    },
  },
  organizationNav: {
    label: "Organización",
    projects: "Proyectos",
    members: "Miembros",
    assets: "Recursos",
    settings: "Ajustes",
  },
  organizationSettings: {
    title: "Ajustes",
    loading: "Cargando ajustes",
    tryAgain: "Reintentar",
    organizationsError: "No pudimos cargar tus organizaciones.",
    loadError: "No pudimos cargar los ajustes.",
    generalSection: "General",
    generalSectionDescription:
      "El nombre de tu organización, visible en toda la app y en tu galería pública.",
    nameLabel: "Nombre",
    nameHint:
      "Cambiar el nombre no cambia tu dirección pública ni los enlaces existentes.",
    nameError: "Escribe un nombre de entre 1 y {max} caracteres.",
    renameFailed: "No pudimos renombrar la organización. Inténtalo de nuevo.",
    publicSection: "Galería pública",
    publicSectionDescription:
      "Comparte una página donde cualquiera puede ver los proyectos que hiciste públicos, sin cuenta.",
    publicLabel: "Organización pública",
    publicHint:
      "Solo se muestran los proyectos marcados como públicos. Los miembros, los correos y los proyectos privados quedan ocultos.",
    slugLabel: "Dirección pública",
    slugHint: "De 3 a 40 letras minúsculas, números o guiones.",
    slugPrivateHint:
      "Los visitantes la pueden abrir cuando la organización sea pública y la guardes.",
    slugCopy: "Copiar dirección",
    slugChangeHint:
      "Los enlaces anteriores siguen funcionando y redirigen a la nueva dirección. Puedes cambiarla 3 veces sin espera; después hay un tiempo de espera.",
    slugCooldownHint: "Podrás cambiar la dirección de nuevo el {date}.",
    readOnly: "Solo el owner y los admins pueden cambiar estos ajustes.",
    save: "Guardar",
    saving: "Guardando…",
    galleryLive: "Tu galería está publicada",
    statusPublic: "Pública",
    statusPrivate: "Privada",
    privateNotice:
      "La galería es privada. Quien abra su enlace verá una página de no encontrado.",
    linkLabel: "Enlace de la galería",
    descriptionLabel: "Descripción",
    descriptionHint: "Se muestra arriba de tu galería y al compartirla.",
    descriptionPlaceholder: "¿Qué diseña tu equipo?",
    descriptionCount: "{count}/{max}",
    websiteLabel: "Sitio web",
    websiteHint: "Opcional. Se muestra como enlace en tu galería.",
    websitePlaceholder: "acme.studio",
    previewTitle: "Vista previa",
    previewHint: "Así ven los visitantes la parte de arriba de tu galería.",
    previewEmptyDescription:
      "Agrega una descripción para que los visitantes sepan quiénes son.",
    unsavedChanges: "Tienes cambios sin guardar.",
    copyLink: "Copiar enlace",
    openGallery: "Abrir galería",
    linkCopied: "Enlace de la galería copiado",
    errors: {
      "too-short": "Usa al menos 3 caracteres.",
      "too-long": "Usa 40 caracteres o menos.",
      "invalid-characters":
        "Usa solo letras minúsculas, números y guiones sueltos, sin guion al principio ni al final.",
      "slug-required":
        "Elige una dirección pública para hacer pública la organización.",
      "invalid-visibility":
        "No pudimos guardarlo. Recarga e inténtalo otra vez.",
      "slug-taken": "Esa dirección ya está en uso. Prueba con otra.",
      reserved: "Esa dirección está reservada. Prueba con otra.",
      "slug-cooldown": "Podrás cambiar la dirección de nuevo el {date}.",
      "description-too-long": "Usa 280 caracteres o menos.",
      "invalid-website": "Usa una dirección web como acme.studio.",
      failed: "No pudimos guardar los ajustes. Inténtalo otra vez.",
    },
  },
  ogCard: {
    projectBadge: "Diseño compartido",
    organizationBadge: "Galería pública",
    madeWith: "Diseño hecho con Pixel Kit",
    galleryMadeWith: "Diseños hechos con Pixel Kit",
    siteBadge: "Editor de diseño + MCP",
    siteTitle: "Un editor que tu IA puede usar",
    siteTagline: "Diseña a mano o deja que tu IA diseñe por MCP",
  },
  remix: {
    cta: "Remix",
    ctaLabel: "Remix de {name}",
    ctaConnect: "Hazlo tú",
    ctaConnectLabel: "Haz el tuyo a partir de {name} con tu IA",
    viewDesign: "Ver {name}",
    copying: "Copiando el diseño a tu espacio de trabajo…",
    noOrganization:
      "Necesitas un espacio de trabajo donde puedas crear proyectos para copiar este diseño.",
    failed: "No pudimos copiar este diseño.",
    notFound: "Este diseño ya no es público.",
    retry: "Reintentar",
    back: "Volver al diseño",
    goHome: "Ir a mis proyectos",
  },
  publicGallery: {
    homeLink: "Inicio de Pixel Kit",
    eyebrow: "Diseños públicos",
    designsCount: "{count, plural, one {# diseño} other {# diseños}}",
    emptyTitle: "Todavía no hay diseños públicos",
    emptyDescription: "Cuando {name} comparta un diseño, aparecerá aquí.",
    untitled: "Diseño sin título",
    openDesign: "Abrir {name}",
    madeWith: "Hecho con Pixel Kit",
    tryIt: "Diseña gratis",
    loadMore: "Cargar más diseños",
    loadingMore: "Cargando diseños…",
    loadMoreError: "No pudimos cargar más diseños.",
    retry: "Reintentar",
    website: "Sitio web: {label}",
    shareGallery: "Copiar enlace",
    linkCopied: "Enlace de la galería copiado",
    promptLabel: "Prompt",
    copyPrompt: "Copiar prompt",
    promptCopied: "Prompt copiado",
    remixWithAgent: "Remix con tu agente",
  },
  onboarding: {
    cta: "Hazlo con tu IA",
    ctaHint: "Conecta Claude, Cursor o Gemini y diseña desde el chat",
    connect: {
      title: "Conecta tu agente",
      subtitle: "Tu IA diseña en pixel-kit por ti. Un solo paso.",
      otherClient: "Otro cliente",
      creating: "Preparando tu comando…",
      stepRun: "Ejecuta esto en tu terminal",
      stepConfig: "Agrégalo a {client}",
      stepAsk: "Pídeselo a tu IA",
      ideaLabel: "¿Qué quieres diseñar?",
      ideaDefault: "una cafetería",
      prompt:
        "Usando pixel-kit, diseña una landing para {idea}: portada, secciones clave y un llamado a la acción.",
      promptSample:
        'Usando pixel-kit, abre el proyecto "{project}" y rediséñalo para {idea}. Mantén la estructura y cambia los textos, colores e imágenes.',
      sampleReady: 'Agregamos el proyecto de ejemplo "{project}" a tu espacio.',
      remixReady:
        'Copiamos "{project}" a tu espacio. Pídele a tu IA que lo haga tuyo.',
      galleryPromptNote:
        "Guardamos el prompt que hizo este diseño. Pégalo en tu IA para partir de él.",
      openSample: "Abrir proyecto de ejemplo",
      promptLabel: "Prompt",
      copyPrompt: "Copiar prompt",
      openIn: "Abrir en {client}",
      promptCopied: "Prompt copiado",
      limit: "Llegaste al límite de {limit} tokens.",
      manageTokens: "Gestionar tokens",
      failed: "No pudimos crear el token.",
      retry: "Reintentar",
      waiting: "Esperando a tu IA…",
      waitingHint: "Ejecuta el comando y envía el prompt.",
      connected: "Conectado",
      seeProjects: "Ver mis proyectos",
      skip: "Omitir por ahora",
      timedOut: "¿No conecta? Revisa la guía",
    },
    welcome: {
      title: "¿Cómo quieres empezar?",
      subtitle: "Elige uno. El otro lo puedes hacer después.",
      mcpTitle: "Diseñar con mi IA (MCP)",
      mcpDescription: "Conecta Claude, Cursor o Gemini y pídele un diseño.",
      mcpAction: "Conectar mi IA",
      templateTitle: "Empezar desde una plantilla",
      templateDescription:
        "Copia un diseño de la galería y edítalo en el editor.",
      templateAction: "Ver plantillas",
      templatesHeading: "Plantillas",
      useTemplate: "Usar plantilla",
      useTemplateLabel: "Usar plantilla {name}",
      skip: "Ir a mis proyectos",
    },
  },
  members: {
    title: "Miembros",
    loading: "Cargando miembros",
    tryAgain: "Reintentar",
    organizationsError: "No pudimos cargar tus organizaciones.",
    loadError: "No pudimos cargar los miembros.",
    invitationsError: "No pudimos cargar las invitaciones pendientes.",
    search: "Buscar miembros",
    searchPlaceholder: "Buscar por nombre o correo",
    clearSearch: "Borrar búsqueda",
    inviteMembers: "Invitar miembros",
    noMatch: 'Ningún miembro coincide con "{query}".',
    membersCount: "Miembros · {count}",
    inviteHint:
      "Invita a otras personas para trabajar juntos en los proyectos.",
    pendingCount: "Invitaciones pendientes · {count}",
    roles: {
      owner: "Propietario",
      admin: "Admin",
      editor: "Editor",
      viewer: "Lector",
    },
    roleDescriptions: {
      admin: "Puede gestionar miembros y todos los proyectos.",
      editor: "Puede crear y editar proyectos.",
      viewer: "Puede ver proyectos.",
    },
    row: {
      you: "Tú",
      roleFor: "Rol de {name}: {role}",
      moreActions: "Más acciones para {name}",
      remove: "Quitar de la organización",
    },
    pending: {
      meta: "Invitado por {name} · {expiry}",
      expired: "Vencida",
      expiresIn:
        "{count, plural, one {Vence en 1 día} other {Vence en # días}}",
      cancelling: "Cancelando...",
      cancel: "Cancelar invitación",
    },
    remove: {
      title: "¿Quitar a {name}?",
      description:
        "Perderá el acceso a todos los proyectos de {organization}. Puedes volver a invitarlo más tarde.",
      error: "No pudimos quitar a este miembro. Inténtalo de nuevo.",
      cancel: "Cancelar",
      removing: "Quitando...",
      submit: "Quitar",
    },
    invite: {
      title: "Invitar miembros",
      description: "Verán la invitación la próxima vez que abran pixel-kit.",
      email: "Correo",
      emailPlaceholder: "nombre@example.com",
      emailErrors: {
        "invalid-email": "Escribe un correo válido.",
        "already-member": "{email} ya es miembro.",
        "already-invited": "{email} ya tiene una invitación pendiente.",
      },
      role: "Rol",
      roleLabel: "Rol: {role}",
      sendError: "No pudimos enviar la invitación. Inténtalo de nuevo.",
      done: "Listo",
      cancel: "Cancelar",
      sending: "Enviando...",
      submit: "Enviar invitación",
    },
    invitations: {
      title: "Invitaciones",
      description: "Acepta para unirte a la organización y ver sus proyectos.",
      loading: "Cargando invitaciones",
      loadError: "No pudimos cargar tus invitaciones.",
      tryAgain: "Reintentar",
      empty: "No hay invitaciones pendientes.",
      invitedYou: "{name} te invitó como {role}",
      updateError: "No pudimos actualizar esta invitación. Inténtalo de nuevo.",
      declining: "Rechazando...",
      decline: "Rechazar",
      accepting: "Aceptando...",
      accept: "Aceptar",
    },
  },
  assets: {
    uploads: {
      limitsHint:
        "PNG, JPG, WebP o GIF, hasta 1 MB cada una (todas se optimizan)",
      overflow: "Puedes subir hasta {max} imágenes a la vez.",
      failures: {
        "unsupported-type":
          "Este tipo de archivo no es compatible. Usa PNG, JPG, WebP o GIF.",
        "too-large":
          "Esta imagen es demasiado grande, incluso optimizada (máx. 1 MB).",
        "optimize-failed": "No pudimos optimizar esta imagen.",
        forbidden: "No tienes permiso para subir imágenes.",
        server: "No pudimos subir esta imagen. Inténtalo de nuevo.",
      },
      label: "Subidas",
      queueFailed:
        "{count, plural, one {# subida falló} other {# subidas fallaron}}",
      queueUploading: "Subiendo {current} de {total}",
      waiting: "En espera",
      optimizing: "Optimizando...",
      failed: "Falló",
      fileFailed: "{name}: {reason}",
      uploadingFile: "Subiendo {name}",
      retryFile: "Reintentar la subida de {name}",
      dismissFile: "Descartar {name}",
      uploadingToast: "Subiendo {name}...",
      inserted: "Imagen añadida al lienzo y a Recursos",
      savedToAssets: "Imagen guardada en los Recursos del proyecto",
    },
    title: "Recursos",
    totals: "{count, plural, one {# recurso} other {# recursos}} · {size}",
    loadMore: {
      loading: "Cargando...",
      retry: "Reintentar",
      more: "Cargar más",
    },
    item: {
      open: "Abrir {name}",
      select: "Seleccionar {name}",
      moreActions: "Más acciones para {name}",
      unknown: "Desconocido",
      viewDetails: "Ver detalles",
      openProject: "Abrir proyecto",
      download: "Descargar",
      deleteImage: "Eliminar imagen...",
    },
    columns: {
      select: "Seleccionar",
      name: "Nombre",
      project: "Proyecto",
      size: "Tamaño",
      dimensions: "Dimensiones",
      uploadedBy: "Subido por",
      uploaded: "Subido",
      actions: "Acciones",
    },
    selection: {
      selectAllAssets: "Seleccionar todos los recursos",
      selected: "{count, plural, one {# seleccionado} other {# seleccionados}}",
      selectAll: "Seleccionar los {count}",
      clear: "Quitar selección",
      delete: "Eliminar {count}",
    },
    states: {
      loading: "Cargando recursos",
      emptyTitle: "Aún no hay recursos",
      emptyTitleIn:
        "Aún no hay recursos en <organization>{name}</organization>",
      emptyDescription: "Las imágenes que subas a un proyecto aparecen aquí.",
      goToProjects: "Ir a proyectos",
      loadError: "No pudimos cargar los recursos.",
      tryAgain: "Reintentar",
      searchError: "No pudimos cargar el resto de las imágenes para buscarlas.",
      searching: "Buscando en todas las imágenes...",
      noMatch: "Ningún recurso coincide con tus filtros.",
      clearFilters: "Quitar filtros",
      clearSearch: "Borrar búsqueda",
    },
    toolbar: {
      search: "Buscar recursos",
      searchPlaceholder: "Buscar por nombre",
      clearSearch: "Borrar búsqueda",
      project: "Proyecto",
      allProjects: "Todos los proyectos",
      type: "Tipo",
      allTypes: "Todos los tipos",
      uploadedBy: "Subido por",
      anyone: "Cualquiera",
      you: "Tú",
      all: "Todos",
      usageLabel: "Uso",
      usage: {
        all: "Todos",
        used: "En uso",
        unused: "Sin usar",
      },
      clearFilters: "Quitar filtros",
      sort: "Orden:",
      sorts: {
        newest: "Más recientes",
        oldest: "Más antiguos",
        name: "Nombre A-Z",
        largest: "Más pesados",
      },
      gridView: "Vista de cuadrícula",
      listView: "Vista de lista",
    },
    detail: {
      usageError: "No pudimos comprobar dónde se usa esta imagen.",
      tryAgain: "Reintentar",
      notUsed: "No se usa en ningún proyecto.",
      imageDetails: "Detalles de la imagen",
      project: "Proyecto",
      type: "Tipo",
      size: "Tamaño",
      dimensions: "Dimensiones",
      uploadedBy: "Subido por",
      unknown: "Desconocido",
      you: "Tú",
      uploaded: "Subido",
      usage: "Uso",
      download: "Descargar",
      openProject: "Abrir proyecto",
      deleteImage: "Eliminar imagen",
      onlyEditors: "Solo editores y administradores pueden eliminar recursos.",
      loading: "Cargando imagen",
      loadError: "No pudimos cargar esta imagen.",
      close: "Cerrar",
      notFoundTitle: "Imagen no encontrada",
      notFoundDescription: "Esta imagen no existe o fue eliminada.",
    },
    usage: {
      unused: "No se usa en ningún proyecto.",
      layers: "{count, plural, one {# capa} other {# capas}}",
      acrossProjects: "Se usa en {layers} de {count} proyectos",
      inThisProject: "Se usa en {layers} de este proyecto",
      inProject: "Se usa en {layers} de {project}",
      severalInProject:
        "{count, plural, one {# de ellas se usa} other {# de ellas se usan}} en {layers} de {project}.",
      severalAcrossProjects:
        "{count, plural, one {# de ellas se usa} other {# de ellas se usan}} en {layers} de {projects} proyectos.",
      checkError:
        "{count, plural, one {No pudimos comprobar dónde se usa esta imagen.} other {No pudimos comprobar dónde se usan estas imágenes.}}",
      checking:
        "{count, plural, one {Comprobando dónde se usa esta imagen} other {Comprobando dónde se usan estas imágenes}}",
      tryAgain: "Reintentar",
      placeholder: "Esas capas mostrarán un marcador de imagen vacío.",
      projectLayers: "{project} · {layers}",
      moreProjects:
        "{count, plural, one {y # proyecto más} other {y # proyectos más}}",
    },
    delete: {
      titleOne: '¿Eliminar "{name}"?',
      descriptionOne:
        "Esto elimina la imagen de {project} para siempre. No se puede deshacer.",
      confirmOne: "Eliminar imagen",
      forbiddenOne: "No tienes permiso para eliminar esta imagen.",
      failedOne: "No pudimos eliminar esta imagen. Inténtalo de nuevo.",
      titleMany: "¿Eliminar {count} imágenes?",
      descriptionMany:
        "Esto las elimina de sus proyectos para siempre. No se puede deshacer.",
      confirmMany: "Eliminar {count} imágenes",
      forbiddenMany: "No tienes permiso para eliminar estas imágenes.",
      failedMany: "No pudimos eliminar estas imágenes. Inténtalo de nuevo.",
      cancel: "Cancelar",
      deleting: "Eliminando...",
      deleteUnused: "Eliminar {count} sin usar",
      toast: {
        deleted:
          "{count, plural, one {Imagen eliminada} other {# imágenes eliminadas}}",
        partial:
          "{deleted, plural, one {# imagen eliminada} other {# imágenes eliminadas}}. {failed} no se pudieron eliminar.",
      },
    },
  },
  editor: {
    agentEdit: {
      live: "Tu IA está editando…",
      done: "{count, plural, =0 {Tu IA cambió el diseño} one {Tu IA cambió # capa} other {Tu IA cambió # capas}}",
      undo: "Deshacer lo de la IA",
      undoing: "Deshaciendo…",
      dismiss: "Cerrar",
      undone: "Se deshizo lo último que hizo tu IA",
      failed: {
        stale:
          "El diseño cambió desde entonces, así que ya no se puede deshacer",
        unsaved: "Guarda tus cambios primero y vuelve a deshacer",
        unavailable: "Ya no se puede deshacer lo último que hizo la IA",
        rejected: "No se pudo deshacer lo último que hizo la IA",
        network:
          "No se pudo deshacer. Revisa tu conexión e inténtalo de nuevo.",
      },
    },
    toasts: {
      iconLoadFailed: "No se pudo cargar el icono",
      saveFailed:
        "No se pudieron guardar tus cambios. Se volverá a intentar pronto.",
      exported:
        "{count, plural, one {Imagen exportada} other {# imágenes exportadas}}",
      exportFailed: "No se pudo exportar la selección",
      codeCopied: "Código {format} copiado",
      codeCopiedWithWarnings:
        "{count, plural, one {# aviso de la exportación} other {# avisos de la exportación}}",
      codeNothing: "Selecciona una capa para exportar su código",
      codeCopyFailed: "No se pudo copiar el código al portapapeles",
      externalUpdated: "Proyecto actualizado con los últimos cambios",
      externalLoadFailed:
        "No se pudieron cargar los últimos cambios. Se volverá a intentar pronto.",
      versionSaved: "Se guardó tu versión",
      updateFailed: "No se pudo actualizar el proyecto",
      elementsDropped:
        "{count, plural, one {No se pudo cargar # elemento} other {No se pudieron cargar # elementos}}",
      restoreFailed:
        "No se pudieron restaurar tus cambios sin guardar. Se abrió la versión guardada.",
    },
    fonts: {
      familyMixed: "Familia tipográfica: Mixta",
      family: "Familia tipográfica: {family}",
      mixed: "Mixta",
      notInCatalogHint:
        "Esta fuente no está en el catálogo. Se muestra con una fuente alternativa hasta que elijas otra.",
      notInCatalog: "No está en el catálogo",
      choose: "Elegir fuente",
      title: "Fuentes",
      close: "Cerrar",
      search: "Buscar fuentes",
      searchPlaceholder: "Buscar fuentes…",
      category: "Categoría",
      all: "Todas",
      categories: {
        sans: "Sans serif",
        serif: "Serif",
        display: "Display",
        rounded: "Redondeada",
        mono: "Monoespaciada",
        handwriting: "Manuscrita",
        pixel: "Pixel",
      },
      sections: {
        current: "Actual",
        recent: "Recientes",
        all: "Todas las fuentes",
      },
      count: "{count, plural, one {# fuente} other {# fuentes}}",
      countIn: "{count} · {category}",
      weights: "{count, plural, one {# peso} other {# pesos}}",
      noMatch: 'Ninguna fuente coincide con "{query}".',
      noMatchIn: 'Ninguna fuente coincide con "{query}" en {category}.',
      searchAll: "Buscar en todas las categorías",
    },
    icons: {
      choose: "Elegir icono",
      change: "Cambiar icono: {name}",
      changeFrom: "Cambiar icono: {name} de {catalog}",
      title: "Iconos y logos",
      close: "Cerrar",
      search: "Buscar iconos y logos",
      searchPlaceholder: "Buscar iconos y logos…",
      type: "Tipo",
      catalog: "Catálogo",
      all: "Todos",
      groups: { icons: "Iconos", logos: "Logos" },
      loading:
        "{group, select, logos {Cargando logos} other {Cargando iconos}}",
      loadingSummary:
        "{group, select, logos {Cargando logos…} other {Cargando iconos…}}",
      loadError:
        "{group, select, logos {No se pudieron cargar los logos.} other {No se pudieron cargar los iconos.}}",
      indexError:
        "{group, select, logos {No se pudo cargar el índice de logos.} other {No se pudo cargar el índice de iconos.}}",
      setError:
        "{group, select, logos {No se pudieron cargar los logos de {catalog}.} other {No se pudieron cargar los iconos de {catalog}.}}",
      retry: "Reintentar",
      noResults:
        'Sin resultados para "{query}". Prueba en inglés o con otra palabra.',
      noResultsIn: 'Sin resultados para "{query}" en {catalog}.',
      searchAll: "Buscar en todos los catálogos",
      logosNotice:
        "Los logos son marcas registradas de sus dueños. Úsalos según sus guías de marca.",
      count:
        "{group, select, logos {{total, plural, one {# logo} other {# logos}}} other {{total, plural, one {# icono} other {# iconos}}}}",
      withCatalog: "{count} · {catalog}",
      inCatalogs:
        "{count} en {catalogs, plural, one {# catálogo} other {# catálogos}}",
      attribution:
        "{group, select, logos {Logos de {catalog}} other {Iconos de {catalog}}} · {license} · ",
      results: "{total, plural, one {# resultado} other {# resultados}}",
      groupHeader: "{catalog} · {total, number}",
      seeAll: "Ver los {total, number}",
      grid: "Iconos",
      cellLabel: "{title}, {catalog}",
      cellTooltip: "{title} · {catalog}",
      trademark: "{spdx} · Marca registrada",
      catalogLicense: "{catalog} · {license}",
      recent: "Recientes",
      clear: "Borrar",
      variants: {
        default: "Insertar predeterminado",
        light: "Insertar versión clara",
        dark: "Insertar versión oscura",
        wordmark: "Insertar logotipo",
        "wordmark-light": "Insertar logotipo claro",
        "wordmark-dark": "Insertar logotipo oscuro",
      },
    },
    props: {
      fillColor: "Color de relleno",
      strokeColor: "Color del trazo",
      borderRadius: "Radio de esquina",
      borderTopLeftRadius: "Radio superior izquierdo",
      borderTopRightRadius: "Radio superior derecho",
      borderBottomRightRadius: "Radio inferior derecho",
      borderBottomLeftRadius: "Radio inferior izquierdo",
      gap: "Espaciado",
      padding: "Margen interno",
      paddingTop: "Margen interno superior",
      paddingRight: "Margen interno derecho",
      paddingBottom: "Margen interno inferior",
      paddingLeft: "Margen interno izquierdo",
      textStyle: "Estilo de texto",
    },
    inspector: {
      headings: {
        page: "Página",
        draw: "Dibujo",
        layer: "Capa",
        selected: "{count} capas seleccionadas",
      },
      appearance: "Apariencia",
      opacity: "Opacidad",
      individualCorners: "Esquinas individuales",
      dimensions: "Dimensiones",
      fillWidth: "Rellenar el ancho del contenedor",
      fillHeight: "Rellenar el alto del contenedor",
      width: "Ancho",
      height: "Alto",
      filled: "Rellenar",
      export: "Exportar",
      exporting: "Exportando…",
      copyReact: "Copiar React",
      copyHtml: "Copiar HTML",
      copyCodeHint: "React + Tailwind o HTML, con el mismo orden que el lienzo",
      quality: "{level} · {scale}x",
      qualities: {
        LOW: "Baja",
        MEDIUM: "Media",
        HIGH: "Alta",
      },
      fill: "Relleno",
      chooseImage: "Elegir imagen",
      alignment: "Alineación",
      align: {
        "top-left": "Alinear arriba a la izquierda",
        "top-center": "Alinear arriba al centro",
        "top-right": "Alinear arriba a la derecha",
        "middle-left": "Alinear al medio a la izquierda",
        "middle-center": "Alinear al centro",
        "middle-right": "Alinear al medio a la derecha",
        "bottom-left": "Alinear abajo a la izquierda",
        "bottom-center": "Alinear abajo al centro",
        "bottom-right": "Alinear abajo a la derecha",
      },
      layout: "Diseño",
      direction: "Dirección",
      directions: {
        column: "Dirección vertical",
        row: "Dirección horizontal",
      },
      wrap: "Ajustar en líneas",
      addAutoLayout: "Añadir diseño automático",
      removeAutoLayout: "Quitar diseño automático",
      individualPadding: "Margen interno por lado",
      position: "Posición",
      xPosition: "Posición X",
      yPosition: "Posición Y",
      rotation: "Rotación",
      typography: "Tipografía",
      fontWeight: "Peso de la fuente",
      fontSize: "Tamaño de la fuente",
      text: "Texto",
      shadow: "Sombra",
      shadowColor: "Color de la sombra",
      shadowX: "Desplazamiento X de la sombra",
      shadowY: "Desplazamiento Y de la sombra",
      shadowBlur: "Desenfoque de la sombra",
      shadowOpacity: "Opacidad de la sombra",
      stroke: "Trazo",
      strokeWidth: "Grosor del trazo",
      strokeStyle: "Estilo del trazo",
      strokeStyles: {
        round: "Trazo redondeado",
        pen: "Trazo de pluma",
        flat: "Trazo plano",
      },
      strokeDash: "Guiones del trazo",
      canvas: "Lienzo",
      canvasColor: "Color del lienzo",
    },
    imagePicker: {
      title: "Elegir imagen",
      cancel: "Cancelar",
      useImage: "Usar imagen",
    },
    fields: {
      mixed: "Mixto",
      colorPicker: "Selector de {label}",
      copyColor: "Copiar color",
      setTransparent: "Hacer transparente",
      colorCopied: "Color copiado",
      colorCopyFailed: "No se pudo copiar el color",
    },
    colorPicker: {
      area: "Saturación y brillo",
      areaValue: "{saturation}% de saturación, {brightness}% de brillo",
      hue: "Tono",
      opacity: "Opacidad",
      format: "Formato de color",
      modeHex: "HEX",
      modeRgb: "RGB",
      modeHsl: "HSL",
      hex: "Valor hexadecimal",
      red: "Rojo",
      green: "Verde",
      blue: "Azul",
      saturation: "Saturación",
      lightness: "Luminosidad",
      redShort: "R",
      greenShort: "G",
      blueShort: "B",
      hueShort: "H",
      saturationShort: "S",
      lightnessShort: "L",
      alphaShort: "A",
      eyedropper: "Tomar color de la pantalla",
      recent: "Recientes",
      document: "En este documento",
      useColor: "Usar {color}",
    },
    variables: {
      types: {
        color: "Colores",
        number: "Números",
        textStyle: "Estilos de texto",
      },
      type: {
        color: "Color",
        number: "Número",
        textStyle: "Estilo de texto",
      },
      newOfType: {
        color: "Nueva variable de color",
        number: "Nueva variable numérica",
        textStyle: "Nueva variable de estilo de texto",
      },
      listOfType: {
        color: "Variables de color",
        number: "Variables numéricas",
        textStyle: "Variables de estilo de texto",
      },
      failures: {
        "duplicate-id": "No se pudo guardar la variable. Inténtalo de nuevo.",
        "duplicate-name": "Ya existe una variable con ese nombre.",
        "unknown-variable": "Esa variable se eliminó en otro lugar.",
        "unknown-mode": "Ese modo ya no existe.",
        "missing-mode-value": "Cada modo necesita un valor.",
        "type-mismatch": "Ese valor no encaja con el tipo de esta variable.",
        "too-many-variables":
          "Esta organización alcanzó el límite de variables.",
        conflict: "Las variables cambiaron en otro lugar. Inténtalo de nuevo.",
        forbidden: "No tienes permiso para editar variables.",
        "not-found": "Estas variables ya no están disponibles.",
        network: "No se pudo conectar con el servidor. Inténtalo de nuevo.",
        unknown: "No se pudo guardar la variable. Inténtalo de nuevo.",
      },
      nameInvalid:
        'El nombre no puede estar vacío ni terminar en "{separator}".',
      nameDuplicate: 'Ya existe una variable llamada "{name}".',
      created: "Variable creada",
      deleted: "Variable eliminada",
      loading: "Cargando variables",
      loadError: "No pudimos cargar las variables.",
      tryAgain: "Reintentar",
      emptyTitle: "Aún no hay variables",
      emptyDescription:
        "Los colores, números y estilos de texto que crees aquí se comparten en los proyectos de tu organización.",
      emptyDescriptionNamed:
        "Los colores, números y estilos de texto que crees aquí se comparten en los proyectos de {name}.",
      create: "Crear variable",
      emptyReadOnly: "Las variables que cree tu equipo aparecerán aquí.",
      noMatch: 'Ninguna variable coincide con "{query}".',
      clearSearch: "Borrar búsqueda",
      search: "Buscar variables",
      mode: "Modo",
      previewMode: "Modo de vista previa",
      modeWithoutBindings:
        "Esta página todavía no usa variables, así que cambiar de modo no cambia el canvas.",
      previewing: "Vista previa del modo {mode}",
      manage: "Gestionar variables",
      manageMore: "Gestionar variables…",
      emptyOfType: {
        color: "Aún no hay variables de color.",
        number: "Aún no hay variables numéricas.",
        textStyle: "Aún no hay variables de estilo de texto.",
      },
      searchOfType: {
        color: "Buscar variables de color",
        number: "Buscar variables numéricas",
        textStyle: "Buscar variables de estilo de texto",
      },
      dialog: {
        title: "Variables",
        titleNamed: "Variables · {name}",
        shared: "Se comparten con todos los proyectos de esta organización.",
        sharedNamed: "Se comparten con todos los proyectos de {name}.",
        saving: "Guardando…",
        saved: "Guardado",
        saveFailed: "No se pudo guardar ·",
        retry: "Reintentar",
        new: "Nueva",
        name: "Nombre",
        renameMode: "Renombrar modo",
        actions: "Acciones",
        close: "Cerrar",
        groups: "Grupos de variables",
        all: "Todas",
        modeName: "Nombre del modo",
      },
      apply: {
        apply: "Aplicar variable",
        applyTo: "Aplicar variable a {target}",
        targets: "Aplicar variable a",
      },
      chip: {
        label: "{label}: {name}. Cambiar variable",
        labelMissing: "{label}: {name}, no disponible. Cambiar variable",
        missingHint:
          "Esta variable se eliminó. La capa conserva su último valor.",
        unknownName: "Variable desconocida",
        loadingName: "Variable",
        missing: "No disponible",
        choose: "Elegir variable",
        detach: "Desvincular variable",
        fontWeightOf: "{label}, peso de la fuente",
        fontSizeOf: "{label}, tamaño de la fuente",
      },
      delete: {
        title: '¿Eliminar "{name}"?',
        usage:
          "{count, plural, =0 {Ninguna capa de este proyecto la usa. Las capas de otros proyectos mantienen su aspecto actual.} one {# capa de este proyecto la usa. Mantiene su aspecto actual, pero deja de actualizarse cuando cambie la variable.} other {# capas de este proyecto la usan. Mantienen su aspecto actual, pero dejan de actualizarse cuando cambie la variable.}}",
        pagesLoading:
          "Contando las capas que la usan mientras cargan las páginas…",
        cancel: "Cancelar",
        confirm: "Eliminar variable",
      },
      wasDeleted: "Esta variable se eliminó.",
      nameLabel: "Nombre de la variable",
      valueLabel: "{name}, {mode}",
      usage:
        "{count, plural, =0 {Aún no se usa en este proyecto} one {La usa # capa en este proyecto} other {La usan # capas en este proyecto}}",
      menu: {
        nameLabel: "Nombre de la variable",
        edit: "Editar",
        rename: "Renombrar",
        duplicate: "Duplicar",
        delete: "Eliminar",
        copyName: "Copiar nombre",
        nameCopied: "Nombre copiado",
        editNamed: "Editar {name}",
        moreActions: "Más acciones para {name}",
      },
    },
    sidebar: {
      left: "Barra lateral izquierda",
      right: "Barra lateral derecha",
      leftRail: "Barra lateral izquierda, compacta",
      rightRail: "Barra lateral derecha, compacta",
      collapse: "Minimizar barra lateral",
      expand: "Expandir barra lateral",
      tabs: {
        layers: "Capas",
        assets: "Recursos",
        variables: "Variables",
      },
    },
    search: {
      clear: "Borrar búsqueda",
    },
    pages: {
      title: "Páginas",
      newPage: "Nueva página",
      menu: {
        nameLabel: "Nombre de la página",
        rename: "Renombrar",
        delete: "Eliminar",
        deleteBlocked: "Borra o mueve sus componentes primero",
      },
    },
    layers: {
      expand: "Expandir",
      collapse: "Contraer",
      title: "Capas",
      deleteAllLabel: "Eliminar todas las capas",
      emptyTitle: "Aún no hay capas",
      emptyDescription: "Elige una herramienta y dibuja en el lienzo",
      deleteAll: {
        title: "¿Eliminar todas las capas?",
        description:
          "Se quitarán todas las capas de esta página. Puedes deshacerlo con Cmd+Z.",
        cancel: "Cancelar",
        confirm: "Eliminar todas",
      },
      menu: {
        nameLabel: "Nombre de la capa",
        rename: "Renombrar",
        createComponent: "Crear componente",
        detachInstance: "Desvincular instancia",
        lock: "Bloquear",
        unlock: "Desbloquear",
        hide: "Ocultar",
        show: "Mostrar",
        delete: "Eliminar",
        deleteComponent: "Eliminar componente",
        addVariant: "Agregar variante",
        selectInstances: "Seleccionar instancias",
        goToComponent: "Ir al componente",
        resetChanges: "Restablecer cambios",
        resetLayerChanges: "Restablecer cambios de esta capa",
      },
      instance: {
        hasOverrides:
          "{count, plural, one {# cambio} other {# cambios}}: {props}",
        missing: "Componente eliminado",
      },
    },
    components: {
      pageName: "Componentes",
      variantProperty: "Variante",
      variantDefault: "Default",
      variantValue: "Variante {position}",
      usage:
        "{instances, plural, one {# instancia} other {# instancias}} en {pages, plural, one {# página} other {# páginas}}",
      props: {
        text: "Texto",
        image: "Imagen",
        fillColor: "Relleno",
        strokeColor: "Borde",
        visible: "Visibilidad",
        width: "Ancho",
        height: "Alto",
      },
      library: {
        segmentLabel: "Recursos",
        components: "Componentes",
        images: "Imágenes",
        search: "Buscar componentes",
        emptyTitle: "Todavía no hay componentes",
        emptyDescription:
          "Selecciona un frame y usa Crear componente ({shortcut}).",
        noMatch: "Ningún componente coincide con «{query}»",
        clearSearch: "Borrar búsqueda",
        loadError: "No se pudieron cargar los componentes.",
        tryAgain: "Reintentar",
        insert: "Insertar {name}",
        variants: "{count, plural, one {# variante} other {# variantes}}",
        groupToggle: "Mostrar u ocultar {name}",
      },
      instance: {
        title: "Instancia",
        component: "Componente",
        searchComponents: "Buscar componentes",
        goTo: "Ir al componente",
        resetAll: "Restablecer todos los cambios",
        moreActions: "Más acciones de la instancia",
        detach: "Desvincular instancia",
        changes: "Cambios ({count})",
        resetOne: "Restablecer {layer}: {prop}",
        showMore: "Ver {count} más",
        partOf: "Parte de",
        resetLayer: "Restablecer cambios de esta capa",
        missing: "El componente se eliminó",
        restore: "Restaurar componente",
        detachShort: "Desvincular",
        editInComponent: "Edítalo en el componente",
        notOverridable: "Esta propiedad se edita en el componente principal",
        removedVariant: "{value} (eliminada)",
      },
      component: {
        title: "Componente",
        selectInstances: "Ver",
        variants: "Variantes",
        addVariant: "Agregar variante",
        create: "Crear componente",
      },
      deleteDialog: {
        title: "¿Eliminar «{name}»?",
        description:
          "{usage} quedarán sin componente. Conservan su aspecto y puedes restaurarlo desde cualquiera de ellas.",
        cancel: "Cancelar",
        confirm: "Eliminar componente",
      },
    },
    assets: {
      title: "Recursos",
      titleCount: "Recursos · {count}",
      upload: "Subir imágenes",
      sortLabel: "Ordenar recursos: {sort}",
      search: "Buscar recursos",
      loading: "Cargando recursos",
      loadError: "No pudimos cargar los recursos.",
      tryAgain: "Reintentar",
      emptyTitle: "Aún no hay imágenes",
      emptyDescription: "Suelta imágenes aquí o pégalas en el lienzo.",
      emptyReadOnly:
        "Las imágenes que se añadan a este proyecto aparecerán aquí.",
      noMatch: 'Ningún recurso coincide con "{query}".',
      clearSearch: "Borrar búsqueda",
      searchError: "No pudimos cargar el resto de las imágenes para buscarlas.",
      searching: "Buscando en todas las imágenes...",
      loadMore: {
        loading: "Cargando...",
        retry: "Reintentar",
        more: "Cargar más",
      },
      drop: "Suelta las imágenes para subirlas",
      menu: {
        moreActions: "Más acciones para {name}",
        insert: "Insertar en el lienzo",
        useAsFill: "Usar como relleno",
        showInOrganization: "Ver en los recursos de la organización",
        delete: "Eliminar imagen...",
      },
    },
    appBar: {
      projects: "Proyectos",
      newProject: "Nuevo proyecto",
      accountMenu: "Menú de cuenta",
      settings: "Ajustes",
      keyboardShortcuts: "Atajos de teclado",
      theme: "Tema",
      followOnX: "Seguir en X",
      logOut: "Cerrar sesión",
    },
    guest: {
      untitled: "Sin título",
      loading: "Cargando proyecto",
      loadError: "No se pudo abrir el proyecto",
      retry: "Reintentar",
      appBar: {
        home: "Proyectos en este navegador",
        share: "Compartir",
        newProject: "Nuevo proyecto",
        settings: "Ajustes",
        keyboardShortcuts: "Atajos de teclado",
        theme: "Tema",
      },
      galleryInvite: {
        title: "Edita este diseño:",
        body: "cambia un texto o mueve algo. El original no se toca.",
        dismiss: "Cerrar consejo",
      },
      storage: {
        saved: "Guardado en este navegador",
        saving: "Guardando…",
        unavailable: "No se pudo guardar localmente",
        signUp: "Crea una cuenta para guardar",
      },
      gate: {
        title: "Crea una cuenta para continuar",
        reasons: {
          export:
            "Exportar imágenes requiere una cuenta gratis. Regístrate y conserva este diseño.",
          share:
            "Compartir un enlace a este diseño requiere una cuenta gratis.",
          upload: "Las imágenes que subes se guardan en tu cuenta.",
          save: "Guarda este proyecto en tu cuenta para abrirlo desde cualquier lugar.",
        },
        meta: "No se pierde nada: tus proyectos del navegador pasan a tu cuenta.",
        keepGoing: "Seguir sin cuenta",
        unfinished:
          "No se terminó de iniciar sesión. Tu trabajo sigue guardado en este navegador: inténtalo de nuevo o elige otra opción.",
      },
      import: {
        moving:
          "{count, plural, one {Moviendo tu proyecto a tu cuenta…} other {Moviendo # proyectos a tu cuenta…}}",
        saved: "Tu proyecto se guardó en tu cuenta",
        savedMany: "{count} proyectos se guardaron en tu cuenta",
        failed:
          "No se pudo mover tu proyecto. Sigue guardado en este navegador.",
        rejected:
          "Este proyecto no se pudo mover (es muy grande o está dañado). Sigue guardado en este navegador.",
        forbidden:
          "No puedes crear proyectos en tus organizaciones. Sigue guardado en este navegador.",
        retry: "Reintentar",
        goToProjects: "Ir a mis proyectos",
        keepInBrowser: "Mantenerlo en este navegador",
        pickTitle: "Pasa tus proyectos a tu cuenta",
        pickDescription:
          "Elige cuáles traer. El resto queda en este navegador.",
        selectAll: "Seleccionar todos ({count})",
        notNow: "Ahora no",
        move: "{count, plural, one {Pasar # proyecto} other {Pasar # proyectos}}",
        partial:
          "Algunos proyectos no se pudieron mover. Siguen guardados en este navegador.",
        retryFailed: "Reintentar los fallidos",
        rowFailure: {
          failed: "No se pudo mover",
          rejected: "Muy grande o dañado",
          forbidden: "Sin permiso para crear proyectos",
        },
      },
      projects: {
        loading: "Cargando proyectos",
        title: "Proyectos en este navegador",
        notice:
          "Solo se guardan en este navegador. Crea una cuenta para tenerlos en cualquier lugar.",
        createAccount: "Crear cuenta",
        newProject: "Nuevo proyecto",
        emptyTitle: "Aún no hay proyectos",
        emptyDescription: "Crea uno y se guarda aquí automáticamente.",
        unavailable:
          "Este navegador no puede guardar proyectos. Crea una cuenta para no perder tu trabajo.",
        menu: "Acciones del proyecto",
        rename: "Renombrar",
        delete: "Eliminar proyecto",
        nameLabel: "Nombre del proyecto",
      },
      deleteProject: {
        title: "¿Eliminar {name}?",
        description:
          "Solo está guardado en este navegador, así que no se puede recuperar.",
        error: "No pudimos eliminar este proyecto. Inténtalo de nuevo.",
        cancel: "Cancelar",
        submit: "Eliminar proyecto",
      },
      empty: {
        title: "Las imágenes y las variables viven en una cuenta",
        description:
          "Crea una cuenta para subir imágenes y usar las variables de tu organización.",
        signUp: "Crear cuenta",
      },
      toasts: {
        storageUnavailable: "Crea una cuenta para no perder tus cambios",
        remixUnavailable: "Ese diseño ya no es público",
      },
    },
    tab: {
      nameLabel: "Nombre del proyecto",
      saving: "Guardando cambios",
      close: "Cerrar {name}",
      unsaved: "Cambios sin guardar",
      rename: "Renombrar",
      public: "Público",
      copyLink: "Copiar enlace",
      settings: "Ajustes del proyecto",
      closeTab: "Cerrar pestaña",
      closeOtherTabs: "Cerrar las demás pestañas",
      openProjects: "Proyectos abiertos",
    },
    settings: {
      title: "Ajustes del proyecto",
      description:
        "Nombre, visibilidad y la vista previa que se muestra al compartirlo.",
      name: "Nombre",
      public: "Público",
      publicOn: "Cualquiera con el enlace puede verlo.",
      publicOff: "Solo tu organización puede abrirlo.",
      copyLink: "Copiar enlace",
      slugLabel: "Dirección del proyecto",
      slugHint:
        "Letras minúsculas, números y guiones. Las direcciones anteriores siguen redirigiendo aquí.",
      slugErrors: {
        "too-short": "Usa al menos 3 caracteres.",
        "too-long": "Usa 60 caracteres o menos.",
        "invalid-characters":
          "Usa solo letras minúsculas, números y guiones simples, sin guion al inicio ni al final.",
        reserved: "Esa dirección está reservada. Prueba con otra.",
        "slug-taken": "Otro proyecto de esta organización usa esa dirección.",
      },
      prompt: "Prompt",
      promptHint:
        "El pedido que hizo este diseño. Se muestra en la galería pública para que otros lo remezclen.",
      promptPlaceholder: "Diseña una landing para una cafetería…",
      cover: "Página de portada",
      coverHint:
        "La página que se dibuja en la lista de proyectos y en las vistas previas al compartir.",
      coverAuto: "Automática (la página en la que estás)",
      done: "Listo",
    },
    unsaved: {
      title: "¿Descartar los cambios sin guardar?",
      description:
        "Algunos cambios no se pudieron guardar. Si continúas, se perderán.",
      cancel: "Cancelar",
      discard: "Descartar",
    },
    canvas: {
      crashed: "El lienzo dejó de funcionar varias veces seguidas.",
      retry: "Reintentar",
      editText: "Editar texto",
      menu: {
        copy: "Copiar",
        cut: "Cortar",
        paste: "Pegar",
        duplicate: "Duplicar",
        group: "Agrupar",
        bringToFront: "Traer al frente",
        sendToBack: "Enviar atrás",
        lock: "Bloquear",
        unlock: "Desbloquear",
        hide: "Ocultar",
        show: "Mostrar",
        delete: "Eliminar",
        selectAll: "Seleccionar todo",
        zoomIn: "Acercar",
        zoomOut: "Alejar",
        zoomToFit: "Ajustar a la vista",
        minimizeLeftSidebar: "Minimizar barra de capas",
        showLeftSidebar: "Mostrar barra de capas",
        minimizeRightSidebar: "Minimizar barra de propiedades",
        showRightSidebar: "Mostrar barra de propiedades",
        minimizeAllPanels: "Minimizar todos los paneles",
        showAllPanels: "Mostrar todos los paneles",
      },
    },
    load: {
      error: "No se pudo cargar el proyecto",
      retry: "Reintentar",
      loading: "Cargando proyecto",
      pageLoading: "Cargando página",
      pageError: "No se pudo cargar la página",
    },
    externalChange: {
      title: "Este proyecto cambió fuera del editor",
      description:
        "Otra persona, o una herramienta de IA conectada a pixel-kit, editó este proyecto. Tienes cambios sin guardar aquí. Elige qué versión conservar.",
      descriptionNamed:
        'Otra persona, o una herramienta de IA conectada a pixel-kit, editó "{name}". Tienes cambios sin guardar aquí. Elige qué versión conservar.',
      hint: "Cargar la nueva versión descarta tus cambios sin guardar. Conservar los tuyos reemplaza los otros cambios.",
      failed: {
        "keep-mine": "No pudimos guardar tu versión. Inténtalo de nuevo.",
        "load-new": "No pudimos cargar la nueva versión. Inténtalo de nuevo.",
      },
      saving: "Guardando...",
      keepMine: "Conservar la mía",
      loading: "Cargando...",
      loadNew: "Cargar la nueva versión",
    },
    tools: {
      label: "Herramientas",
      MOVE: "Mover",
      FRAME: "Marco",
      IMAGE: "Imagen",
      TEXT: "Texto",
      ICON: "Icono",
      DRAW: "Dibujar",
    },
    public: {
      emptyPage: "Esta página está vacía",
      madeWith: "Hecho con Pixel Kit",
      by: "por {name}",
      copyLink: "Copiar enlace",
      openInEditor: "Abrir en el editor",
      actions: "Acciones",
      organizationLink: "Ver todos los diseños públicos de {name}",
      page: "Página: {name}",
      pages: "Páginas",
    },
    embed: {
      expired:
        "Este enlace de vista previa caducó. Pide a tu IA que muestre el diseño otra vez.",
      invalid: "Este enlace de vista previa no es válido.",
    },
    zoom: {
      label: "Zoom",
      out: "Alejar",
      in: "Acercar",
      level: "Nivel de zoom {zoom}",
      to: "Zoom al {zoom}",
      fit: "Ajustar a la pantalla",
    },
  },
};
