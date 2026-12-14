import { TestBed } from '@angular/core/testing';
import { LoadingState } from './loading-state';
import { LanguageService } from '../../services/language.service';

describe('HU-62 estados accesibles', () => {
  afterEach(() => localStorage.removeItem('unihub-language'));
  it('muestra un skeleton accesible y cambia de idioma', () => {
    const fixture = TestBed.createComponent(LoadingState);
    TestBed.inject(LanguageService).setLanguage('es');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').getAttribute('aria-busy')).toBe(
      'true',
    );
    expect(fixture.nativeElement.textContent).toContain('Cargando');
    expect(fixture.nativeElement.querySelectorAll('.skeleton[aria-hidden="true"]')).toHaveLength(2);
    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading content');
  });

  it('reemplaza el skeleton por un error con acción de recuperación', () => {
    const fixture = TestBed.createComponent(LoadingState);
    fixture.componentRef.setInput('failed', true);
    const reload = vi.spyOn(fixture.componentInstance, 'reload').mockImplementation(() => {});
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    fixture.nativeElement.querySelector('button').click();
    expect(reload).toHaveBeenCalledOnce();
  });
});
