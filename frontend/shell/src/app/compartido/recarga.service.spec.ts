import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RecargaService } from './recarga.service';

describe('RecargaService', () => {
  it('recarga la ubicación del documento', () => {
    const reload = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { location: { reload } } }],
    });

    TestBed.inject(RecargaService).recargar();

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
