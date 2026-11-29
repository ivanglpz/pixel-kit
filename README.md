# PixelKit

A web design editor, like a small Figma. Built with Next.js, React, TypeScript, Konva and Jotai.

## Features

- Canvas with zoom, pan, selection and export
- Shapes: frames, rectangles, text, images and SVG paths
- Undo / redo
- Projects and organizations saved in MongoDB
- Image uploads with Cloudinary
- MCP server so Claude Code, Codex, Cursor, VS Code and other AI tools can read and design your projects (see [MCP.md](MCP.md))

## Getting started

Needs Node 24, pnpm and a MongoDB database.

```bash
pnpm install
pnpm dev
```

Create a `.env.local` file:

```env
MONGO_URI=
JWT_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
PROJECT_TEMPLATE=
NEXT_PUBLIC_GOOGLE_VERIFICATION=
NEXT_PUBLIC_GOOGLE_ANALYTIS=
NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

## Project structure

```
src/
  editor/      canvas, shapes and tools
  jotai/       editor state
  components/  shared UI
  pages/       pages and API routes
  services/    API calls
  db/          Mongoose models
```

More detail in [ARCHITECTURE.md](ARCHITECTURE.md).

## License

Apache 2.0. See [LICENSE.md](LICENSE.md).
