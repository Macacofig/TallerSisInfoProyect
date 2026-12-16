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
    expect(fixture.nativeElement.querySelector('[data-skeleton="cards"][aria-hidden="true"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.skeleton-item')).toHaveLength(3);
    expect(fixture.nativeElement.querySelector('p')).toBeNull();
    expect(fixture.nativeElement.querySelector('.visually-hidden').textContent).toContain('Cargando');
    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading content');
  });

  it.each(['cards', 'tree', 'table', 'chart', 'lines', 'rows'] as const)(
    'represents pending %s content with the requested number of skeletons', variant => {
      const fixture = TestBed.createComponent(LoadingState);
      fixture.componentRef.setInput('variant', variant);
      fixture.componentRef.setInput('count', 4);
      fixture.componentRef.setInput('label', 'Pending curriculum');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('.skeleton-item')).toHaveLength(4);
      expect(fixture.nativeElement.querySelector('[data-skeleton]').getAttribute('data-skeleton')).toBe(variant);
      expect(fixture.nativeElement.querySelector('.visually-hidden').textContent).toContain('Pending curriculum');
      expect(fixture.nativeElement.querySelector('p')).toBeNull();
      fixture.componentRef.setInput('failed', true); fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[data-skeleton]')).toBeNull();
      expect(fixture.nativeElement.querySelector('[role="alert"] button')).not.toBeNull();
    }
  );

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
