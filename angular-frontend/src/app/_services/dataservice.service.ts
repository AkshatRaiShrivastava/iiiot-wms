import { Injectable } from '@angular/core';

import { Router } from '@angular/router';
import { ApiconstantService } from '../_constant/apiconstant.service';
import { HttpCallHelperService } from '../_helper/http-call-helper.service';


@Injectable({
  providedIn: 'root'
})
export class DataserviceService {
  constructor(
    private httpHelper: HttpCallHelperService,
    private apiUrl: ApiconstantService,
    private router: Router) {

  }
  
  login(command) {
    return this.httpHelper.apiPost(this.apiUrl.url + "login", command);
  }

  getProfileImage(id) {
    return this.httpHelper.apiGet(this.apiUrl.urlAttachment + "profile-photo/" + id, null);
  }

  getMenu(role?: string) {
    const targetUrl = role ? `${this.apiUrl.url}menu?role=${encodeURIComponent(role)}` : `${this.apiUrl.url}menu`;
    return this.httpHelper.apiGet(targetUrl, null);
  }

  GetRoles() {
    return this.httpHelper.apiGet(this.apiUrl.url + "roles", null);
  }

  RegisterUser(command) {
    return this.httpHelper.apiPost(this.apiUrl.url + "register", command);
  }

  RestPassword(command) {
    return this.httpHelper.apiPost(this.apiUrl.url + "reset-pwd", command);
  }

  ChangePassword(command) {
    return this.httpHelper.apiPost(this.apiUrl.url + "change-pwd", command);
  }

  
  
 
}
