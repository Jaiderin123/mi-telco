import { provideHttpClient, withFetch } from '@angular/common/http';
import { Routes } from '@angular/router';
import { environment } from '../../environments/environment';
import { ConsumoPage } from './consumo.page';
import { ConsumoService } from './consumo.service';
import { BFF_CONSUMO_URL } from './consumo.tokens';

/**
 * Rutas expuestas a la federación como './routes' (docs/12-especificacion.md §6.2).
 * Dentro del shell no se ejecuta el app.config.ts del remote, por eso todos sus providers van en la ruta raíz (§12.2 F1).
 * Este es el único archivo que importa `environment`.
 */
export const CONSUMO_ROUTES: Routes = [
  {
    path: '',
    component: ConsumoPage,
    providers: [
      provideHttpClient(withFetch()),
      { provide: BFF_CONSUMO_URL, useValue: environment.bffConsumoUrl },
      ConsumoService,
    ],
  },
];
