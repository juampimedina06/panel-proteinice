import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { errorSummary } from '../../core/errors/appError.ts';
import { isChunkLoadError } from '../../core/errors/chunkError.ts';
import { Button } from '../shared/Button.tsx';

/**
 * Takes the place of one screen, so the navigation and the new-order alerts keep working.
 * A failed download stays failed until the page is loaded again, hence the reload.
 */
export function ScreenError() {
  const error = useRouteError();
  useEffect(() => console.error('[pedidos] screen failed', errorSummary(error)), [error]);
  return (
    <div role="alert" className="panel flex flex-col items-start gap-3 border-danger/60">
      <p className="text-danger">
        {isChunkLoadError(error)
          ? 'No pudimos cargar esta pantalla. Puede que no haya conexión o que haya una versión nueva del panel.'
          : 'Algo salió mal en esta pantalla.'}
      </p>
      <Button onClick={() => window.location.reload()}>Recargar el panel</Button>
    </div>
  );
}
