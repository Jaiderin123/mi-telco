import { Routes } from '@angular/router';
import { CONSUMO_ROUTES } from './consumo/consumo.routes';

/** Modo standalone (puerto 4201): la misma página que expone el remote. */
export const routes: Routes = [{ path: '', children: CONSUMO_ROUTES }];
