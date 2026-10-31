
import { Injectable } from '@angular/core';
import { HttpClient, HttpBackend } from '@angular/common/http';
import { ApiconstantService } from '../_constant/apiconstant.service';
@Injectable({
  providedIn: 'root'
})
export class AnonymousdataserviceService {
  // Inject HttpBackend
  constructor(private httpBackend: HttpBackend,
    private apiUrl: ApiconstantService) { }

  getQRCodeDetails(requestId) {
    // Create a new http client
    const newHttpClient = new HttpClient(this.httpBackend);
    return newHttpClient.get(this.apiUrl.urlMaterial+"material-qrcode/"+requestId);
  }
}

