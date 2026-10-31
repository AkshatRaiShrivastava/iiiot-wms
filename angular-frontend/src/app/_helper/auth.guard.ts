import { Injectable } from "@angular/core";
import {
  Router,
  CanActivate,
  CanActivateChild,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from "@angular/router";

import { AuthenticationService } from "../_services/authentication.service";
import { JwtDecoderService } from "./jwt-decoder.service";

@Injectable({ providedIn: "root" })
export class AuthGuard implements CanActivate, CanActivateChild {
  constructor(
    private router: Router,
    private authenticationService: AuthenticationService,
    private jwtDecoder: JwtDecoderService
  ) {}
  canActivate(next: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const currentUser = this.authenticationService.currentUserValue;
    if (currentUser) {
      const roles: string[] = this.jwtDecoder.GetDecodeAndReturnRoles(currentUser.token) || [];
      const allowedRoles = next.data ? next.data['role'] : null;

      if (!allowedRoles || !Array.isArray(allowedRoles) || allowedRoles.length === 0) {
        return true;
      }

      if (allowedRoles.some((r: string) => roles.includes(r))) {
        return true;
      }

      this.router.navigate(["/auth/access"], {
        queryParams: { returnUrl: state.url },
      });
      return false;
    }

    this.router.navigate(["/auth/login"], { queryParams: { returnUrl: state.url } });
    return false;
  }

  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    return this.canActivate(route, state);
  }
}
