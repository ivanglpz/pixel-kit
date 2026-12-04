export const en = {
  seo: {
    project: {
      title: "{name} by {author} · Pixel Kit",
      titleNoAuthor: "{name} · Pixel Kit",
      description:
        "Explore {name}, a design by {author} made with Pixel Kit. Open it to browse every page on the canvas, right in your browser.",
      descriptionNoAuthor:
        "Explore {name}, a design made with Pixel Kit. Open it to browse every page on the canvas, right in your browser.",
      imageAlt: "Preview of {name}",
      untitled: "Untitled design",
    },
    gallery: {
      title: "{name} · Public designs · Pixel Kit",
      description:
        "{count, plural, =0 {Public designs by {name}, made with Pixel Kit.} one {Explore # public design by {name}, made with Pixel Kit. Open it to browse every page right in your browser.} other {Explore # public designs by {name}, made with Pixel Kit. Open any of them to browse every page right in your browser.}}",
      imageAlt: "Public designs by {name}",
    },
    galleryMissing: {
      title: "Public gallery · Pixel Kit",
      description:
        "This gallery is private or no longer exists. Pixel Kit is a free design editor that runs in your browser.",
    },
    projectMissing: {
      title: "Shared design · Pixel Kit",
      description:
        "This design is private or no longer exists. Pixel Kit is a free design editor that runs in your browser.",
    },
    login: {
      title: "Log in · Pixel Kit",
      description:
        "Log in to Pixel Kit and keep designing in your browser, by hand or with AI through MCP.",
    },
    privacy: {
      title: "Privacy Policy · Pixel Kit",
      description:
        "What data Pixel Kit stores, why, who it is shared with and how to delete your account.",
    },
    security: {
      title: "Security and privacy · Pixel Kit",
      description:
        "What the Pixel Kit connector can see and do, how it signs in, how to revoke it and the limits of AI assistants.",
    },
    securityContact: {
      title: "Security contact · Pixel Kit",
      description:
        "How to report a security problem in Pixel Kit and what to expect.",
    },
    connect: {
      title: "Connect Pixel Kit to Claude and ChatGPT · Pixel Kit",
      description:
        "Step by step: add the Pixel Kit connector to Claude or ChatGPT so your AI assistant can design on your canvas.",
    },
    terms: {
      title: "Terms of Service · Pixel Kit",
      description:
        "The simple terms for using Pixel Kit, the design editor that runs in your browser.",
    },
    app: {
      title: "Pixel Kit",
      description: "Your Pixel Kit projects, assets and teams.",
    },
    editor: {
      title: "{name} · Pixel Kit",
      fallbackTitle: "Editor · Pixel Kit",
    },
  },
  common: {
    homeLink: "Pixel kit home",
    navigating: "Loading page",
    login: "Log in",
    signup: "Sign up",
    language: "Language",
    dates: {
      recently: "recently",
      justNow: "just now",
      edited: "Edited {when}",
    },
  },
  legal: {
    updated: "Last updated: December 3, 2026",
    pending: "[pending: to be completed by the operator]",
    draftNotice:
      "Draft: this text describes what Pixel Kit does today and is pending a final review. Items marked as pending are not final.",
    privacy: {
      title: "Privacy Policy",
      intro:
        "Pixel Kit is a design editor that runs in your browser and can be used by AI assistants through a connector. This policy explains what data we keep, why, who sees it and how you can delete it. We only collect what the app needs to work.",
      operator: {
        title: "Who is responsible",
        body: "Pixel Kit is operated by {operator}. For anything about your data, write to <mail>{email}</mail>.",
      },
      data: {
        title: "What we store",
        intro: "When you use Pixel Kit we store:",
        items: {
          account:
            "Your account: email, name and profile photo. If you sign in with Google or GitHub, we receive them from that provider; we never see your password there.",
          projects:
            "Your work: projects, pages, layers, variables and the organizations you create or join.",
          images:
            "Images you upload and project thumbnails, stored on Cloudinary.",
          session:
            "A session cookie that keeps you signed in, and access tokens you create to connect AI tools (we keep only a hash of each token, never the token itself).",
          analytics:
            "Usage analytics through PostHog or Google Analytics, depending on how the service is configured: pages you visit and actions in the app (for example, creating a project), plus technical data such as browser and approximate location. PostHog session recordings mask what you type.",
          connector:
            "Activity of the AI connector: which tool an AI assistant called on your account and when. The contents of your chats with the assistant never reach us.",
        },
      },
      use: {
        title: "How we use it",
        body: "Only to run Pixel Kit: sign you in, save and show your designs, share them with the people you choose, protect the service from abuse and learn which features are used so we can improve them. We don't sell your data, we don't use it for advertising and we don't use your designs to train AI models.",
      },
      sharing: {
        title: "Who we share it with",
        intro:
          "Only the services Pixel Kit runs on, each for its own purpose. Designs you make public can be seen by anyone with the link.",
        items: {
          hosting:
            "Our hosting and database providers, to run the app and store your data.",
          images: "Cloudinary, to store and serve images.",
          analytics:
            "PostHog or Google Analytics, to measure how the app is used.",
          signin: "Google or GitHub, when you choose to sign in with them.",
        },
      },
      ai: {
        title: "AI assistants and the connector",
        body: "When you connect an AI assistant such as Claude or ChatGPT, you authorize it to act on your account. What it reads from Pixel Kit (project names, layers, texts, images) is sent to that assistant's provider under the provider's own terms and privacy policy, which we don't control. You can disconnect it at any time from Settings. Pixel Kit does not send your designs to any AI provider on its own.",
      },
      retention: {
        title: "How long we keep it",
        body: "While your account is open. When you delete it, we delete your account, projects and images. Copies held by providers such as analytics follow their own retention settings.",
      },
      rights: {
        title: "Your choices",
        body: "You can ask us to give you a copy of your data, correct it or delete it. You can also revoke connector access, make designs private and sign out at any time. Depending on where you live, the law may give you additional rights; write to us and we will answer.",
      },
      children: {
        title: "Children",
        body: "Pixel Kit is not directed to children and we don't knowingly collect their data. If you think a child has an account, write to us and we will delete it.",
      },
      transfers: {
        title: "International transfers",
        body: "Our providers may process data in countries other than yours. We choose providers that protect it with standard safeguards.",
      },
      deletion: {
        title: "Delete your account",
        body: "You can ask us to delete your account and all its data at any time: write to <mail>{email}</mail> from your account's email. We delete your account, projects and images within 30 days.",
      },
      contact: {
        title: "Contact",
        body: "Questions about this policy: <mail>{email}</mail>. If we change it, we'll update the date at the top of this page.",
      },
    },
    terms: {
      title: "Terms of Service",
      intro:
        "By using Pixel Kit you agree to these terms. They are short and simple on purpose.",
      operator: {
        title: "Who provides the service",
        body: "Pixel Kit is provided by {operator}.",
      },
      use: {
        title: "Using Pixel Kit",
        body: "You need an account to design. Keep your login safe, and don't use Pixel Kit to break the law, harm others, upload malware, or overload or attack the service.",
      },
      content: {
        title: "Your content",
        body: "What you create is yours. You only give us the permission needed to store, show and process it so the app works, including showing designs you make public. Only upload what you have the right to use.",
      },
      connector: {
        title: "AI assistants and access tokens",
        body: "You can let an AI assistant or tool act on your account through the connector. Everything it does with your access counts as done by you, so review what it asks to do, keep access tokens private and revoke any you no longer use. Don't use the connector to scrape, overload or attack the service; calls are rate limited.",
      },
      service: {
        title: "The service",
        body: "Pixel Kit is provided as is, without warranties. Features can change and the service can be down or lose data, so keep copies of important work. As far as the law allows, we are not liable for damages from using it.",
      },
      thirdParties: {
        title: "Third-party services",
        body: "Pixel Kit works with services we don't control, such as Google, GitHub and the AI assistant you choose. Your use of them is covered by their own terms.",
      },
      termination: {
        title: "Ending your account",
        body: "You can stop using Pixel Kit and ask us to delete your account at any time. We may suspend accounts that break these terms.",
      },
      law: {
        title: "Governing law",
        body: "These terms are governed by the laws of {jurisdiction}.",
      },
      changes: {
        title: "Changes",
        body: "We may update these terms; the date at the top shows the current version. If you keep using Pixel Kit after a change, you accept the new terms.",
      },
      contact: {
        title: "Contact",
        body: "Questions about these terms: <mail>{email}</mail>.",
      },
    },
  },
  trust: {
    nav: {
      security: "Security and privacy",
      contact: "Security contact",
      connect: "Connect to Claude and ChatGPT",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      related: "More about trust",
    },
    security: {
      title: "Security and privacy",
      intro:
        "Pixel Kit lets an AI assistant such as Claude or ChatGPT read and edit your designs. This page explains, without marketing language, what it can see, what it can do, how you stay in control and where the limits are.",
      sees: {
        title: "What the connector can see",
        body: "When you connect an assistant, it can use the tools Pixel Kit exposes, on the account that authorized it and nothing else.",
        items: {
          designs:
            "Your projects, pages, layers, texts and variables, in the organizations you belong to.",
          organizations:
            "The names of your organizations and projects, so it can find where to work.",
          assets:
            "The images uploaded to your organizations (names and links), and screenshots of your pages that it asks for.",
        },
        not: "It does not see your password, your login provider data, other people's private projects, or your conversation with the assistant. We only receive the tool calls the assistant makes.",
      },
      uses: {
        title: "What we do with it",
        body: "We answer the tool call and nothing more: the assistant gets the data it asked for and, if you asked for an edit, the edit is saved in your project. We log which tool was called, when and with what result, so you can review it. We don't sell this data, we don't use it for advertising and we don't use it to train AI models. What the assistant does with the data afterwards is governed by its provider's own terms.",
      },
      auth: {
        title: "How it signs in",
        body: "You authorize each connection yourself, from your Pixel Kit account. The assistant never sees your password or your Google or GitHub credentials. Claude and ChatGPT connect with OAuth: you approve on a Pixel Kit screen and the assistant receives a limited access token. Coding tools can use a personal access token that you create in Settings; we store only its hash and show it once. A connection can do what you can do in Pixel Kit, no more.",
      },
      revoke: {
        title: "How to revoke access",
        body: "Open Settings, then Integrations, and revoke the connection or the token. It stops working immediately. You can also remove the connector from inside Claude or ChatGPT. If you suspect a token leaked, revoke it first and create a new one.",
      },
      destructive: {
        title: "Actions that delete things",
        body: "Some tools can delete data. They are marked as destructive, so assistants ask you before running them, and Pixel Kit does not delete on the first call: it first tells the assistant what would be deleted and only deletes when the same call is repeated with an explicit confirmation naming the target.",
        items: {
          project: "Delete a project.",
          page: "Delete a page.",
          variable: "Delete a variable.",
          layers: "Remove layers while editing a page.",
        },
      },
      limits: {
        title: "Honest limits",
        body: "No platform can guarantee full protection against prompt injection: text inside a design, such as a layer name or a copied paragraph, could try to steer an assistant. We return that content as data, clearly separated from our own messages, but the assistant decides what to do with it.",
        tips: {
          title: "What you can do",
          review:
            "Read what the assistant asks to do before you approve it, especially deletions.",
          scope:
            "Use a separate organization for work you let an assistant edit.",
          copies:
            "Keep a copy of important projects: you can duplicate them in the editor.",
          revoke:
            "Revoke connections and tokens you don't use, and check the activity in Settings.",
        },
      },
      report: {
        title: "Found a problem?",
        body: "Tell us on the security contact page. We read every report.",
        link: "Security contact",
      },
    },
    contact: {
      title: "Security contact",
      intro:
        "If you found a vulnerability or something that puts users' data at risk, tell us. This page says how.",
      how: {
        title: "How to report",
        body: "Write to <mail>{email}</mail>. Use a clear subject and tell us what you found, how to reproduce it and what you think the impact is. Please don't include other people's personal data. If you want to send it privately, say so and we will reply with a way to do it.",
      },
      scope: {
        title: "What to report",
        body: "Anything that lets someone read, change or delete data that isn't theirs, bypass sign-in, a connector token or a delete confirmation, make the connector reach internal networks, or inject instructions into an assistant through Pixel Kit content.",
      },
      rules: {
        title: "Ground rules",
        body: "Test only with your own accounts and data. Don't access other people's data, degrade the service or publish the details before we had a chance to fix it. If you follow these rules and act in good faith, we will not take action against you.",
      },
      response: {
        title: "What to expect",
        body: "We confirm that we received your report and keep you updated while we work on it.",
      },
      file: {
        title: "security.txt",
        body: "The same information, in the standard format for tools, is at <link>{path}</link>.",
      },
    },
    connect: {
      title: "Connect Pixel Kit to Claude and ChatGPT",
      intro:
        "Let your AI assistant read and design in your Pixel Kit projects. It takes a minute and you can disconnect it whenever you want.",
      before: {
        title: "Before you start",
        body: "You need a Pixel Kit account. Sign in first so you can approve the connection.",
      },
      url: {
        title: "The connector address",
        body: "Both assistants ask for this address (it uses Streamable HTTP):",
      },
      claude: {
        title: "Claude",
        steps: {
          open: "Open Settings and go to Connectors.",
          add: "Choose Add custom connector, name it Pixel Kit and paste the address above.",
          approve:
            "Sign in to Pixel Kit when asked and approve the connection.",
          use: "In a new chat, enable the Pixel Kit connector and ask for something to design.",
        },
      },
      chatgpt: {
        title: "ChatGPT",
        steps: {
          open: "Open Settings and go to Apps and connectors, then turn on developer mode in Advanced settings.",
          add: "Create a new connector, name it Pixel Kit and paste the address above.",
          approve:
            "Sign in to Pixel Kit when asked and approve the connection.",
          use: "In a new chat, add the Pixel Kit connector and ask for something to design.",
        },
      },
      coding: {
        title: "Coding tools",
        body: "Claude Code, Codex, Cursor and others connect with a personal access token. The setup guide has the commands ready to copy.",
        link: "Open the setup guide",
      },
      examples: {
        title: "Things to try",
        items: {
          list: "List my Pixel Kit projects.",
          landing:
            "Design a landing page for a coffee shop on a new page and show me a screenshot.",
          review:
            "Look at my Dashboard page and tell me which texts are too small to read.",
        },
      },
      disconnect: {
        title: "Disconnect",
        body: "Revoke it in Pixel Kit under Settings, Integrations, or remove the connector from Claude or ChatGPT. Read what the connector can and can't do on the security page.",
        link: "Security and privacy",
      },
    },
  },
  landing: {
    seo: {
      title: "Pixel Kit · A design editor your AI can use",
      keywords:
        "Pixel Kit, design editor, UI design, canvas, MCP server, AI design, Claude Code, Cursor, auto layout, export PNG, teams",
      description:
        "Pixel Kit is a free design editor that runs in your browser on its own fast canvas. Design by hand, or connect Claude Code, Codex or Cursor through MCP and let AI design on the canvas.",
    },
    header: {
      skip: "Skip to content",
      mainNav: "Main",
      showcase: "Showcase",
      features: "Features",
      mcp: "MCP",
      docs: "Docs",
      teams: "Teams",
      tryEditor: "Try the editor",
    },
    hero: {
      pill: "New: let AI design on your canvas with MCP",
      titleStart: "The design editor",
      titleEnd: "your AI can use.",
      description:
        "Design screens in your browser, or connect Claude Code, Cursor or Codex and let AI build them on the same canvas.",
      primaryCta: "Try the editor free",
      secondaryCta: "See what AI made",
      note: "No account needed. Open it and start designing.",
    },
    mock: {
      projectCoffee: "Coffee shop",
      projectMobile: "Mobile app",
      projectBrand: "Brand kit",
      designs: {
        coffee: {
          brand: "Aurora",
          pages: { one: "Home", two: "Menu", three: "Checkout" },
          headline: "Slow mornings, good coffee.",
          intro: "Small-batch roasts, delivered every week.",
          button: "Order now",
          layers: {
            root: "Home",
            nav: "Nav",
            headline: "Headline",
            intro: "Intro",
            button: "Button",
            cover: "Cover",
          },
          details: {
            navOne: "Menu",
            navTwo: "Roasts",
            navThree: "Story",
            cart: "Cart · 2",
            badge: "Roasted this week",
            price: "From $14",
            priceNote: "250 g bag",
            rating: "4.9",
            reviews: "2.1k reviews",
            seal: "Single origin",
          },
        },
        mobile: {
          brand: "Pulse",
          pages: { one: "Today", two: "Plans", three: "Profile" },
          headline: "Move a little every day.",
          intro: "Short plans that fit your week.",
          button: "Start today",
          layers: {
            root: "Today",
            nav: "Tab bar",
            headline: "Title",
            intro: "Subtitle",
            button: "Start button",
            cover: "Progress ring",
          },
          details: {
            greeting: "Good morning, Sam",
            goal: "Daily goal",
            steps: "8,420 steps",
            trend: "+12% this week",
            days: "M T W T F S S",
          },
        },
        brand: {
          brand: "Lumen",
          pages: { one: "Overview", two: "Colors", three: "Logo" },
          headline: "Make it yours.",
          intro: "Colors, fonts and logo in one kit.",
          button: "Export kit",
          layers: {
            root: "Brand sheet",
            nav: "Header",
            headline: "Slogan",
            intro: "Tagline",
            button: "Download",
            cover: "Palette",
          },
          details: {
            version: "Guidelines v2.0",
            primary: "Primary",
            typeface: "Typeface",
            light: "Light",
            dark: "Dark",
          },
        },
      },
    },

    showcase: {
      eyebrow: "Showcase",
      title: "Designed by AI, right on the canvas.",
      description:
        "Every screen below was built by an AI agent through the Pixel Kit MCP server: real, editable frames, text, icons and layers. Open one to explore it, or duplicate it and keep editing.",
      badge: "Made with MCP",
      showAll: "Show all designs",
      showLess: "Show fewer designs",
      imageAlt: "{title}: {kind} designed by AI in Pixel Kit",
      kinds: {
        mobileApp: "Mobile app",
        website: "Website",
        store: "Online store",
        dashboard: "Dashboard",
        guide: "Product guide",
      },
    },
    mcp: {
      eyebrow: "MCP server",
      title: "Connect your AI in a minute.",
      description:
        "Pixel Kit ships an MCP server. Create an access token, plug it into the coding agent you already use and ask it to design: it reads your pages, builds layers on the canvas and checks its own work.",
      cta: "Connect your AI",
      guide: "Read the setup guide",
      panelTitle: "Connect an AI client",
      panelSubtitle: "Settings · Integrations · Access tokens",
      oneClick: "1-click install",
      copyConfig: "Copy config",
      abilitiesTitle: "What the agent can do",
      tokenNote: "Tokens belong to your account and can be revoked anytime.",
      steps: {
        settings: {
          title: "Open Settings",
          description: "Go to Integrations → Access tokens.",
        },
        token: {
          title: "Create a token",
          description:
            "Name it after the tool that will use it, like “Cursor”.",
        },
        install: {
          title: "Install in one click",
          description:
            "Add it to Cursor or VS Code with one click, or copy the ready-made config for any other client.",
        },
      },
      abilities: {
        read: "Read pages and layers",
        build: "Build on the canvas",
        pick: "Pick fonts and icons",
        check: "Check its own work",
      },
    },
    features: {
      eyebrow: "Features",
      title: "A real design editor, built for the web.",
      fontsTitle: "{fonts} fonts, ready to use",
      fontsDescription:
        "Sans, serif, display, rounded, mono, handwriting and pixel fonts, each shown in its own face and loaded only when you use it.",
      iconsTitle: "{sets} icon and logo sets",
      iconsDescription:
        "{icons} icon sets and {logos} logo sets, from Lucide to Simple Icons. Search them and drop any icon on the canvas.",
      variablesTitle: "Variables and modes",
      variablesDescription:
        "Save colors, numbers and text styles as variables, then switch every layer between modes like light and dark.",
      autoLayoutTitle: "Auto layout",
      autoLayoutDescription:
        "Stack, space and align with direction, gap, padding and alignment that adapt as content changes.",
      layersTitle: "Pages and layers",
      layersDescription:
        "Split a project into pages and organize frames, text, images, icons and drawings in nested layers.",
      exportTitle: "Autosave and export",
      exportDescription:
        "Every change saves as you go. Export any frame or layer to PNG in three sizes.",
    },

    share: {
      eyebrow: "Share",
      title: "Share a link, not a file.",
      description:
        "Send anyone a public link to your project. It opens straight in the browser, drawn by the same renderer as the editor.",
      readOnly: "View only",
      fit: "Fit",
      pointNoAccount: "No account needed to view it.",
      pointZoom: "Fit to screen, zoom in and pan around.",
      pointViewOnly: "View only: nobody can change your design.",
    },
    workflow: {
      eyebrow: "Assets",
      title: "Bring your own assets.",
      description:
        "Drop images onto the canvas, keep them in your organization library and place them in any frame.",
      pointUpload: "Upload images and reuse them across projects.",
      pointTheme: "Switch between light and dark while you design.",
      pointExport: "Export any frame or layer to PNG.",
      assets: "Assets",
      upload: "Upload",
      hero: "Hero",
    },
    teams: {
      eyebrow: "Organizations",
      title: "One place for your team.",
      description:
        "Create an organization, invite members with roles and keep every project and asset together.",
      organization: "Studio",
      organizationStats: "4 members · 3 projects",
      owner: "Owner",
      editor: "Editor",
      joined: "Joined",
      invitationSent: "Invitation sent",
      accept: "Accept",
      decline: "Decline",
      sharedProjects: "Shared projects",
      projectMarketing: "Marketing site",
      projectMobile: "Mobile app",
      projectBrand: "Brand kit",
    },
    learn: {
      eyebrow: "Tutorials",
      title: "Learn Pixel Kit in a few minutes.",
      description:
        "Short step-by-step guides, from your first frame to letting your AI design. Open the editor and follow along: no account needed.",
      primaryCta: "Open the editor",
      allTutorials: "See all tutorials",
      allClips: "Watch all clips",
    },
    cta: {
      title: "Start designing, or let your AI start for you.",
      description:
        "Open a canvas now, no account needed. Sign in with Google or GitHub when you want your projects in the cloud and your AI connected.",
      primaryCta: "Try the editor free",
    },
    footer: {
      nav: "Footer",
      tagline: "A design editor for the web, and for your AI.",
      copyright: "© Pixel Kit",
      privacy: "Privacy",
      terms: "Terms",
      security: "Security",
      connect: "Connect AI",
    },
  },
  docs: {
    hub: {
      seo: {
        title: "Pixel Kit docs and tutorials · Pixel Kit",
        description:
          "Short step-by-step tutorials to use Pixel Kit: start as a guest or log in, create organizations and projects, use the editor, share designs, connect your AI with MCP and self-host.",
        keywords:
          "Pixel Kit docs, Pixel Kit tutorial, design editor tutorial, MCP setup, organizations, share designs, self-host",
      },
      eyebrow: "Docs",
      title: "Learn Pixel Kit",
      intro:
        "Short, step-by-step tutorials. Each one takes a couple of minutes, and you can follow along in the editor right away: no account needed to start.",
      tryCta: "Open the editor",
      loginCta: "Log in",
      tryNote:
        "Free. Your first design stays in this browser until you sign up.",
      clipsTitle: "Short clips",
      clipsDescription:
        "Seconds-long animations for each action, with the keys to press on Mac and Windows.",
      clipsCta: "Watch the clips",
      tutorialsTitle: "Tutorials",
      helpTitle: "Still stuck?",
      helpDescription:
        "Open an issue on GitHub and tell us what you were trying to do.",
      helpCta: "Ask on GitHub",
    },
    clips: {
      seo: {
        title: "Pixel Kit in short clips · Pixel Kit docs",
        description:
          "Seconds-long clips for every action in Pixel Kit: frames, text, images, shortcuts, variables, export, sharing and connecting your AI with MCP.",
        keywords:
          "Pixel Kit shortcuts, Pixel Kit clips, design editor shortcuts, design variables, MCP Claude Code, MCP Codex, MCP Cursor",
      },
      eyebrow: "Clips",
      title: "Pixel Kit in short clips",
      intro: "One action per clip, a few seconds each, with the keys to press.",
      or: "or",
      animationLabel: "Animation: {title}",
      stage: {
        sampleText: "Hello",
        project: "Landing",
        layers: "Layers",
        variables: "Variables",
        layerNames: {
          frame: "Frame",
          text: "Text",
          image: "Image",
          icon: "Icon",
          path: "Drawing",
        },
        autoLayout: "Auto layout",
        fill: "Fill",
        radius: "Corner radius",
        export: "Export",
        share: "Share",
        public: "Public",
        publicHint: "Anyone with the link can view it",
        copyLink: "Copy link",
        copied: "Copied",
        light: "Light",
        dark: "Dark",
        searchIcons: "Search icons",
        downloaded: "{file} downloaded",
        remix: "Use this design",
        remixed: "Copied to your projects",
        pageName: "Page 1",
        publicDesign: "Public design",
      },
      platforms: { mac: "Mac", windows: "Windows" },
      inputs: {
        click: "Click",
        drag: "Drag",
        scroll: "Scroll",
        middleDrag: "Wheel drag",
        dropFile: "Drop a file",
      },
      gestures: {
        createFrame: "Draw it",
        placeText: "Place the text",
        pasteImage: "Paste an image",
        dropImage: "Drop an image",
        drawPath: "Draw",
        select: "Select",
        addToSelection: "Add to selection",
        boxSelect: "Box select",
        move: "Move",
        keepRatio: "Resize keeping proportions",
        fromCenter: "Resize from the center",
        snapRotation: "Rotate in steps",
        duplicateDrag: "Duplicate while dragging",
        copy: "Copy",
        paste: "Paste",
        zoom: "Zoom",
        pan: "Pan",
        panMiddle: "Pan with the middle button",
      },
      groups: {
        create: "Create",
        edit: "Edit",
        view: "Tools and view",
        variables: "Variables",
        share: "Export and share",
        mcp: "Connect your AI with MCP",
      },
      items: {
        frame: {
          title: "Draw a frame",
          body: "Press W and drag on the canvas.",
        },
        text: { title: "Add text", body: "Press R, click and type." },
        image: {
          title: "Add an image",
          body: "Press E, paste one or drop a file on the canvas.",
        },
        icon: {
          title: "Add an icon",
          body: "Press A, search and click an icon.",
        },
        draw: { title: "Draw freehand", body: "Press S and drag." },
        select: {
          title: "Select layers",
          body: "Click a layer, add more with Shift, or drag a box.",
        },
        transform: {
          title: "Move, resize and rotate",
          body: "Drag the layer, its handles, or the handle above it to rotate.",
        },
        group: {
          title: "Group with auto layout",
          body: "Select layers and press Shift+A.",
        },
        duplicate: {
          title: "Duplicate and delete",
          body: "Hold Alt while dragging to leave a copy behind.",
        },
        undo: {
          title: "Undo and redo",
          body: "Step back and forward through every change.",
        },
        tools: {
          title: "Switch tools",
          body: "One key per tool, no need to reach the toolbar.",
        },
        "zoom-pan": {
          title: "Zoom and pan",
          body: "Zoom to the cursor and fit everything with Shift+1.",
        },
        "variables-create": {
          title: "Create variables",
          body: "Variables panel → New: a color, a number or a text style.",
        },
        "variables-use": {
          title: "Apply a variable",
          body: "Click the variable button next to a fill, radius, gap or font.",
        },
        "variables-combine": {
          title: "Combine variables and modes",
          body: "Mix colors, radius and text styles on one layer, then preview Light and Dark.",
        },
        export: {
          title: "Export to PNG",
          body: "Select a frame, pick a size in Export and download.",
        },
        share: {
          title: "Share a design",
          body: "Make the project public and copy its link.",
        },
        remix: {
          title: "Remix a design",
          body: "Open a public design and click Use this design.",
        },
        "mcp-token": {
          title: "Create your token",
          body: "Settings → Access tokens → Create token, then copy it.",
        },
      },
      mcp: {
        intro:
          "Two takes: create the token in Pixel Kit, then paste it in your AI tool.",
        takeOne: "1 · In Pixel Kit",
        takeTwo: "2 · In your AI tool",
        fullGuide: "Full MCP guide",
      },
      scene: {
        label: "Animation: connecting {client} to Pixel Kit",
        connected: "✓ pixel-kit connected",
        prompt: "Create a project with a login button",
        reply: "Done: project “Login” with a button. Screenshot checked.",
      },
    },
    tutorial: {
      seoTitle: "{title} · Pixel Kit docs",
      backToDocs: "All tutorials",
      position: "Tutorial {index} of {total}",
      stepsTitle: "Steps",
      tryTitle: "Try it now",
      tryDescription:
        "Open the editor in another tab and follow the steps. No account needed to start.",
      tryCta: "Open the editor",
      next: "Next: {title}",
      allTutorials: "Back to all tutorials",
      navigation: "Tutorial navigation",
      newTab: "(opens in a new tab)",
      selfHostingGuide: "Read the full self-hosting guide",
    },
    tutorials: {
      "getting-started": {
        title: "Get started",
        summary:
          "Design right away as a guest, then log in with Google or GitHub to keep your work.",
        steps: {
          one: {
            title: "Open the editor",
            body: "Click Start designing on the home page. The editor opens with a sample project, no account needed.",
          },
          two: {
            title: "Design as a guest",
            body: "Guest projects are saved in this browser. You can create several and switch between them with the tabs at the top.",
          },
          three: {
            title: "Know what needs an account",
            body: "Exporting images, sharing a link and uploading images ask you to sign up. Everything else works as a guest.",
          },
          four: {
            title: "Log in with Google or GitHub",
            body: "Click Log in and pick a provider. If you are new, we create your account and your first organization.",
          },
          five: {
            title: "Keep what you made",
            body: "After you log in, pick which projects from this browser to move to your account. They open from your projects list.",
          },
        },
      },
      organizations: {
        title: "Create an organization",
        summary:
          "Group projects and people, invite your team with roles and keep assets together.",
        steps: {
          one: {
            title: "Know what an organization is",
            body: "Every project lives in an organization. You get one when you sign up, and you can create more for teams or clients.",
          },
          two: {
            title: "Create one",
            body: "In your projects list, open the organization menu and choose Create organization. Give it a name and you're in.",
          },
          three: {
            title: "Invite members",
            body: "From the same menu, open Members and click Invite members. Enter their email and pick a role: Admin, Editor or Viewer.",
          },
          four: {
            title: "Switch between organizations",
            body: "The organization menu lists every organization you belong to. Picking one shows only its projects.",
          },
          five: {
            title: "Share assets",
            body: "Images you upload stay in that project's Assets. The organization's Assets page (organization menu → Assets) lists every image across its projects.",
          },
        },
      },
      projects: {
        title: "Create projects and pages",
        summary:
          "Start a project, split it into pages and let autosave keep every change.",
        steps: {
          one: {
            title: "Create a project",
            body: "In your projects list, click New project or press N. Name it, pick the organization and it opens in the editor.",
          },
          two: {
            title: "Add pages",
            body: "The left sidebar lists the project's pages. Click New page to add one, like Home, Checkout or Mobile.",
          },
          three: {
            title: "Organize pages",
            body: "Rename or delete pages from the same list. Each page has its own canvas and layers.",
          },
          four: {
            title: "Let it save",
            body: "Every change saves by itself a few seconds after you stop. The dot in the top bar shows unsaved changes.",
          },
          five: {
            title: "Manage projects",
            body: "Back in the projects list, a project's menu lets you rename, duplicate, copy its link or delete it.",
          },
        },
      },
      editor: {
        title: "Use the editor",
        summary:
          "Frames, text, images, layers and PNG export: the basics of the canvas.",
        steps: {
          one: {
            title: "Pick a tool",
            body: "Use the toolbar or a key: Q move, W frame, E image, R text, A icon, S draw. Drag on the canvas to create the layer.",
          },
          two: {
            title: "Build with frames",
            body: "Frames hold other layers. Click Add auto layout in the Layout section of the right sidebar, or select layers and press Shift+A, to stack them with gap, padding and alignment.",
          },
          three: {
            title: "Add text and images",
            body: "With the text tool, click and type, then change font, size and weight in Typography. Drop or paste an image onto the canvas, or use Fill → Choose image.",
          },
          four: {
            title: "Work with layers",
            body: "The left sidebar lists every layer: drag to reorder or nest, rename, hide or lock. Ctrl/Cmd+Z undoes and Ctrl/Cmd+Shift+Z redoes.",
          },
          five: {
            title: "Export to PNG",
            body: "Select a frame or layer and use Export in the right sidebar. Pick a quality and the PNG downloads.",
          },
        },
      },
      sharing: {
        title: "Share and remix",
        summary:
          "Make a design public, share its link, publish a gallery and let others duplicate it.",
        steps: {
          one: {
            title: "Make a project public",
            body: "In your projects list, open the project's menu and choose Make public. You can make it private again anytime.",
          },
          two: {
            title: "Share the link",
            body: "Choose Copy link. Anyone can open it in the browser, view only, without an account.",
          },
          three: {
            title: "Publish a gallery",
            body: "In the organization's Settings, turn on Public organization and pick a public address. Its public projects show up at /o/your-address.",
          },
          four: {
            title: "Remix a design",
            body: "Visitors can click Use this design on a public design to copy it into their own workspace and keep editing.",
          },
          five: {
            title: "Keep control",
            body: "Members, emails and private projects never show in the gallery, and nobody can change your original design.",
          },
        },
      },
      mcp: {
        title: "Connect your AI with MCP",
        summary:
          "Plug Claude Code, Codex, Cursor or VS Code into Pixel Kit and let it design on the canvas.",
      },
      "self-hosting": {
        title: "Self-host Pixel Kit",
        summary:
          "Run Pixel Kit on your own server: what you need, the variables and the commands.",
        steps: {
          one: {
            title: "Get what you need",
            body: "Node.js 24, pnpm 11, a MongoDB replica set (Atlas free tier works) and a Cloudinary account for image uploads.",
          },
          two: {
            title: "Set the variables",
            body: "Put MONGO_URI, JWT_SECRET, your Cloudinary keys and NEXT_PUBLIC_SITE_URL in .env.local, or in your host's environment.",
          },
          three: {
            title: "Turn on sign-in",
            body: "Create a Google or GitHub OAuth app with the callback /api/auth/google/callback or /api/auth/github/callback and set its client id and secret.",
          },
          four: {
            title: "Build and run",
            body: "Run pnpm install, pnpm build and pnpm start, then run scripts/create-indexes.ts once against the database. The app, the API and the MCP server run in the same process on port 3000.",
          },
          five: {
            title: "Read the full guide",
            body: "SELF_HOSTING.md has every variable, the database setup and deploys on Vercel, a VPS or Docker.",
          },
        },
      },
    },
    mcp: {
      seo: {
        title: "Connect your AI to Pixel Kit with MCP · Pixel Kit",
        description:
          "Step-by-step guide to connect Claude Code, Codex, Cursor, VS Code, Windsurf, Claude Desktop or Gemini CLI to Pixel Kit through MCP: server URL, access token, setup per client and troubleshooting.",
        keywords:
          "Pixel Kit MCP, MCP server, Claude Code MCP, Cursor MCP, VS Code MCP, Codex MCP, Windsurf MCP, Gemini CLI MCP, AI design",
      },
      eyebrow: "Guide",
      title: "Connect your AI to Pixel Kit",
      intro:
        "Pixel Kit has an MCP server. Point your AI client at it with a personal access token and the agent can read your projects, design on the canvas and check its own work.",
      contents: "On this page",
      url: {
        title: "Server URL",
        description:
          "This is where your client connects. It's a remote MCP server over HTTP: every request carries your token in the Authorization header.",
        label: "MCP server URL",
        copy: "Copy URL",
        copied: "URL copied",
        headerLabel: "Authorization header",
      },
      token: {
        title: "Create an access token",
        steps: {
          account: "Sign up or log in to Pixel Kit.",
          settings:
            "Open the profile menu at the top right and choose Settings.",
          tokens:
            "Go to Access tokens, type a name like “Cursor” and click Create token.",
          copy: "Copy the token right away (it starts with pk_). It's shown only once.",
        },
        note: "Tokens act as you: the agent sees the same organizations and projects you do, with your role. Revoke a token anytime from the same screen.",
        login: "Log in",
      },
      clients: {
        title: "Add it to your client",
        description:
          "Pick your tool and replace {placeholder} with your token. Inside Pixel Kit, right after you create a token, this same setup comes filled in, with 1-click install for Cursor and VS Code.",
      },
      check: {
        title: "Check that it works",
        description:
          "Restart or reload your client and open its MCP list (in Claude Code, run /mcp): pixel-kit should show as connected. Then ask something like:",
        prompts: {
          list: "List my Pixel Kit projects.",
          build:
            "Create a Pixel Kit project with a landing page hero and show me a screenshot.",
        },
      },
      tools: {
        title: "What the agent can do",
        groups: {
          read: "Read organizations, projects, pages and layers",
          build: "Create projects and pages and build layers on the canvas",
          assets: "Find fonts, icons and uploaded images",
          variables: "Use and manage design variables",
          check: "Take a screenshot of a page or a layer to check its work",
        },
      },
      troubleshooting: {
        title: "Common problems",
        items: {
          unauthorized: {
            problem: "401 or “unauthorized”",
            fix: "The token is wrong, was revoked or is missing “Bearer ”. Create a new one and paste the whole header again.",
          },
          notListed: {
            problem: "pixel-kit doesn't show up in the client",
            fix: "Check the file path and the JSON or TOML syntax, then restart the client. Windsurf needs a refresh of its MCP panel.",
          },
          node: {
            problem: "Claude Desktop doesn't start the server",
            fix: "Claude Desktop connects through mcp-remote, which needs Node.js. Install Node.js and restart Claude.",
          },
          forbidden: {
            problem: "forbidden or not_found",
            fix: "Viewers can read but not edit, and projects from organizations you don't belong to don't exist for the token. Ask an owner for access.",
          },
          rateLimited: {
            problem: "429 Too many requests",
            fix: "The limit is 120 calls a minute per token (a screenshot counts as 5). Wait for the time in Retry-After and continue.",
          },
        },
      },
    },
  },
  editorMock: {
    pages: "Pages",
    layers: "Layers",
    tabs: {
      layers: "Layers",
      assets: "Assets",
      variables: "Variables",
    },
    modes: {
      light: "Light",
      dark: "Dark",
    },
    mode: "Mode",
    position: "Position",
    dimensions: "Dimensions",
    typography: "Typography",
    weightRegular: "Regular",
    weightMedium: "Medium",
    weightBold: "Bold",
    fill: "Fill",
    layout: "Layout",
    gap: "Gap",
    padding: "Padding",
    export: "Export",
    exportQuality: "High · 2x",
    saved: "Saved",
    fonts: "Fonts",
    searchFonts: "Search fonts…",
    allCategories: "All",
    iconsAndLogos: "Icons and logos",
    searchIcons: "Search icons and logos…",
    icons: "Icons",
    logos: "Logos",
    weights: "{count, plural, one {# weight} other {# weights}}",
    fontCount: "{count} fonts",
    colors: "Colors",
    numbers: "Numbers",
    textStyles: "Text styles",
    layerNames: {
      home: "Home",
      header: "Header",
      logo: "Logo",
      title: "Title",
      cover: "Cover",
      sketch: "Sketch",
      nav: "Nav",
      headline: "Headline",
      intro: "Intro",
      button: "Button",
    },
    pageNames: {
      desktop: "Desktop",
      mobile: "Mobile",
    },
  },
  auth: {
    login: {
      title: "Log in or sign up",
      description:
        "Use your Google or GitHub account. New here? We'll create your account.",
      footer:
        "By continuing you agree to the <terms>Terms</terms> and <privacy>Privacy Policy</privacy>.",
    },
    hero: {
      badge: "Inside the editor",
      login: {
        title: "Pick up where you left off.",
        body: "Your pages, layers, fonts and variables are right where you left them.",
      },
    },
    oauth: {
      google: "Continue with Google",
      github: "Continue with GitHub",
      unavailable: "Sign-in isn't available right now. Try again later.",
      errors: {
        state:
          "Your sign-in took too long or was opened in another tab. Try again.",
        denied: "Sign-in was cancelled.",
        email:
          "Your Google or GitHub account needs a verified email. Verify it there and try again.",
        "provider-linked":
          "This email is already linked to a different account from that provider. Continue with that account or use the other provider.",
        failed: "We couldn't sign you in. Try again in a moment.",
      },
    },
  },
  oauth: {
    consent: {
      seoTitle: "Authorize access · Pixel Kit",
      title: "{client} wants to access Pixel Kit",
      description:
        "Signed in as you. After you allow it, {client} will return to {host}.",
      organizationLegend: "Choose the organization it can use",
      organizationHint:
        "It will only see and change projects in this organization.",
      scopesLegend: "What it will be able to do",
      scopes: {
        read: {
          label: "View",
          description:
            "See your organizations, projects, pages, layers, images and variables.",
        },
        edit: {
          label: "Edit",
          description:
            "Create projects and pages, change layers, upload images and manage variables.",
        },
        delete: {
          label: "Delete",
          description:
            "Delete projects, pages, layers and variables. This can't be undone.",
        },
      },
      alwaysOn: "Always included",
      revokeHint:
        "You can revoke this access any time from Settings → Access tokens.",
      allow: "Allow access",
      allowing: "Allowing…",
      deny: "Cancel",
      error: "We couldn't complete this. Try again.",
      noOrganizations:
        "You aren't a member of any organization yet. Create or join one in Pixel Kit, then connect again.",
      openApp: "Open Pixel Kit",
      invalid: {
        title: "This link can't be used",
        description:
          "The app that sent you here didn't send a valid request. Go back to it and start the connection again.",
      },
    },
  },
  toasts: {
    tokenRevoked: "Token revoked",
    connectionRevoked: "App disconnected",
    uploadTimedOut: "Upload timed out, try again",
    uploadFailed: "We couldn't upload the photo",
    sessionExpired: "Your session expired",
    removePhotoFailed: "We couldn't remove the photo",
    joinedOrganization: "You joined {name}",
    open: "Open",
    invitationDeclined: "Invitation declined",
    invitationSent: "Invitation sent to {email}",
    roleUpdated: "Role updated",
    roleUpdateFailed: "We couldn't change the role. Try again.",
    memberRemoved: "{name} was removed",
    invitationCancelled: "Invitation cancelled",
    invitationCancelFailed: "We couldn't cancel the invitation. Try again.",
    organizationCreated: "Organization created",
    organizationPublished: "Your organization is public",
    organizationSettingsSaved: "Settings saved",
    projectCreated: "Project created",
    projectDuplicated: "Project duplicated",
    duplicateFailed: "Couldn't duplicate the project",
    projectDeleted: "Project deleted",
    prefsSaveFailed: "Couldn't save your view preferences",
    linkCopied: "URL copied to clipboard",
    copyFailed: "Couldn't copy. Select the text and copy it manually.",
  },
  settings: {
    title: "Settings",
    description: "Manage your account and preferences.",
    sectionsNav: "Settings sections",
    close: "Close settings",
    groups: {
      account: "Account",
      preferences: "Preferences",
      integrations: "Integrations",
    },
    sections: {
      profile: "Profile",
      connections: "Connected accounts",
      appearance: "Appearance",
      shortcuts: "Shortcuts",
      tokens: "Access tokens",
    },
    leave: {
      profile: {
        title: "Discard changes?",
        description: "You have unsaved changes in your profile.",
        cancel: "Keep editing",
        confirm: "Discard",
      },
      token: {
        title: "Close without copying?",
        description: "You won't be able to see this token again.",
        cancel: "Cancel",
        confirm: "Close",
      },
    },
    appearance: {
      title: "Appearance",
      description: "Choose how Pixel Kit looks on this device.",
      theme: "Theme",
      themes: {
        system: "System",
        light: "Light",
        dark: "Dark",
      },
      language: "Language",
      languageDescription: "Choose the language of Pixel Kit.",
    },
    profile: {
      loading: "Loading your account",
      title: "Profile",
      description: "Your photo and name across Pixel Kit.",
      loadError: "We couldn't load your account.",
      tryAgain: "Try again",
      fullName: "Full name",
      email: "Email",
      emailLocked:
        "Your email comes from Google or GitHub and can't be changed here.",
      manageAccounts: "Manage sign-in accounts",
      fullNameError: "Enter a name between 1 and {max} characters",
      saveError: "We couldn't save your profile. Try again.",
      discard: "Discard",
      saving: "Saving…",
      save: "Save changes",
      updated: "Profile updated",
      avatarFileError: "Use a PNG, JPEG, WebP or GIF up to 5 MB.",
      changePhoto: "Change photo",
      uploadPhoto: "Upload photo",
      removePhoto: "Remove photo",
      photoHint: "PNG, JPEG, WebP or GIF. Up to 5 MB.",
      photoPending: "Not saved yet. Save changes to use this photo.",
    },
    connections: {
      title: "Connected accounts",
      description: "Accounts you use to sign in to Pixel kit.",
      connectedAs: "Connected as {email}",
      connected: "Connected",
      notConnected: "Not connected",
      connect: "Connect",
      connecting: "Connecting…",
      connectLabel: "Connect {provider}",
      disconnect: "Disconnect",
      disconnecting: "Disconnecting…",
      disconnectLabel: "Disconnect {provider}",
      lastMethod:
        "It's your only way to sign in. Connect another account first.",
      footnote:
        "You sign in to Pixel kit with these accounts. Keep at least one connected.",
      loading: "Loading connected accounts",
      loadError: "We couldn't load your connected accounts.",
      tryAgain: "Try again",
      empty: "No sign-in providers are available right now.",
      dialog: {
        title: "Disconnect {provider}?",
        description:
          "You won't be able to sign in with this {provider} account anymore. You can connect it again later.",
        cancel: "Cancel",
        confirm: "Disconnect",
      },
      toast: {
        connected: "{provider} connected.",
        disconnected: "{provider} disconnected.",
        connectStartFailed: "We couldn't start the connection. Try again.",
        disconnectFailed: "We couldn't disconnect the account. Try again.",
      },
      errors: {
        state: "The connection took too long. Try again.",
        denied: "Connection was cancelled.",
        email: "That {provider} account has no verified email.",
        "identity-taken":
          "This {provider} account is already connected to another Pixel kit user.",
        "provider-connected":
          "You already have a {provider} account connected. Disconnect it first.",
        "session-mismatch": "Your session changed while connecting. Try again.",
        failed: "We couldn't connect {provider}. Try again in a moment.",
      },
    },
    tokens: {
      loading: "Loading tokens",
      title: "Access tokens",
      description:
        "Personal tokens let AI tools like Claude Code, Codex, Cursor or VS Code read and edit your projects. Treat them like a password.",
      create: "Create token",
      creating: "Creating…",
      yourTokens: "Your tokens",
      loadError: "We couldn't load your tokens.",
      tryAgain: "Try again",
      empty:
        "No tokens yet. Create one to connect Claude Code, Codex, Cursor or VS Code.",
      howToConnect: "How to connect",
      guide: "Full setup guide",
      created: "Created {when}",
      lastUsed: "Last used {when}",
      neverUsed: "Never used",
      revoke: "Revoke",
      nameLabel: "Token name",
      namePlaceholder: "e.g. Claude Code on my laptop",
      nameRequired: "Enter a name for the token",
      nameTooLong: "Use {max} characters or fewer",
      limitReached:
        "You've reached the limit of {limit} tokens. Revoke one to create another.",
      createError: "We couldn't create the token. Try again.",
      copyNow: "Copy this token now. You won't be able to see it again.",
      tokenLabel: "Access token {name}",
      copy: "Copy token",
      copied: "Token copied",
      done: "Done",
      revokeDialog: {
        title: 'Revoke "{name}"?',
        description:
          "Any tool using this token will lose access to your projects right away. This can't be undone.",
        error: "We couldn't revoke this token. Try again.",
        cancel: "Cancel",
        revoking: "Revoking…",
        confirm: "Revoke",
      },
    },
    mcpConnections: {
      title: "Connected apps",
      description:
        "Apps you've allowed to use Pixel Kit through sign-in, like Claude or ChatGPT. Each one is limited to one organization.",
      loading: "Loading connected apps",
      loadError: "We couldn't load your connected apps.",
      tryAgain: "Try again",
      empty: "No connected apps yet.",
      connectedTo: "Organization: {organization}",
      unknownOrganization: "an organization you left",
      scopesLabel: "Can: {scopes}",
      scopeRead: "view",
      scopeEdit: "edit",
      scopeDelete: "delete",
      created: "Connected {when}",
      lastUsed: "Last used {when}",
      neverUsed: "Never used",
      revoke: "Revoke",
      revokeDialog: {
        title: 'Revoke "{name}"?',
        description:
          "This app will lose access to your projects right away. It will need your approval again to reconnect.",
        error: "We couldn't revoke this app. Try again.",
        cancel: "Cancel",
        revoking: "Revoking…",
        confirm: "Revoke",
      },
    },
    connect: {
      needToken:
        "Create a token to get a ready-to-paste setup with one-click install for Cursor and VS Code.",
      tool: "AI tool",
      addTo: "Add to {client}",
      setup: "{client} setup",
      instructions: {
        terminal:
          "{alternative, select, yes {Or run this} other {Run this}} in your terminal:",
        file: "{alternative, select, yes {Or add this} other {Add this}} to {path}:",
        fileRefresh: "Add this to {path}, then refresh the MCP panel:",
        claudeDesktop:
          "Needs Node.js. Open Settings → Developer → Edit Config, add this to {path} and restart Claude:",
      },
      copy: {
        command: "Copy command",
        config: "Copy config",
      },
      copied: {
        command: "Command copied",
        config: "Config copied",
      },
    },
    shortcuts: {
      title: "Shortcuts",
      description: "Keyboard shortcuts available in the editor.",
      search: "Search shortcuts",
      noMatch: 'No shortcuts match "{query}".',
      or: "or",
      groups: {
        Tools: "Tools",
        Edit: "Edit",
        View: "View",
      },
      actions: {
        "tool-MOVE": "Move",
        "tool-FRAME": "Frame",
        "tool-IMAGE": "Image",
        "tool-TEXT": "Text",
        "tool-ICON": "Icon",
        "tool-DRAW": "Draw",
        delete: "Delete selection",
        group: "Group selection",
        escape: "Clear selection",
        undo: "Undo",
        redo: "Redo",
        fit: "Fit canvas to screen",
        toggleLeftSidebar: "Collapse or expand left sidebar",
        toggleRightSidebar: "Collapse or expand right sidebar",
        toggleSidebars: "Collapse or expand both sidebars",
        createComponent: "Create component",
        detachInstance: "Detach instance",
      },
    },
  },
  dashboard: {
    projects: "Projects",
    loadError: "We couldn't load your projects.",
    tryAgain: "Try again",
    loading: "Loading projects",
    projectName: "Project name",
    newProjectShortcut: "New project (N)",
    columns: { name: "Name", organization: "Organization", edited: "Edited" },
    createOrganization: {
      title: "New organization",
      description:
        "Organizations group your projects and the people you work with.",
      name: "Name",
      namePlaceholder: "Acme Inc.",
      nameError: "Enter a name between 1 and {max} characters.",
      error: "We couldn't create the organization. Try again.",
      cancel: "Cancel",
      creating: "Creating...",
      submit: "Create organization",
    },
    createProject: {
      defaultName: "Untitled",
      title: "New project",
      description: "Name your project. You can change it later.",
      loadingOrganizations: "Loading organizations",
      organizationsError: "We couldn't load your organizations.",
      tryAgain: "Try again",
      noPermission: "You don't have permission to create projects.",
      name: "Name",
      organization: "Organization",
      error: "We couldn't create the project. Try again.",
      cancel: "Cancel",
      creating: "Creating...",
      submit: "Create project",
    },
    deleteProject: {
      title: "Delete {name}?",
      description:
        "This permanently deletes the project, its pages and its files. This can't be undone.",
      error: "We couldn't delete this project. Try again.",
      cancel: "Cancel",
      deleting: "Deleting...",
      submit: "Delete project",
    },
    invitationsBanner: {
      pending:
        "{count, plural, one {You have 1 pending invitation} other {You have # pending invitations}}",
      review: "Review",
    },
    noOrganization: {
      title: "You're not in any organization",
      description: "Create one to start adding projects.",
      create: "Create organization",
    },
    organizationNotFound: {
      title: "Organization not found",
      description: "It may have been deleted or you no longer have access.",
      goHome: "Go to your projects",
    },
    organizationSwitcher: {
      organizations: "Organizations",
      loading: "Loading organizations",
      switch: "Switch organization, current: {name}",
      members: "Members",
      settings: "Settings",
      assets: "Assets",
      invitationsLabel: "Invitations, {count} pending",
      invitations: "Invitations",
      createOrganization: "Create organization",
    },
    actions: {
      menu: "Project actions",
      linkCopied: "Link copied",
      open: "Open",
      "open-new-tab": "Open in new tab",
      rename: "Rename",
      duplicate: "Duplicate",
      "copy-link": "Copy link",
      delete: "Delete",
      makePrivate: "Make private",
      makePublic: "Make public",
    },
    empty: {
      title: "No projects yet",
      titleIn: "No projects in <organization>{name}</organization> yet",
      createFirst: "Create your first project to start designing.",
      willShowUp: "Projects created in this organization will show up here.",
      newProject: "New project",
      noMatch: 'No projects match "{query}".',
      clearSearch: "Clear search",
    },
    toolbar: {
      sort: "Sort:",
      sorts: {
        edited: "Last edited",
        "name-asc": "Name A to Z",
        "name-desc": "Name Z to A",
        created: "Created",
      },
      search: "Search projects",
      clearSearch: "Clear search",
      gridView: "Grid view",
      listView: "List view",
    },
  },
  organizationSettings: {
    title: "Settings",
    projects: "Projects",
    loading: "Loading settings",
    tryAgain: "Try again",
    organizationsError: "We couldn't load your organizations.",
    loadError: "We couldn't load the settings.",
    publicSection: "Public gallery",
    publicSectionDescription:
      "Share a page where anyone can browse the projects you made public, without an account.",
    publicLabel: "Public organization",
    publicHint:
      "Only projects marked as public are shown. Members, emails and private projects stay hidden.",
    slugLabel: "Public address",
    slugHint: "3 to 40 lowercase letters, numbers or hyphens.",
    slugPrivateHint:
      "It opens for visitors once the organization is public and saved.",
    slugCopy: "Copy address",
    readOnly: "Only owners and admins can change these settings.",
    save: "Save",
    saving: "Saving…",
    galleryLive: "Your gallery is live",
    statusPublic: "Public",
    statusPrivate: "Private",
    privateNotice:
      "The gallery is private. Anyone opening its link sees a not-found page.",
    linkLabel: "Gallery link",
    descriptionLabel: "Description",
    descriptionHint: "Shown at the top of your gallery and when you share it.",
    descriptionPlaceholder: "What does your team design?",
    descriptionCount: "{count}/{max}",
    websiteLabel: "Website",
    websiteHint: "Optional. Shown as a link in your gallery.",
    websitePlaceholder: "acme.studio",
    previewTitle: "Preview",
    previewHint: "How visitors see the top of your gallery.",
    previewEmptyDescription: "Add a description so visitors know who you are.",
    unsavedChanges: "You have unsaved changes.",
    copyLink: "Copy link",
    openGallery: "Open gallery",
    linkCopied: "Gallery link copied",
    errors: {
      "too-short": "Use at least 3 characters.",
      "too-long": "Use 40 characters or fewer.",
      "invalid-characters":
        "Use only lowercase letters, numbers and single hyphens, without a hyphen at the start or end.",
      "slug-required":
        "Choose a public address to make the organization public.",
      "invalid-visibility": "We couldn't save that. Reload and try again.",
      "slug-taken": "That address is taken. Try another one.",
      "description-too-long": "Use 280 characters or fewer.",
      "invalid-website": "Use a web address like acme.studio.",
      failed: "We couldn't save the settings. Try again.",
    },
  },
  ogCard: {
    projectBadge: "Shared design",
    organizationBadge: "Public gallery",
    madeWith: "Design made with Pixel Kit",
    galleryMadeWith: "Designs made with Pixel Kit",
    siteBadge: "Design editor + MCP",
    siteTitle: "A design editor your AI can use",
    siteTagline: "Design by hand, or let your AI design through MCP",
  },
  remix: {
    cta: "Use this design",
    ctaLabel: "Use this design: {name}",
    viewDesign: "View {name}",
    copying: "Copying the design to your workspace…",
    noOrganization:
      "You need a workspace where you can create projects to copy this design.",
    failed: "We couldn't copy this design.",
    notFound: "This design is no longer public.",
    retry: "Try again",
    back: "Back to the design",
    goHome: "Go to my projects",
  },
  publicGallery: {
    homeLink: "Pixel Kit home",
    eyebrow: "Public designs",
    designsCount: "{count, plural, one {# design} other {# designs}}",
    emptyTitle: "No public designs yet",
    emptyDescription: "When {name} shares a design, it will show up here.",
    untitled: "Untitled design",
    openDesign: "Open {name}",
    madeWith: "Made with Pixel Kit",
    tryIt: "Design for free",
    loadMore: "Load more designs",
    loadingMore: "Loading designs…",
    loadMoreError: "We couldn't load more designs.",
    retry: "Try again",
    website: "Website: {label}",
    shareGallery: "Copy link",
    linkCopied: "Gallery link copied",
  },
  onboarding: {
    cta: "Make it with your AI",
    ctaHint: "Connect Claude, Cursor or Gemini and design from chat",
    connect: {
      title: "Connect your AI",
      subtitle: "Your AI designs in pixel-kit for you. One step.",
      otherClient: "Other client",
      idleHint:
        "Creates a token for {client} and shows the command, ready to paste.",
      create: "Create token and show command",
      creating: "Creating token…",
      onceNote: "The token is shown only once. Revoke it anytime in Settings.",
      stepRun: "Run this in your terminal",
      stepRunCursor: "Add it to Cursor",
      stepAsk: "Ask your AI",
      prompt:
        "Create in pixel-kit a landing page for a coffee shop: hero, menu and location.",
      promptLabel: "Example prompt",
      copyPrompt: "Copy prompt",
      promptCopied: "Prompt copied",
      limit: "You reached the limit of {limit} tokens.",
      manageTokens: "Manage tokens",
      failed: "We couldn't create the token.",
      retry: "Retry",
      waiting: "Waiting for your AI…",
      waitingHint: "Run the command and send the prompt.",
      connected: "Connected",
      seeProjects: "See my projects",
      timedOut: "Not connecting? Check the guide",
    },
    welcome: {
      title: "How do you want to start?",
      subtitle: "Pick one. You can do the other later.",
      mcpTitle: "Design with my AI (MCP)",
      mcpDescription: "Connect Claude, Cursor or Gemini and ask for a design.",
      mcpAction: "Connect my AI",
      templateTitle: "Start from a template",
      templateDescription: "Copy a gallery design and edit it in the editor.",
      templateAction: "See templates",
      templatesHeading: "Templates",
      useTemplate: "Use template",
      useTemplateLabel: "Use template {name}",
      skip: "Go to my projects",
    },
  },
  members: {
    title: "Members",
    projects: "Projects",
    loading: "Loading members",
    tryAgain: "Try again",
    organizationsError: "We couldn't load your organizations.",
    loadError: "We couldn't load the members.",
    invitationsError: "We couldn't load the pending invitations.",
    search: "Search members",
    searchPlaceholder: "Search by name or email",
    clearSearch: "Clear search",
    inviteMembers: "Invite members",
    noMatch: 'No members match "{query}".',
    membersCount: "Members · {count}",
    inviteHint: "Invite people to work on projects together.",
    pendingCount: "Pending invitations · {count}",
    roles: {
      owner: "Owner",
      admin: "Admin",
      editor: "Editor",
      viewer: "Viewer",
    },
    roleDescriptions: {
      admin: "Can manage members and all projects.",
      editor: "Can create and edit projects.",
      viewer: "Can view projects.",
    },
    row: {
      you: "You",
      roleFor: "Role for {name}: {role}",
      moreActions: "More actions for {name}",
      remove: "Remove from organization",
    },
    pending: {
      meta: "Invited by {name} · {expiry}",
      expired: "Expired",
      expiresIn:
        "{count, plural, one {Expires in 1 day} other {Expires in # days}}",
      cancelling: "Cancelling...",
      cancel: "Cancel invite",
    },
    remove: {
      title: "Remove {name}?",
      description:
        "They will lose access to all projects in {organization}. You can invite them again later.",
      error: "We couldn't remove this member. Try again.",
      cancel: "Cancel",
      removing: "Removing...",
      submit: "Remove",
    },
    invite: {
      title: "Invite members",
      description:
        "They'll see the invitation the next time they open pixel-kit.",
      email: "Email",
      emailPlaceholder: "name@example.com",
      emailErrors: {
        "invalid-email": "Enter a valid email address.",
        "already-member": "{email} is already a member.",
        "already-invited": "{email} already has a pending invitation.",
      },
      role: "Role",
      roleLabel: "Role: {role}",
      sendError: "We couldn't send the invitation. Try again.",
      done: "Done",
      cancel: "Cancel",
      sending: "Sending...",
      submit: "Send invite",
    },
    invitations: {
      title: "Invitations",
      description: "Accept to join the organization and see its projects.",
      loading: "Loading invitations",
      loadError: "We couldn't load your invitations.",
      tryAgain: "Try again",
      empty: "No pending invitations.",
      invitedYou: "{name} invited you as {role}",
      updateError: "We couldn't update this invitation. Try again.",
      declining: "Declining...",
      decline: "Decline",
      accepting: "Accepting...",
      accept: "Accept",
    },
  },
  assets: {
    uploads: {
      limitsHint:
        "PNG, JPG, WebP or GIF, up to 1 MB each (every image is optimized)",
      overflow: "You can upload up to {max} images at a time.",
      failures: {
        "unsupported-type":
          "This file type isn't supported. Use PNG, JPG, WebP or GIF.",
        "too-large":
          "This image is too large, even after optimizing (max 1 MB).",
        "optimize-failed": "We couldn't optimize this image.",
        forbidden: "You don't have permission to upload images.",
        server: "We couldn't upload this image. Try again.",
      },
      label: "Uploads",
      queueFailed:
        "{count, plural, one {# upload failed} other {# uploads failed}}",
      queueUploading: "Uploading {current} of {total}",
      waiting: "Waiting",
      optimizing: "Optimizing...",
      failed: "Failed",
      fileFailed: "{name}: {reason}",
      uploadingFile: "Uploading {name}",
      retryFile: "Retry upload of {name}",
      dismissFile: "Dismiss {name}",
      uploadingToast: "Uploading {name}...",
      inserted: "Image added to the canvas and to Assets",
      savedToAssets: "Image saved to the project's Assets",
    },
    title: "Assets",
    projects: "Projects",
    totals: "{count, plural, one {# asset} other {# assets}} · {size}",
    loadMore: {
      loading: "Loading...",
      retry: "Try again",
      more: "Load more",
    },
    item: {
      open: "Open {name}",
      select: "Select {name}",
      moreActions: "More actions for {name}",
      unknown: "Unknown",
      viewDetails: "View details",
      openProject: "Open project",
      download: "Download",
      deleteImage: "Delete image...",
    },
    columns: {
      select: "Select",
      name: "Name",
      project: "Project",
      size: "Size",
      dimensions: "Dimensions",
      uploadedBy: "Uploaded by",
      uploaded: "Uploaded",
      actions: "Actions",
    },
    selection: {
      selectAllAssets: "Select all assets",
      selected: "{count} selected",
      selectAll: "Select all {count}",
      clear: "Clear",
      delete: "Delete {count}",
    },
    states: {
      loading: "Loading assets",
      emptyTitle: "No assets yet",
      emptyTitleIn: "No assets in <organization>{name}</organization> yet",
      emptyDescription: "Images you upload to a project show up here.",
      goToProjects: "Go to projects",
      loadError: "We couldn't load the assets.",
      tryAgain: "Try again",
      searchError: "We couldn't load the rest of the images to search them.",
      searching: "Searching all images...",
      noMatch: "No assets match your filters.",
      clearFilters: "Clear filters",
      clearSearch: "Clear search",
    },
    toolbar: {
      search: "Search assets",
      searchPlaceholder: "Search by name",
      clearSearch: "Clear search",
      project: "Project",
      allProjects: "All projects",
      type: "Type",
      allTypes: "All types",
      uploadedBy: "Uploaded by",
      anyone: "Anyone",
      you: "You",
      all: "All",
      usageLabel: "Usage",
      usage: {
        all: "All",
        used: "In use",
        unused: "Not used",
      },
      clearFilters: "Clear filters",
      sort: "Sort:",
      sorts: {
        newest: "Newest",
        oldest: "Oldest",
        name: "Name A-Z",
        largest: "Largest",
      },
      gridView: "Grid view",
      listView: "List view",
    },
    detail: {
      usageError: "We couldn't check where this image is used.",
      tryAgain: "Try again",
      notUsed: "Not used in any project.",
      imageDetails: "Image details",
      project: "Project",
      type: "Type",
      size: "Size",
      dimensions: "Dimensions",
      uploadedBy: "Uploaded by",
      unknown: "Unknown",
      you: "You",
      uploaded: "Uploaded",
      usage: "Usage",
      download: "Download",
      openProject: "Open project",
      deleteImage: "Delete image",
      onlyEditors: "Only editors and admins can delete assets.",
      loading: "Loading image",
      loadError: "We couldn't load this image.",
      close: "Close",
      notFoundTitle: "Image not found",
      notFoundDescription: "This image doesn't exist or was deleted.",
    },
    usage: {
      unused: "Not used in any project.",
      layers: "{count, plural, one {# layer} other {# layers}}",
      acrossProjects: "Used in {layers} across {count} projects",
      inThisProject: "Used in {layers} in this project",
      inProject: "Used in {layers} in {project}",
      severalInProject:
        "{count, plural, one {# of them is} other {# of them are}} used in {layers} in {project}.",
      severalAcrossProjects:
        "{count, plural, one {# of them is} other {# of them are}} used in {layers} across {projects} projects.",
      checkError:
        "{count, plural, one {We couldn't check where this image is used.} other {We couldn't check where these images are used.}}",
      checking:
        "{count, plural, one {Checking where this image is used} other {Checking where these images are used}}",
      tryAgain: "Try again",
      placeholder: "Those layers will show an empty image placeholder.",
      projectLayers: "{project} · {layers}",
      moreProjects:
        "{count, plural, one {and # more project} other {and # more projects}}",
    },
    delete: {
      titleOne: 'Delete "{name}"?',
      descriptionOne:
        "This permanently deletes the image from {project}. This can't be undone.",
      confirmOne: "Delete image",
      forbiddenOne: "You don't have permission to delete this image.",
      failedOne: "We couldn't delete this image. Try again.",
      titleMany: "Delete {count} images?",
      descriptionMany:
        "This permanently deletes them from their projects. This can't be undone.",
      confirmMany: "Delete {count} images",
      forbiddenMany: "You don't have permission to delete these images.",
      failedMany: "We couldn't delete these images. Try again.",
      cancel: "Cancel",
      deleting: "Deleting...",
      deleteUnused: "Delete {count} unused",
      toast: {
        deleted:
          "{count, plural, one {Image deleted} other {# images deleted}}",
        partial:
          "{deleted, plural, one {# image} other {# images}} deleted. {failed} couldn't be deleted.",
      },
    },
  },
  editor: {
    toasts: {
      iconLoadFailed: "Couldn't load the icon",
      saveFailed: "Your changes couldn't be saved. Trying again soon.",
      exported:
        "{count, plural, one {Image exported} other {# images exported}}",
      exportFailed: "The selection couldn't be exported",
      externalUpdated: "Project updated with the latest changes",
      externalLoadFailed:
        "The latest changes couldn't load. Trying again soon.",
      versionSaved: "Your version was saved",
      updateFailed: "The project couldn't be updated",
      elementsDropped:
        "{count, plural, one {# element couldn't be loaded} other {# elements couldn't be loaded}}",
      restoreFailed:
        "Your unsaved changes couldn't be restored. The saved version was opened.",
    },
    fonts: {
      familyMixed: "Font family: Mixed",
      family: "Font family: {family}",
      mixed: "Mixed",
      notInCatalogHint:
        "This font isn't in the catalog. It shows with a fallback font until you pick another one.",
      notInCatalog: "Not in catalog",
      choose: "Choose font",
      title: "Fonts",
      close: "Close",
      search: "Search fonts",
      searchPlaceholder: "Search fonts…",
      category: "Category",
      all: "All",
      categories: {
        sans: "Sans serif",
        serif: "Serif",
        display: "Display",
        rounded: "Rounded",
        mono: "Monospace",
        handwriting: "Handwriting",
        pixel: "Pixel",
      },
      sections: { current: "Current", recent: "Recent", all: "All fonts" },
      count: "{count, plural, one {# font} other {# fonts}}",
      countIn: "{count} · {category}",
      weights: "{count, plural, one {# weight} other {# weights}}",
      noMatch: 'No fonts match "{query}".',
      noMatchIn: 'No fonts match "{query}" in {category}.',
      searchAll: "Search all categories",
    },
    icons: {
      choose: "Choose icon",
      change: "Change icon: {name}",
      changeFrom: "Change icon: {name} from {catalog}",
      title: "Icons and logos",
      close: "Close",
      search: "Search icons and logos",
      searchPlaceholder: "Search icons and logos…",
      type: "Type",
      catalog: "Catalog",
      all: "All",
      groups: { icons: "Icons", logos: "Logos" },
      loading: "{group, select, logos {Loading logos} other {Loading icons}}",
      loadingSummary:
        "{group, select, logos {Loading logos…} other {Loading icons…}}",
      loadError:
        "{group, select, logos {Couldn't load logos.} other {Couldn't load icons.}}",
      indexError:
        "{group, select, logos {Couldn't load the logos index.} other {Couldn't load the icons index.}}",
      setError:
        "{group, select, logos {Couldn't load {catalog} logos.} other {Couldn't load {catalog} icons.}}",
      retry: "Retry",
      noResults: 'No results for "{query}". Try English or another word.',
      noResultsIn: 'No results for "{query}" in {catalog}.',
      searchAll: "Search all catalogs",
      logosNotice:
        "Logos are trademarks of their owners. Use them according to their brand guidelines.",
      count:
        "{group, select, logos {{total, plural, one {# logo} other {# logos}}} other {{total, plural, one {# icon} other {# icons}}}}",
      withCatalog: "{count} · {catalog}",
      inCatalogs:
        "{count} in {catalogs, plural, one {# catalog} other {# catalogs}}",
      attribution:
        "{group, select, logos {{catalog} logos} other {{catalog} icons}} · {license} · ",
      results: "{total, plural, one {# result} other {# results}}",
      groupHeader: "{catalog} · {total, number}",
      seeAll: "See all {total, number}",
      grid: "Icons",
      cellLabel: "{title}, {catalog}",
      cellTooltip: "{title} · {catalog}",
      trademark: "{spdx} · Trademark",
      catalogLicense: "{catalog} · {license}",
      recent: "Recent",
      clear: "Clear",
      variants: {
        default: "Insert default",
        light: "Insert light version",
        dark: "Insert dark version",
        wordmark: "Insert wordmark",
        "wordmark-light": "Insert light wordmark",
        "wordmark-dark": "Insert dark wordmark",
      },
    },
    props: {
      fillColor: "Fill color",
      strokeColor: "Stroke color",
      borderRadius: "Corner radius",
      borderTopLeftRadius: "Top left radius",
      borderTopRightRadius: "Top right radius",
      borderBottomRightRadius: "Bottom right radius",
      borderBottomLeftRadius: "Bottom left radius",
      gap: "Gap",
      padding: "Padding",
      paddingTop: "Top padding",
      paddingRight: "Right padding",
      paddingBottom: "Bottom padding",
      paddingLeft: "Left padding",
      textStyle: "Text style",
    },
    inspector: {
      headings: {
        page: "Page",
        draw: "Draw",
        layer: "Layer",
        selected: "{count} layers selected",
      },
      appearance: "Appearance",
      opacity: "Opacity",
      individualCorners: "Individual corners",
      dimensions: "Dimensions",
      fillWidth: "Fill container width",
      fillHeight: "Fill container height",
      width: "Width",
      height: "Height",
      filled: "Fill",
      export: "Export",
      exportQuality: "Export quality",
      exporting: "Exporting…",
      quality: "{level} · {scale}x",
      qualities: {
        LOW: "Low",
        MEDIUM: "Medium",
        HIGH: "High",
      },
      fill: "Fill",
      chooseImage: "Choose image",
      alignment: "Alignment",
      align: {
        "top-left": "Align top left",
        "top-center": "Align top center",
        "top-right": "Align top right",
        "middle-left": "Align middle left",
        "middle-center": "Align center",
        "middle-right": "Align middle right",
        "bottom-left": "Align bottom left",
        "bottom-center": "Align bottom center",
        "bottom-right": "Align bottom right",
      },
      layout: "Layout",
      direction: "Direction",
      directions: {
        column: "Vertical direction",
        row: "Horizontal direction",
      },
      wrap: "Wrap",
      addAutoLayout: "Add auto layout",
      removeAutoLayout: "Remove auto layout",
      individualPadding: "Individual padding",
      position: "Position",
      xPosition: "X position",
      yPosition: "Y position",
      rotation: "Rotation",
      typography: "Typography",
      fontWeight: "Font weight",
      fontSize: "Font size",
      text: "Text",
      shadow: "Shadow",
      shadowColor: "Shadow color",
      shadowX: "Shadow X offset",
      shadowY: "Shadow Y offset",
      shadowBlur: "Shadow blur",
      shadowOpacity: "Shadow opacity",
      stroke: "Stroke",
      strokeWidth: "Stroke width",
      strokeStyle: "Stroke style",
      strokeStyles: {
        round: "Round stroke",
        pen: "Pen stroke",
        flat: "Flat stroke",
      },
      strokeDash: "Stroke dash",
      canvas: "Canvas",
      canvasColor: "Canvas color",
    },
    imagePicker: {
      title: "Choose image",
      cancel: "Cancel",
      useImage: "Use image",
    },
    fields: {
      mixed: "Mixed",
      colorPicker: "{label} picker",
      copyColor: "Copy color",
      setTransparent: "Set transparent",
      colorCopied: "Color copied",
      colorCopyFailed: "Failed to copy color",
    },
    variables: {
      types: {
        color: "Colors",
        number: "Numbers",
        textStyle: "Text styles",
      },
      type: {
        color: "Color",
        number: "Number",
        textStyle: "Text style",
      },
      newOfType: {
        color: "New color variable",
        number: "New number variable",
        textStyle: "New text style variable",
      },
      listOfType: {
        color: "Color variables",
        number: "Number variables",
        textStyle: "Text style variables",
      },
      failures: {
        "duplicate-id": "Couldn't save the variable. Try again.",
        "duplicate-name": "A variable with that name already exists.",
        "unknown-variable": "That variable was deleted somewhere else.",
        "unknown-mode": "That mode no longer exists.",
        "missing-mode-value": "Every mode needs a value.",
        "type-mismatch": "That value doesn't fit this variable's type.",
        "too-many-variables": "This organization reached the variable limit.",
        conflict: "The variables changed somewhere else. Try again.",
        forbidden: "You don't have permission to edit variables.",
        "not-found": "These variables aren't available anymore.",
        network: "Couldn't reach the server. Try again.",
        unknown: "Couldn't save the variable. Try again.",
      },
      nameInvalid: 'Names can\'t be empty or end with "{separator}".',
      nameDuplicate: 'A variable named "{name}" already exists.',
      created: "Variable created",
      deleted: "Variable deleted",
      loading: "Loading variables",
      loadError: "We couldn't load the variables.",
      tryAgain: "Try again",
      emptyTitle: "No variables yet",
      emptyDescription:
        "Colors, numbers and text styles you create here are shared across your organization's projects.",
      emptyDescriptionNamed:
        "Colors, numbers and text styles you create here are shared across {name}'s projects.",
      create: "Create variable",
      emptyReadOnly: "Variables your team creates will show up here.",
      noMatch: 'No variables match "{query}".',
      clearSearch: "Clear search",
      search: "Search variables",
      mode: "Mode",
      previewMode: "Preview mode",
      modeWithoutBindings:
        "This page doesn't use variables yet, so switching modes doesn't change the canvas.",
      previewing: "Previewing {mode} mode",
      manage: "Manage variables",
      manageMore: "Manage variables…",
      emptyOfType: {
        color: "No color variables yet.",
        number: "No number variables yet.",
        textStyle: "No text style variables yet.",
      },
      searchOfType: {
        color: "Search color variables",
        number: "Search number variables",
        textStyle: "Search text style variables",
      },
      dialog: {
        title: "Variables",
        titleNamed: "Variables · {name}",
        shared: "Shared with every project in this organization.",
        sharedNamed: "Shared with every project in {name}.",
        saving: "Saving…",
        saved: "Saved",
        saveFailed: "Couldn't save ·",
        retry: "Retry",
        new: "New",
        name: "Name",
        renameMode: "Rename mode",
        actions: "Actions",
        close: "Close",
        groups: "Variable groups",
        all: "All",
        modeName: "Mode name",
      },
      apply: {
        apply: "Apply variable",
        applyTo: "Apply variable to {target}",
        targets: "Apply variable to",
      },
      chip: {
        label: "{label}: {name}. Change variable",
        labelMissing: "{label}: {name}, missing. Change variable",
        missingHint:
          "This variable was deleted. The layer keeps its last value.",
        unknownName: "Unknown variable",
        loadingName: "Variable",
        missing: "Missing",
        choose: "Choose variable",
        detach: "Detach variable",
        fontWeightOf: "{label}, font weight",
        fontSizeOf: "{label}, font size",
      },
      delete: {
        title: 'Delete "{name}"?',
        usage:
          "{count, plural, =0 {No layers in this project use it. Layers in other projects keep their current look.} one {# layer in this project uses it. They keep their current look, but stop updating when the variable changes.} other {# layers in this project use it. They keep their current look, but stop updating when the variable changes.}}",
        pagesLoading: "Counting the layers that use it while the pages load…",
        cancel: "Cancel",
        confirm: "Delete variable",
      },
      wasDeleted: "This variable was deleted.",
      nameLabel: "Variable name",
      valueLabel: "{name}, {mode}",
      usage:
        "{count, plural, =0 {Not used in this project yet} one {Used by # layer in this project} other {Used by # layers in this project}}",
      menu: {
        nameLabel: "Variable name",
        edit: "Edit",
        rename: "Rename",
        duplicate: "Duplicate",
        delete: "Delete",
        copyName: "Copy name",
        nameCopied: "Name copied",
        editNamed: "Edit {name}",
        moreActions: "More actions for {name}",
      },
    },
    sidebar: {
      left: "Left sidebar",
      right: "Right sidebar",
      leftRail: "Left sidebar, compact",
      rightRail: "Right sidebar, compact",
      collapse: "Collapse sidebar",
      expand: "Expand sidebar",
      tabs: {
        layers: "Layers",
        assets: "Assets",
        variables: "Variables",
      },
    },
    search: {
      clear: "Clear search",
    },
    pages: {
      title: "Pages",
      newPage: "New page",
      menu: {
        nameLabel: "Page name",
        rename: "Rename",
        delete: "Delete",
        deleteBlocked: "Delete or move its components first",
      },
    },
    layers: {
      expand: "Expand",
      collapse: "Collapse",
      title: "Layers",
      deleteAllLabel: "Delete all layers",
      emptyTitle: "No layers yet",
      emptyDescription: "Pick a tool and draw on the canvas",
      deleteAll: {
        title: "Delete all layers?",
        description:
          "Every layer on this page will be removed. You can undo this with Cmd+Z.",
        cancel: "Cancel",
        confirm: "Delete all",
      },
      menu: {
        nameLabel: "Layer name",
        rename: "Rename",
        createComponent: "Create component",
        detachInstance: "Detach instance",
        lock: "Lock",
        unlock: "Unlock",
        hide: "Hide",
        show: "Show",
        delete: "Delete",
        deleteComponent: "Delete component",
        addVariant: "Add variant",
        selectInstances: "Select instances",
        goToComponent: "Go to component",
        resetChanges: "Reset changes",
        resetLayerChanges: "Reset changes on this layer",
      },
      instance: {
        hasOverrides:
          "{count, plural, one {# change} other {# changes}}: {props}",
        missing: "Component deleted",
      },
    },
    components: {
      pageName: "Components",
      variantProperty: "Variant",
      variantDefault: "Default",
      variantValue: "Variant {position}",
      usage:
        "{instances, plural, one {# instance} other {# instances}} on {pages, plural, one {# page} other {# pages}}",
      props: {
        text: "Text",
        image: "Image",
        fillColor: "Fill",
        strokeColor: "Stroke",
        visible: "Visibility",
        width: "Width",
        height: "Height",
      },
      library: {
        segmentLabel: "Resources",
        components: "Components",
        images: "Images",
        search: "Search components",
        emptyTitle: "No components yet",
        emptyDescription:
          "Select a frame and use Create component ({shortcut}).",
        noMatch: "No component matches “{query}”",
        clearSearch: "Clear search",
        loadError: "We couldn't load the components.",
        tryAgain: "Try again",
        insert: "Insert {name}",
        variants: "{count, plural, one {# variant} other {# variants}}",
        groupToggle: "Show or hide {name}",
      },
      instance: {
        title: "Instance",
        component: "Component",
        searchComponents: "Search components",
        goTo: "Go to component",
        resetAll: "Reset all changes",
        moreActions: "More instance actions",
        detach: "Detach instance",
        changes: "Changes ({count})",
        resetOne: "Reset {layer}: {prop}",
        showMore: "Show {count} more",
        partOf: "Part of",
        resetLayer: "Reset changes on this layer",
        missing: "The component was deleted",
        restore: "Restore component",
        detachShort: "Detach",
        editInComponent: "Edit it in the component",
        notOverridable: "This property is edited in the main component",
        removedVariant: "{value} (deleted)",
      },
      component: {
        title: "Component",
        selectInstances: "Select",
        variants: "Variants",
        addVariant: "Add variant",
        create: "Create component",
      },
      deleteDialog: {
        title: "Delete “{name}”?",
        description:
          "{usage} will lose their component. They keep their look and you can restore it from any of them.",
        cancel: "Cancel",
        confirm: "Delete component",
      },
    },
    assets: {
      title: "Assets",
      titleCount: "Assets · {count}",
      upload: "Upload images",
      sortLabel: "Sort assets: {sort}",
      search: "Search assets",
      loading: "Loading assets",
      loadError: "We couldn't load the assets.",
      tryAgain: "Try again",
      emptyTitle: "No images yet",
      emptyDescription: "Drop images here or paste them on the canvas.",
      emptyReadOnly: "Images added to this project will show up here.",
      noMatch: 'No assets match "{query}".',
      clearSearch: "Clear search",
      searchError: "We couldn't load the rest of the images to search them.",
      searching: "Searching all images...",
      loadMore: {
        loading: "Loading...",
        retry: "Try again",
        more: "Load more",
      },
      drop: "Drop images to upload",
      menu: {
        moreActions: "More actions for {name}",
        insert: "Insert on canvas",
        useAsFill: "Use as fill",
        showInOrganization: "Show in organization assets",
        delete: "Delete image...",
      },
    },
    appBar: {
      projects: "Projects",
      newProject: "New project",
      accountMenu: "Account menu",
      settings: "Settings",
      keyboardShortcuts: "Keyboard shortcuts",
      theme: "Theme",
      followOnX: "Follow on X",
      logOut: "Log out",
    },
    guest: {
      untitled: "Untitled",
      loading: "Loading project",
      loadError: "The project couldn't be opened",
      retry: "Retry",
      appBar: {
        home: "Projects in this browser",
        share: "Share",
        newProject: "New project",
        settings: "Settings",
        keyboardShortcuts: "Keyboard shortcuts",
        theme: "Theme",
      },
      galleryInvite: {
        title: "Edit this design:",
        body: "change a text or move something. The original stays as it is.",
        dismiss: "Close tip",
      },
      storage: {
        saved: "Saved in this browser",
        saving: "Saving…",
        unavailable: "Couldn't save locally",
        signUp: "Sign up to save",
      },
      gate: {
        title: "Create an account to continue",
        reasons: {
          export:
            "Exporting images needs a free account. Sign up and keep this design.",
          share: "Sharing a link to this design needs a free account.",
          upload: "Uploaded images are stored in your account.",
          save: "Save this project to your account to open it anywhere.",
        },
        meta: "Nothing is lost: your browser projects move to your account.",
        keepGoing: "Keep going without an account",
        unfinished:
          "Sign-in wasn't finished. Your work is still saved in this browser: try again or pick another option.",
      },
      import: {
        moving:
          "{count, plural, one {Moving your project to your account…} other {Moving # projects to your account…}}",
        saved: "Your project was saved to your account",
        savedMany: "{count} projects saved to your account",
        failed:
          "Your project couldn't be moved. It's still saved in this browser.",
        rejected:
          "This project couldn't be moved (too large or damaged). It's still saved in this browser.",
        forbidden:
          "You can't create projects in your organizations. It's still saved in this browser.",
        retry: "Retry",
        goToProjects: "Go to my projects",
        keepInBrowser: "Keep it in this browser",
        pickTitle: "Move your projects to your account",
        pickDescription:
          "Choose which ones to bring. The rest stay in this browser.",
        selectAll: "Select all ({count})",
        notNow: "Not now",
        move: "{count, plural, one {Move # project} other {Move # projects}}",
        partial:
          "Some projects couldn't be moved. They're still saved in this browser.",
        retryFailed: "Retry failed",
        rowFailure: {
          failed: "Couldn't be moved",
          rejected: "Too large or damaged",
          forbidden: "No permission to create projects",
        },
      },
      projects: {
        loading: "Loading projects",
        title: "Projects in this browser",
        notice:
          "They're saved only in this browser. Create an account to keep them anywhere.",
        createAccount: "Create account",
        newProject: "New project",
        emptyTitle: "No projects yet",
        emptyDescription: "Start one and it saves here automatically.",
        unavailable:
          "This browser can't save projects. Create an account so you don't lose your work.",
        menu: "Project actions",
        rename: "Rename",
        delete: "Delete project",
        nameLabel: "Project name",
      },
      deleteProject: {
        title: "Delete {name}?",
        description:
          "It's saved only in this browser, so it can't be recovered.",
        error: "We couldn't delete this project. Try again.",
        cancel: "Cancel",
        submit: "Delete project",
      },
      empty: {
        title: "Images and variables live in an account",
        description:
          "Sign up to upload images and use your organization's variables.",
        signUp: "Sign up",
      },
      toasts: {
        storageUnavailable: "Sign up so you don't lose your changes",
        remixUnavailable: "That design isn't public anymore",
      },
    },
    tab: {
      nameLabel: "Project name",
      saving: "Saving changes",
      close: "Close {name}",
      unsaved: "Unsaved changes",
      rename: "Rename",
      public: "Public",
      copyLink: "Copy link",
      settings: "Project settings",
      closeTab: "Close tab",
      closeOtherTabs: "Close other tabs",
      openProjects: "Open projects",
    },
    settings: {
      title: "Project settings",
      description: "Name, visibility and the preview shown when you share it.",
      name: "Name",
      public: "Public",
      publicOn: "Anyone with the link can view it.",
      publicOff: "Only your organization can open it.",
      copyLink: "Copy link",
      cover: "Cover page",
      coverHint: "The page drawn in the project list and in shared previews.",
      coverAuto: "Automatic (the page you are on)",
      done: "Done",
    },
    unsaved: {
      title: "Discard unsaved changes?",
      description:
        "Some changes couldn't be saved. If you continue, they will be lost.",
      cancel: "Cancel",
      discard: "Discard",
    },
    canvas: {
      crashed: "The canvas stopped working several times in a row.",
      retry: "Retry",
      editText: "Edit text",
    },
    load: {
      error: "The project couldn't be loaded",
      retry: "Retry",
      loading: "Loading project",
      pageLoading: "Loading page",
      pageError: "The page couldn't be loaded",
    },
    externalChange: {
      title: "This project changed outside the editor",
      description:
        "Someone else, or an AI tool connected to pixel-kit, edited this project. You have unsaved changes here. Choose which version to keep.",
      descriptionNamed:
        'Someone else, or an AI tool connected to pixel-kit, edited "{name}". You have unsaved changes here. Choose which version to keep.',
      hint: "Loading the new version discards your unsaved changes. Keeping yours replaces the other changes.",
      failed: {
        "keep-mine": "We couldn't save your version. Try again.",
        "load-new": "We couldn't load the new version. Try again.",
      },
      saving: "Saving...",
      keepMine: "Keep mine",
      loading: "Loading...",
      loadNew: "Load new version",
    },
    tools: {
      label: "Tools",
      MOVE: "Move",
      FRAME: "Frame",
      IMAGE: "Image",
      TEXT: "Text",
      ICON: "Icon",
      DRAW: "Draw",
    },
    public: {
      emptyPage: "This page is empty",
      by: "by {name}",
      copyLink: "Copy link",
      openInEditor: "Open in editor",
      organizationLink: "See every public design by {name}",
      page: "Page: {name}",
      pages: "Pages",
    },
    zoom: {
      label: "Zoom",
      out: "Zoom out",
      in: "Zoom in",
      level: "Zoom level {zoom}",
      to: "Zoom to {zoom}",
      fit: "Zoom to fit",
    },
  },
};

export type Messages = typeof en;
