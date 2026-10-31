import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiconstantService } from '../_constant/apiconstant.service';
// import { ValidateurlService } from '../_services/validateurl.service';

@Injectable({
  providedIn: 'root'
})
export class HttpCallHelperService {

  constructor(private apiUrl: ApiconstantService,
    private HttpClient: HttpClient
  ) { }

  apiPost(destinationUrl: string, param: any): Observable<any> {

    return this.HttpClient.post<any>(destinationUrl, param);

  }
  apiPut(destinationUrl: string, param: any): Observable<any> {

    return this.HttpClient.put<any>(destinationUrl, param);

  }
  apiDelete(destinationUrl: string, param: any): Observable<any> {

    return this.HttpClient.delete<any>(destinationUrl);

  }
 
  apiGet(destinationUrl: string, param: any): Observable<any> {
    // Add cache-busting headers to ensure fresh data
    const headers = new HttpHeaders({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    return this.HttpClient.get<any>(destinationUrl, { headers });
  }
  apiGetSteam(destinationUrl: string, param: any): Observable<Blob> {

    return this.HttpClient.get(destinationUrl, { responseType: 'blob' });

  }
  apiGetText(destinationUrl: string, param: any): Observable<any> {

    return this.HttpClient.get(destinationUrl, { responseType: 'text' });

  }
}
