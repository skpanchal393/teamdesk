import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/auth.service';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('hides the top bar when signed out', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.topbar')).toBeNull();
  });

  it('shows the Users menu only to admins', () => {
    localStorage.setItem('teamdesk.user', JSON.stringify({ sub: '1', name: 'A', email: 'a@x.dev', role: 'manager' }));
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const links = Array.from(fixture.nativeElement.querySelectorAll('nav a')).map((a) => (a as HTMLElement).textContent?.trim());
    expect(links).toEqual(['Dashboard', 'Projects']);
    expect(TestBed.inject(AuthService).hasRole('admin')).toBeFalse();
  });
});
