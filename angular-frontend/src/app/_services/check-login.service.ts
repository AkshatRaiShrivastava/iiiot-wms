import { Injectable } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from './authentication.service';

@Injectable({
  providedIn: 'root'
})
export class CheckLoginService {

  constructor(private authenticationService: AuthenticationService,
    private route: ActivatedRoute,
    private router: Router,) { }

  checkLogin(isSendReturnUrl) {
    var user = this.authenticationService.currentUserValue;
    if (user == null) {
      if(isSendReturnUrl)
      {
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      }
      else
      {
        this.router.navigate(['/login']);
      }
      return false;
    }
    return true;
  }

}
