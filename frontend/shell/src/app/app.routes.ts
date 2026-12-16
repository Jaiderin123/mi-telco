import { loadRemoteModule } from '@angular-architects/native-federation';
import { Routes } from '@angular/router';
import { REMOTO_CONSUMO, RUTAS } from './config/navegacion';
import { PaginaNoEncontradaPage } from './paginas/pagina-no-encontrada.page';
import { ProximamentePage } from './paginas/proximamente.page';
import { RemotoNoDisponiblePage } from './paginas/remoto-no-disponible.page';
import { TEXTOS } from './textos';

/** Carga las rutas del remote; si falla, ofrece una página local en lugar de dejar la vista en blanco. */
export function cargarRutasConsumo(): Promise<Routes> {
  return loadRemoteModule(REMOTO_CONSUMO.nombre, REMOTO_CONSUMO.modulo)
    .then((modulo) => modulo.CONSUMO_ROUTES as Routes)
    .catch((): Routes => [{ path: '', component: RemotoNoDisponiblePage }]);
}

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: RUTAS.consumo },
  { path: RUTAS.consumo, title: TEXTOS.titulos.consumo, loadChildren: cargarRutasConsumo },
  { path: RUTAS.facturas, title: TEXTOS.titulos.facturas, component: ProximamentePage },
  { path: '**', title: TEXTOS.titulos.noEncontrada, component: PaginaNoEncontradaPage },
];
