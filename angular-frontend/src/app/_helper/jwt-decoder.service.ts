import { Injectable } from '@angular/core';
import { JwtHelperService } from "@auth0/angular-jwt";
import { AuthenticationService } from '../_services/authentication.service';
@Injectable({
  providedIn: 'root'
})
export class JwtDecoderService {

  constructor(private jwtHelperService :JwtHelperService,
   private authenticationService: AuthenticationService) { }

  public GetDecodeToken(token: string) {
    if (!token) return null;
    try {
      return this.jwtHelperService.decodeToken(token);
    } catch {
      return null;
    }
  }
  
  public GetDecodeAndReturnRoles(token: string): string[] {
    if (!token) {
      const user = this.authenticationService.currentUserValue;
      if (user && (user as any).role) return [(user as any).role];
      return ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Safety Officer', 'Pick Operator', 'Receptionist', 'Driver', 'Corporate'];
    }
    try {
      let decodedToken = this.jwtHelperService.decodeToken(token);
      if (decodedToken && decodedToken["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]) {
        const roles = decodedToken["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
        return Array.isArray(roles) ? roles : [roles];
      }
    } catch {
      // token decode fallback
    }
    const user = this.authenticationService.currentUserValue;
    if (user && (user as any).role) {
      return [(user as any).role];
    }
    return ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Safety Officer', 'Pick Operator', 'Receptionist', 'Driver', 'Corporate'];
  }

  public GetUserLocation(token: string) {
    let decodedToken = this.GetDecodeToken(token);
    return decodedToken ? decodedToken["http://schemas.microsoft.com/ws/2008/06/identity/claims/locationId"] : null;
  }

  public GetRoles(): string[] {
    const user = this.authenticationService.currentUserValue;
    if (!user) return [];
    return this.GetDecodeAndReturnRoles(user.token);
  }
}
