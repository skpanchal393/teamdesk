import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { Role } from './core/models';

interface NavItem {
  label: string;
  path: string;
  roles?: Role[];
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);

  private readonly nav: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Projects', path: '/projects' },
    { label: 'Users', path: '/users', roles: ['admin'] },
  ];

  /** Menu entries the signed-in user is allowed to see. */
  protected visibleNav() {
    return this.nav.filter((item) => !item.roles || this.auth.hasRole(...item.roles));
  }
}
