import { Injectable } from '@angular/core';
import { HttpCallHelperService } from '../_helper/http-call-helper.service';

@Injectable({
  providedIn: 'root'
})
export class DocumentService {

  constructor(private httpService:HttpCallHelperService) { }

   base64ToArrayBuffer(base64: string) {
    const binaryString = window.atob(base64); // Comment this if not using base64
    const bytes = new Uint8Array(binaryString.length);
    return bytes.map((byte, i) => binaryString.charCodeAt(i));
  }
  BitToArrayBuffer(bitValue: string) {    
    const bytes = new Uint8Array(bitValue.length);
    return bytes.map((byte, i) => bitValue.charCodeAt(i));
  }

   createAndDownloadBlobFile(body: any, filename: string, extension = 'pdf') {
    const blob = new Blob([body]);
    const fileName = `${filename}.${extension}`;
    if ((navigator as any).msSaveBlob) {
      // IE 10+
      (navigator as any).msSaveBlob(blob, fileName);
    } else {
      const link = document.createElement('a');
      // Browsers that support HTML5 download attribute
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      
    }
  }

}