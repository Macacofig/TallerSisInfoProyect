import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Sidebar } from '../layout/sidebar/sidebar';
import { Navbar } from '../layout/navbar/navbar';
import { App } from './app';

@Component({ selector: 'app-sidebar', template: '' })
class SidebarStub {}
@Component({ selector: 'app-navbar', template: '' })
class NavbarStub {}
@Component({ template: '<main>Page content</main>' })
class PageStub {}

describe('App navigation without a global loading box', () => {
  let finishRoute: () => void;
  let routeStarted: Promise<void>;
  beforeEach(async () => {
    let markRouteStarted!: () => void;
    routeStarted = new Promise(resolve => { markRouteStarted = resolve; });
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([
        { path: '', component: PageStub },
        { path: 'login', component: PageStub },
        { path: 'home', loadComponent: () => new Promise<typeof PageStub>(resolve => {
          finishRoute = () => resolve(PageStub);
          markRouteStarted();
        }) },
      ])]
    }).overrideComponent(App, {
      remove: { imports: [Sidebar, Navbar] },
      add: { imports: [SidebarStub, NavbarStub] }
    }).compileComponents();
  });

  it('creates the application', () => {
    expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
  });

  it('keeps Splash and Login free of floating loading components', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    for (const route of ['/', '/login']) {
      await router.navigateByUrl(route); fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.route-feedback, app-loading-state')).toBeNull();
      expect(fixture.nativeElement.textContent).toContain('Page content');
    }
  });

  it('keeps the existing page usable during a slow lazy route without an overlay', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login'); fixture.detectChanges();
    const navigation = router.navigateByUrl('/home');
    await routeStarted;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.route-feedback, app-loading-state')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Page content');
    finishRoute(); await navigation; fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.route-feedback, app-loading-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-navbar')).not.toBeNull();
  });
});
