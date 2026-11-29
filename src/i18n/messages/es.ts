import type { Messages } from "./en";

export const es: Messages = {
  common: {
    homeLink: "Inicio de Pixel kit",
    login: "Iniciar sesión",
    signup: "Registrarse",
    toggleTheme: "Cambiar tema",
    language: "Idioma",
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
      teams: "Equipos",
    },
    hero: {
      pill: "Nuevo: deja que la IA diseñe en tu canvas con MCP",
      titleStart: "Diseña interfaces, píxel a",
      titleEnd: "píxel.",
      description:
        "Pixel Kit es un editor de diseño que corre en tu navegador sobre su propio canvas rápido. Diseña a mano, o conecta Claude Code, Codex, Cursor o VS Code y deja que la IA construya las pantallas por ti.",
      primaryCta: "Empieza a diseñar",
      secondaryCta: "Mira lo que hizo la IA",
      note: "Gratis. Exporta a PNG cuando quieras.",
    },
    mock: {
      projectCoffee: "Cafetería",
      projectMobile: "App móvil",
      projectBrand: "Kit de marca",
      pageHome: "Inicio",
      pageMenu: "Menú",
      pageCheckout: "Pago",
      headline: "Mañanas lentas, buen café.",
      intro: "Tostados en pequeños lotes, a tu puerta cada semana.",
      button: "Pide ahora",
    },

    showcase: {
      eyebrow: "Galería",
      title: "Diseñado por IA, directo en el canvas.",
      description:
        "Cada pantalla de abajo la construyó un agente de IA a través del servidor MCP de Pixel Kit: frames, textos, íconos y capas reales y editables.",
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
    cta: {
      title: "Empieza a diseñar, o deja que tu IA empiece por ti.",
      description:
        "Crea una cuenta gratis, abre tu primer canvas y conecta tu agente de código en un minuto.",
      primaryCta: "Crear cuenta gratis",
    },
    footer: {
      nav: "Pie de página",
      tagline: "Un editor de diseño para la web, y para tu IA.",
      copyright: "© Pixel Kit",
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
      title: "Hola de nuevo",
      description: "Inicia sesión para seguir diseñando en Pixel kit.",
      noAccount: "¿No tienes cuenta?",
      createOne: "Crea una",
      submit: "Iniciar sesión",
      pending: "Iniciando sesión…",
    },
    signup: {
      title: "Crea tu cuenta",
      description: "Empieza a diseñar en minutos. Es gratis.",
      hasAccount: "¿Ya tienes cuenta?",
      loginInstead: "Inicia sesión",
      submit: "Crear cuenta",
      pending: "Creando cuenta…",
    },
    fields: {
      fullName: "Nombre completo",
      fullNamePlaceholder: "Ada Lovelace",
      email: "Correo",
      emailPlaceholder: "tu@estudio.com",
      password: "Contraseña",
      showPassword: "Mostrar contraseña",
      hidePassword: "Ocultar contraseña",
    },
    redirecting: "Redirigiendo…",
    strength: {
      weak: "Débil",
      fair: "Regular",
      good: "Buena",
      strong: "Fuerte",
    },
    hero: {
      badge: "Dentro del editor",
      login: {
        title: "Sigue donde lo dejaste.",
        body: "Tus páginas, capas, fuentes y variables están justo donde las dejaste.",
      },
      signup: {
        title: "Todo lo que necesitas para diseñar.",
        body: "{fonts} fuentes, {sets} sets de íconos y logos, variables con modos y un servidor MCP para tu IA.",
      },
    },

    errors: {
      emailRequired: "Escribe tu correo",
      emailInvalid: "Escribe un correo válido, como nombre@estudio.com",
      passwordRequired: "Escribe tu contraseña",
      invalidCredentials:
        "Ese correo y esa contraseña no coinciden. Inténtalo de nuevo o crea una cuenta.",
      emailTaken: "Ya existe una cuenta con este correo.",
      network:
        "No pudimos conectar con Pixel kit. Revisa tu conexión e inténtalo de nuevo.",
      generic: "Algo salió mal. Inténtalo de nuevo en un momento.",
      fullName: "Escribe un nombre de entre 1 y {max} caracteres",
      passwordRules: "Al menos {min} caracteres, una letra y un número.",
    },
  },
};
