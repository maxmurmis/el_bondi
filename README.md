# El Bondi (con vos a todas partes)

Tower defense invertido con ambientación futbolera argentina. MVP: el ómnibus de River entra a
La Boca y tiene que llegar al final de la calle mientras lo atacan las defensas de Boca.

## Documentación

- [Contexto del proyecto](PROJECT_CONTEXT.md)
- [Plan del MVP](plan.md)
- [Decisiones abiertas](DECISIONES.md)
- [Decisiones técnicas](DECISIONES_TECNICAS.md)
- [Referencias visuales](referencias/)

## Desarrollo local

Cliente (Vite + Phaser 3 + TypeScript):

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173
npm test        # Vitest
npm run lint    # ESLint
npm run build   # tsc + vite build
```

Los números del juego viven en `frontend/src/data/balance.json`.
