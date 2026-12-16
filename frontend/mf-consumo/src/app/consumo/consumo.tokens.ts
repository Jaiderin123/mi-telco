import { InjectionToken } from '@angular/core';

/** URL base del bff-consumo. Se provee en la ruta raíz de `CONSUMO_ROUTES` (spec §11.5 y §12.2 F1). */
export const BFF_CONSUMO_URL = new InjectionToken<string>('BFF_CONSUMO_URL');
